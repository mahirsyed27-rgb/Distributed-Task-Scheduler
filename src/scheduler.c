#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <sys/socket.h>
#include <netinet/in.h>

#include "skiplist.h"
#include "socket.h"

// 1. Global Queue Reference
SkipList *queue = NULL;

// 2. Logging Helper
void log_task_result(int task_id, const char *command, const char *output) {
    FILE *log_file = fopen("logs/task_results.txt", "a");
    if (log_file != NULL) {
        fprintf(log_file, "========================================\n");
        fprintf(log_file, "[TASK ID #%d] Command: '%s'\n", task_id, command);
        fprintf(log_file, "--- OUTPUT ---\n%s", output);
        fprintf(log_file, "========================================\n\n");
        fclose(log_file);
        printf("[MASTER] Successfully logged Task #%d output to logs/task_results.txt\n", task_id);
    }
}

// 3. Worker Communication Thread
void *handle_worker(void *arg) {
    int worker_fd = *(int *)arg;
    free(arg);

    while (1) {
        Task current_task;
        if (get_next_task(queue, &current_task) == 0) {
            sleep(1);
            continue;
        }

        if (send(worker_fd, current_task.command, strlen(current_task.command), 0) <= 0) {
            printf("[MASTER] Worker disconnected.\n");
            break;
        }

        char response_buf[4096];
        memset(response_buf, 0, sizeof(response_buf));

        int bytes_read = recv(worker_fd, response_buf, sizeof(response_buf) - 1, 0);
        if (bytes_read > 0) {
            log_task_result(current_task.task_id, current_task.command, response_buf);
        } else {
            printf("[MASTER] Failed to receive response for Task #%d.\n", current_task.task_id);
            break;
        }
    }

    close(worker_fd);
    return NULL;
}

// 4. Connection Listener Thread (MUST BE ABOVE main)
void *connection_listener(void *arg) {
    int server_fd = *(int *)arg;
    struct sockaddr_in address;
    int addrlen = sizeof(address);

    while (1) {
        int *new_socket = malloc(sizeof(int));
        if (!new_socket) continue;

        *new_socket = accept(server_fd, (struct sockaddr *)&address, (socklen_t *)&addrlen);
        if (*new_socket < 0) {
            perror("[MASTER] Accept failed");
            free(new_socket);
            continue;
        }

        printf("\n[MASTER] New Worker connected successfully!\n> ");
        fflush(stdout);

        pthread_t thread_id;
        if (pthread_create(&thread_id, NULL, handle_worker, (void *)new_socket) < 0) {
            perror("[MASTER] Could not create worker thread");
            close(*new_socket);
            free(new_socket);
        } else {
            pthread_detach(thread_id);
        }
    }
    return NULL;
}

// 5. CLI Handler Thread
void *cli_handler(void *arg) {
    char command[256];
    int priority;
    int task_id_counter = 100;

    while (1) {
        printf("\n> Enter command to dispatch (or 'exit' to quit): ");
        if (fgets(command, sizeof(command), stdin) == NULL) break;

        command[strcspn(command, "\n")] = 0; // strip newline

        if (strcmp(command, "exit") == 0) {
            break;
        }

        printf("Enter Priority (higher number = higher priority): ");
        if (scanf("%d", &priority) != 1) {
            priority = 1;
        }
        while (getchar() != '\n'); // clear stdin buffer

        Task t;
        t.task_id = ++task_id_counter;
        t.priority = priority;
        strncpy(t.command, command, sizeof(t.command));

        insert_task(queue, t);
        printf("[MASTER] Queued Task #%d: '%s' (Priority %d)\n", t.task_id, t.command, t.priority);
    }
    return NULL;
}

// 6. main() at the bottom
int main() {
    queue = create_skiplist();
    if (!queue) return -1;

    int server_fd = create_server_socket(PORT);
    if (server_fd < 0) {
        free_skiplist(queue);
        return -1;
    }

    printf("[MASTER] Server listening on Port %d for Workers...\n", PORT);

    pthread_t listener_thread;
    if (pthread_create(&listener_thread, NULL, connection_listener, &server_fd) != 0) {
        close(server_fd);
        free_skiplist(queue);
        return -1;
    }
    pthread_detach(listener_thread);

    pthread_t cli_thread;
    if (pthread_create(&cli_thread, NULL, cli_handler, NULL) != 0) {
        close(server_fd);
        free_skiplist(queue);
        return -1;
    }

    pthread_join(cli_thread, NULL);

    printf("[MASTER] Shutting down scheduler CLI...\n");
    close(server_fd);
    free_skiplist(queue);

    printf("[MASTER] Clean shutdown complete.\n");
    return 0;
}