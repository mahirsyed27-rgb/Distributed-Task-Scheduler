
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <sys/socket.h>
#include <netinet/in.h>

#include "skiplist.h"
#include "socket.h"
#include "protocol.h"

#define MAX_WORKERS 32

// ==========================================
// 1. GLOBAL QUEUE
// ==========================================

SkipList *queue = NULL;

// ==========================================
// 2. WORKER REGISTRY
// ==========================================

typedef struct {
    int worker_id;
    int socket_fd;
    int is_connected;
    int is_busy;
    int tasks_completed;
    int active_tasks;
} Worker;

typedef struct {
    int socket_fd;
    int worker_id;
} WorkerArg;

Worker workers[MAX_WORKERS];

int worker_count = 0;
int next_worker_id = 1001;

pthread_mutex_t workers_mutex = PTHREAD_MUTEX_INITIALIZER;

/*
 * FIX-11: log_mutex serialises concurrent writes to task_results.txt.
 * Without this, two handle_worker threads completing tasks at the same
 * time could interleave fwrite calls, corrupting log entries.
 */
static pthread_mutex_t log_mutex = PTHREAD_MUTEX_INITIALIZER;

// ==========================================
// 3. REGISTER WORKER
// ==========================================

int register_worker(int socket_fd) {

    pthread_mutex_lock(&workers_mutex);

    int index = -1;

    for (int i = 0; i < MAX_WORKERS; i++) {
        if (!workers[i].is_connected) {
            index = i;
            break;
        }
    }

    if (index == -1) {
        pthread_mutex_unlock(&workers_mutex);
        return -1;
    }

    workers[index].worker_id = next_worker_id++;
    workers[index].socket_fd = socket_fd;
    workers[index].is_connected = 1;
    workers[index].is_busy = 0;
    workers[index].tasks_completed = 0;
    workers[index].active_tasks = 0;

    worker_count++;

    int id = workers[index].worker_id;

    printf("\n[MASTER] Worker %d registered successfully!\n", id);

    pthread_mutex_unlock(&workers_mutex);

    return id;
}

// ==========================================
// 4. UPDATE WORKER STATUS
// ==========================================

void update_worker_status(int socket_fd, int busy) {

    pthread_mutex_lock(&workers_mutex);

    for (int i = 0; i < MAX_WORKERS; i++) {

        if (workers[i].is_connected &&
            workers[i].socket_fd == socket_fd) {

            workers[i].is_busy = busy;
            workers[i].active_tasks = busy ? 1 : 0;

            if (!busy) {
                workers[i].tasks_completed++;
            }

            break;
        }
    }

    pthread_mutex_unlock(&workers_mutex);
}

// ==========================================
// 5. REMOVE DISCONNECTED WORKER
// ==========================================

void remove_worker(int socket_fd) {

    pthread_mutex_lock(&workers_mutex);

    for (int i = 0; i < MAX_WORKERS; i++) {

        if (workers[i].is_connected &&
            workers[i].socket_fd == socket_fd) {

            printf("\n[MASTER] Worker %d disconnected.\n",
                   workers[i].worker_id);

            workers[i].is_connected = 0;
            workers[i].is_busy = 0;
            workers[i].active_tasks = 0;

            worker_count--;

            break;
        }
    }

    pthread_mutex_unlock(&workers_mutex);
}

// ==========================================
// 6. DISPLAY WORKER REGISTRY
// ==========================================

void display_workers() {

    pthread_mutex_lock(&workers_mutex);

    printf("\n========== WORKER REGISTRY ==========\n");

    printf("Total Connected Workers: %d\n\n", worker_count);

    for (int i = 0; i < MAX_WORKERS; i++) {

        if (workers[i].is_connected) {

            printf("Worker ID: %d\n", workers[i].worker_id);

            printf("Socket FD: %d\n", workers[i].socket_fd);

            printf("Status: %s\n",
                   workers[i].is_busy ? "BUSY" : "IDLE");

            printf("Active Tasks: %d\n",
                   workers[i].active_tasks);

            printf("Completed Tasks: %d\n\n",
                   workers[i].tasks_completed);
        }
    }

    printf("=====================================\n");

    pthread_mutex_unlock(&workers_mutex);
}

// ==========================================
// 7. LOG TASK RESULTS
// ==========================================

void log_task_result(int task_id,
                     const char *command,
                     const char *output) {

    /* FIX-11: hold log_mutex for the full open→write→close sequence */
    pthread_mutex_lock(&log_mutex);

    FILE *log_file = fopen("logs/task_results.txt", "a");

    if (log_file != NULL) {

        fprintf(log_file,
                "========================================\n");

        fprintf(log_file,
                "[TASK ID #%d] Command: '%s'\n",
                task_id, command);

        fprintf(log_file, "--- OUTPUT ---\n%s", output);

        fprintf(log_file,
                "========================================\n\n");

        fclose(log_file);

        printf("[MASTER] Successfully logged Task #%d\n", task_id);
    }

    pthread_mutex_unlock(&log_mutex);
}

// ==========================================
// 8. WORKER COMMUNICATION THREAD
// ==========================================

void *handle_worker(void *arg) {

    WorkerArg *worker_arg = (WorkerArg *)arg;

    int worker_fd = worker_arg->socket_fd;
    int worker_id = worker_arg->worker_id;

    free(worker_arg);

    while (1) {

        Task current_task;

        // Get highest-priority available task

        if (get_next_task(queue, &current_task) == 0) {

            sleep(1);
            continue;
        }

        // Mark worker BUSY

        update_worker_status(worker_fd, 1);

        printf("\n[MASTER] Task #%d assigned to Worker %d\n",
               current_task.task_id, worker_id);

        /*
         * Phase 2 — framed send:
         * Writes a 4-byte big-endian length header followed by the
         * command payload.  proto_send() loops internally until every
         * byte is written, handling partial TCP sends transparently.
         */
        if (proto_send(worker_fd,
                       current_task.command,
                       (uint32_t)strlen(current_task.command)) != 0) {

            printf("[MASTER] Failed to send task to Worker %d\n",
                   worker_id);

            break;
        }

        /*
         * Phase 2 — framed recv:
         * Reads the 4-byte length header first, then reads exactly
         * that many bytes into response_buf — no partial reads, no
         * message merging.  Buffer sized to PROTO_MAX_MSG_SIZE so the
         * framing layer never silently truncates large outputs.
         */
        char response_buf[PROTO_MAX_MSG_SIZE + 1];
        uint32_t resp_len = 0;

        int rc = proto_recv(worker_fd,
                            response_buf,
                            (uint32_t)sizeof(response_buf),
                            &resp_len);

        if (rc == 0) {

            log_task_result(current_task.task_id,
                            current_task.command,
                            response_buf);

            /* Mark worker IDLE and increment completed count */
            update_worker_status(worker_fd, 0);

            printf("[MASTER] Task #%d completed by Worker %d\n",
                   current_task.task_id, worker_id);

        } else {

            printf("[MASTER] Worker %d failed during Task #%d\n",
                   worker_id, current_task.task_id);

            break;
        }
    }

    remove_worker(worker_fd);

    close(worker_fd);

    return NULL;
}

// ==========================================
// 9. CONNECTION LISTENER THREAD
// ==========================================

void *connection_listener(void *arg) {

    int server_fd = *(int *)arg;

    struct sockaddr_in address;

    int addrlen = sizeof(address);

    while (1) {

        int *new_socket = malloc(sizeof(int));

        /* FIX-12: avoid busy-spin on OOM; log the failure */
        if (!new_socket) {
            fprintf(stderr,
                    "[MASTER] malloc failed in connection_listener\n");
            sleep(1);
            continue;
        }

        *new_socket = accept(server_fd,
                             (struct sockaddr *)&address,
                             (socklen_t *)&addrlen);

        if (*new_socket < 0) {

            perror("[MASTER] Accept failed");

            free(new_socket);

            continue;
        }

        // Register newly connected worker

        int worker_id = register_worker(*new_socket);

        if (worker_id < 0) {

            printf("[MASTER] Maximum worker limit reached.\n");

            close(*new_socket);

            free(new_socket);

            continue;
        }

        WorkerArg *worker_arg = malloc(sizeof(WorkerArg));

        if (!worker_arg) {

            remove_worker(*new_socket);

            close(*new_socket);

            free(new_socket);

            continue;
        }

        worker_arg->socket_fd = *new_socket;
        worker_arg->worker_id = worker_id;

        free(new_socket);

        pthread_t thread_id;

        if (pthread_create(&thread_id,
                           NULL,
                           handle_worker,
                           worker_arg) != 0) {

            perror("[MASTER] Thread creation failed");

            remove_worker(worker_arg->socket_fd);

            close(worker_arg->socket_fd);

            free(worker_arg);

        } else {

            pthread_detach(thread_id);
        }
    }

    return NULL;
}

// ==========================================
// 10. CLI HANDLER THREAD
// ==========================================

void *cli_handler(void *arg) {

    char command[256];

    int priority;

    int task_id_counter = 100;

    while (1) {

        printf("\n> Enter command to dispatch "
               "(workers / exit): ");

        fflush(stdout);

        if (fgets(command, sizeof(command), stdin) == NULL) {
            break;
        }

        command[strcspn(command, "\n")] = '\0';

        // Display connected workers

        if (strcmp(command, "workers") == 0) {

            display_workers();

            continue;
        }

        // Exit scheduler

        if (strcmp(command, "exit") == 0) {

            break;
        }

        if (strlen(command) == 0) {
            continue;
        }

      printf("Enter Priority "
       "(higher number = higher priority): ");

fflush(stdout);

char priority_input[64];
char *endptr;

if (fgets(priority_input, sizeof(priority_input), stdin) == NULL) {
    break;
}

long priority_value = strtol(priority_input, &endptr, 10);

/* Check whether a valid integer was entered */
if (endptr == priority_input) {
    printf("[MASTER] Invalid priority. Enter a number.\n");
    continue;
}

/* Allow only whitespace after the number */
while (*endptr == ' ' || *endptr == '\t' ||
       *endptr == '\n' || *endptr == '\r') {
    endptr++;
}

if (*endptr != '\0' ||
    priority_value < -2147483648L ||
    priority_value > 2147483647L) {

    printf("[MASTER] Invalid priority. Try again.\n");
    continue;
}

priority = (int)priority_value;

        Task t;

        t.task_id = ++task_id_counter;

        t.priority = priority;

        strncpy(t.command,
                command,
                sizeof(t.command) - 1);

        t.command[sizeof(t.command) - 1] = '\0';

        insert_task(queue, t);

        printf("[MASTER] Queued Task #%d: '%s' "
               "(Priority %d)\n",
               t.task_id,
               t.command,
               t.priority);
    }

    return NULL;
}

// ==========================================
// 11. MAIN FUNCTION
// ==========================================

int main() {

    queue = create_skiplist();

    if (!queue) {

        printf("[MASTER] Failed to create Skip List.\n");

        return -1;
    }

    int server_fd = create_server_socket(PORT);

    if (server_fd < 0) {

        free_skiplist(queue);

        return -1;
    }

    printf("\n=====================================\n");

    printf("[MASTER] Distributed Task Scheduler\n");

    printf("[MASTER] Server listening on Port %d\n", PORT);

    printf("=====================================\n");

    pthread_t listener_thread;

    if (pthread_create(&listener_thread,
                       NULL,
                       connection_listener,
                       &server_fd) != 0) {

        perror("[MASTER] Listener thread creation failed");

        close(server_fd);

        free_skiplist(queue);

        return -1;
    }

    pthread_detach(listener_thread);

    pthread_t cli_thread;

    if (pthread_create(&cli_thread,
                       NULL,
                       cli_handler,
                       NULL) != 0) {

        perror("[MASTER] CLI thread creation failed");

        close(server_fd);

        free_skiplist(queue);

        return -1;
    }

    pthread_join(cli_thread, NULL);

    printf("\n[MASTER] Shutting down scheduler CLI...\n");

    close(server_fd);

    free_skiplist(queue);

    printf("[MASTER] Clean shutdown complete.\n");

    return 0;
}
