
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <pthread.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <time.h>

#include "skiplist.h"
#include "socket.h"
#include "protocol.h"

#define MAX_WORKERS 32
#define MAX_HISTORY 256
#define API_PORT 8081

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
    int active_task_id;
    int disconnect_requested;
} Worker;

typedef struct {
    int task_id;
    int priority;
    char command[MAX_CMD_LEN];
    char status[16]; /* staged, pending, running, completed, failed */
    int worker_id;
    char created_at[32];
    char started_at[32];
    char completed_at[32];
    long duration_ms;
    char output[4096];
    int exit_code;
} TaskRecord;

typedef struct {
    int socket_fd;
    int worker_id;
} WorkerArg;

Worker workers[MAX_WORKERS];

int worker_count = 0;
int next_worker_id = 1001;

pthread_mutex_t workers_mutex = PTHREAD_MUTEX_INITIALIZER;

TaskRecord task_history[MAX_HISTORY];
int task_history_count = 0;
int global_task_id_counter = 100;
pthread_mutex_t history_mutex = PTHREAD_MUTEX_INITIALIZER;

static void current_time_str(char *buf, size_t len) {
    time_t now = time(NULL);
    struct tm tm_info;
    localtime_r(&now, &tm_info);
    strftime(buf, len, "%H:%M:%S", &tm_info);
}

static long elapsed_ms(struct timespec start, struct timespec end) {
    return (end.tv_sec - start.tv_sec) * 1000L +
           (end.tv_nsec - start.tv_nsec) / 1000000L;
}

static int record_new_task(const char *command, int priority, const char *initial_status, Task *out_task) {
    Task t;
    pthread_mutex_lock(&history_mutex);
    t.task_id = ++global_task_id_counter;
    t.priority = priority;
    strncpy(t.command, command, sizeof(t.command) - 1);
    t.command[sizeof(t.command) - 1] = '\0';

    int idx = task_history_count < MAX_HISTORY ? task_history_count++ : (MAX_HISTORY - 1);
    if (task_history_count == MAX_HISTORY && idx == MAX_HISTORY - 1) {
        memmove(&task_history[0], &task_history[1], sizeof(TaskRecord) * (MAX_HISTORY - 1));
    }
    memset(&task_history[idx], 0, sizeof(TaskRecord));
    task_history[idx].task_id = t.task_id;
    task_history[idx].priority = t.priority;
    strncpy(task_history[idx].command, t.command, sizeof(task_history[idx].command) - 1);
    strncpy(task_history[idx].status, initial_status, sizeof(task_history[idx].status) - 1);
    task_history[idx].worker_id = -1;
    current_time_str(task_history[idx].created_at, sizeof(task_history[idx].created_at));
    pthread_mutex_unlock(&history_mutex);

    if (out_task) *out_task = t;
    return t.task_id;
}

static int stage_task(const char *command, int priority) {
    return record_new_task(command, priority, "staged", NULL);
}

static int enqueue_task(const char *command, int priority) {
    Task t;
    int tid = record_new_task(command, priority, "pending", &t);
    insert_task(queue, t);
    return tid;
}

static int execute_staged_tasks(int target_task_id) {
    Task to_insert[MAX_HISTORY];
    int count = 0;

    pthread_mutex_lock(&history_mutex);
    for (int i = 0; i < task_history_count; i++) {
        if (strcmp(task_history[i].status, "staged") == 0 &&
            (target_task_id < 0 || task_history[i].task_id == target_task_id)) {
            strcpy(task_history[i].status, "pending");
            to_insert[count].task_id = task_history[i].task_id;
            to_insert[count].priority = task_history[i].priority;
            strncpy(to_insert[count].command, task_history[i].command, MAX_CMD_LEN - 1);
            to_insert[count].command[MAX_CMD_LEN - 1] = '\0';
            count++;
        }
    }
    pthread_mutex_unlock(&history_mutex);

    for (int i = 0; i < count; i++) {
        insert_task(queue, to_insert[i]);
    }
    return count;
}

static void mark_task_running(int task_id, int worker_id) {
    pthread_mutex_lock(&history_mutex);
    for (int i = task_history_count - 1; i >= 0; i--) {
        if (task_history[i].task_id == task_id) {
            strcpy(task_history[i].status, "running");
            task_history[i].worker_id = worker_id;
            current_time_str(task_history[i].started_at, sizeof(task_history[i].started_at));
            break;
        }
    }
    pthread_mutex_unlock(&history_mutex);
}

static void mark_task_finished(int task_id, int success, long duration_ms, const char *output) {
    pthread_mutex_lock(&history_mutex);
    for (int i = task_history_count - 1; i >= 0; i--) {
        if (task_history[i].task_id == task_id) {
            strcpy(task_history[i].status, success ? "completed" : "failed");
            task_history[i].duration_ms = duration_ms;
            task_history[i].exit_code = success ? 0 : 1;
            current_time_str(task_history[i].completed_at, sizeof(task_history[i].completed_at));
            if (output) {
                strncpy(task_history[i].output, output, sizeof(task_history[i].output) - 1);
                task_history[i].output[sizeof(task_history[i].output) - 1] = '\0';
            }
            break;
        }
    }
    pthread_mutex_unlock(&history_mutex);
}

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
    workers[index].active_task_id = -1;
    workers[index].disconnect_requested = 0;

    worker_count++;

    int id = workers[index].worker_id;

    printf("\n[MASTER] Worker %d registered successfully!\n", id);

    pthread_mutex_unlock(&workers_mutex);

    return id;
}

// ==========================================
// 4. UPDATE WORKER STATUS
// ==========================================

void update_worker_status(int socket_fd, int busy, int task_id) {

    pthread_mutex_lock(&workers_mutex);

    for (int i = 0; i < MAX_WORKERS; i++) {

        if (workers[i].is_connected &&
            workers[i].socket_fd == socket_fd) {

            workers[i].is_busy = busy;
            workers[i].active_tasks = busy ? 1 : 0;
            workers[i].active_task_id = busy ? task_id : -1;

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

static int is_worker_disconnect_requested(int socket_fd) {
    int req = 0;
    pthread_mutex_lock(&workers_mutex);
    for (int i = 0; i < MAX_WORKERS; i++) {
        if (workers[i].is_connected && workers[i].socket_fd == socket_fd) {
            req = workers[i].disconnect_requested;
            break;
        }
    }
    pthread_mutex_unlock(&workers_mutex);
    return req;
}

static int disconnect_worker_by_id(int worker_id) {
    int fd_to_shutdown = -1;
    pthread_mutex_lock(&workers_mutex);
    for (int i = 0; i < MAX_WORKERS; i++) {
        if (workers[i].is_connected && workers[i].worker_id == worker_id) {
            workers[i].disconnect_requested = 1;
            fd_to_shutdown = workers[i].socket_fd;
            break;
        }
    }
    pthread_mutex_unlock(&workers_mutex);

    if (fd_to_shutdown >= 0) {
        shutdown(fd_to_shutdown, SHUT_RDWR);
        printf("\n[MASTER] Requested disconnect/termination for Worker %d\n", worker_id);
        return 0;
    }
    return -1;
}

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
                     int worker_id,
                     int priority,
                     const char *command,
                     const char *output) {

    /* FIX-11: hold log_mutex for the full open→write→close sequence */
    pthread_mutex_lock(&log_mutex);

    FILE *log_file = fopen("logs/task_results.txt", "a");

    if (log_file != NULL) {

        fprintf(log_file,
                "========================================\n");

        fprintf(log_file,
                "[TASK ID #%d] Worker: #%d | Priority: %d | Command: '%s'\n",
                task_id, worker_id, priority, command);

        fprintf(log_file, "--- OUTPUT ---\n%s", output);

        fprintf(log_file,
                "========================================\n\n");

        fclose(log_file);

        printf("[MASTER] Successfully logged Task #%d (Worker %d)\n", task_id, worker_id);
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

        if (is_worker_disconnect_requested(worker_fd)) {
            break;
        }

        Task current_task;

        // Get highest-priority available task

        if (get_next_task(queue, &current_task) == 0) {

            sleep(1);
            continue;
        }

        // Mark worker BUSY

        update_worker_status(worker_fd, 1, current_task.task_id);
        mark_task_running(current_task.task_id, worker_id);

        struct timespec start_ts, end_ts;
        clock_gettime(CLOCK_MONOTONIC, &start_ts);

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

        clock_gettime(CLOCK_MONOTONIC, &end_ts);
        long dur_ms = elapsed_ms(start_ts, end_ts);

        if (rc == 0) {

            log_task_result(current_task.task_id,
                            worker_id,
                            current_task.priority,
                            current_task.command,
                            response_buf);

            mark_task_finished(current_task.task_id, 1, dur_ms, response_buf);

            /* Mark worker IDLE and increment completed count */
            update_worker_status(worker_fd, 0, -1);

            printf("[MASTER] Task #%d completed by Worker %d\n",
                   current_task.task_id, worker_id);

        } else {

            mark_task_finished(current_task.task_id, 0, dur_ms, "Worker disconnected or failed");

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

    char command[MAX_CMD_LEN];

    int priority;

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

        int new_task_id = enqueue_task(command, priority);

        printf("[MASTER] Queued Task #%d: '%s' "
               "(Priority %d)\n",
               new_task_id,
               command,
               priority);
    }

    return NULL;
}

// ==========================================
// 10B. EMBEDDED HTTP JSON API (PORT 8081)
// ==========================================

static void json_append_escaped(char *dst, size_t dst_size, size_t *pos, const char *src) {
    if (!src) return;
    for (size_t i = 0; src[i] != '\0' && *pos + 7 < dst_size; i++) {
        unsigned char c = (unsigned char)src[i];
        if (c == '"' || c == '\\') {
            dst[(*pos)++] = '\\';
            dst[(*pos)++] = (char)c;
        } else if (c == '\n') {
            dst[(*pos)++] = '\\';
            dst[(*pos)++] = 'n';
        } else if (c == '\r') {
            dst[(*pos)++] = '\\';
            dst[(*pos)++] = 'r';
        } else if (c == '\t') {
            dst[(*pos)++] = '\\';
            dst[(*pos)++] = 't';
        } else if (c < 0x20) {
            *pos += (size_t)snprintf(dst + *pos, dst_size - *pos, "\\u%04x", c);
        } else {
            dst[(*pos)++] = (char)c;
        }
    }
    dst[*pos] = '\0';
}

static void send_http_response(int fd, const char *status_line, const char *content_type, const char *body) {
    char header[512];
    size_t body_len = body ? strlen(body) : 0;
    int hlen = snprintf(
        header, sizeof(header),
        "%s\r\n"
        "Content-Type: %s\r\n"
        "Content-Length: %zu\r\n"
        "Access-Control-Allow-Origin: *\r\n"
        "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n"
        "Access-Control-Allow-Headers: Content-Type\r\n"
        "Connection: close\r\n"
        "\r\n",
        status_line, content_type, body_len
    );
    if (hlen > 0) {
        size_t sent = 0;
        while (sent < (size_t)hlen) {
            ssize_t n = send(fd, header + sent, (size_t)hlen - sent, 0);
            if (n <= 0) return;
            sent += (size_t)n;
        }
    }
    if (body && body_len > 0) {
        size_t sent = 0;
        while (sent < body_len) {
            ssize_t n = send(fd, body + sent, body_len - sent, 0);
            if (n <= 0) return;
            sent += (size_t)n;
        }
    }
}

static int parse_json_string_field(const char *json, const char *key, char *out, size_t out_size) {
    char pattern[64];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    const char *p = strstr(json, pattern);
    if (!p) return -1;
    p = strchr(p + strlen(pattern), ':');
    if (!p) return -1;
    p++;
    while (*p == ' ' || *p == '\t' || *p == '\n' || *p == '\r') p++;
    if (*p != '"') return -1;
    p++;
    size_t idx = 0;
    while (*p && *p != '"' && idx + 1 < out_size) {
        if (*p == '\\' && *(p + 1) != '\0') {
            p++;
            if (*p == 'n') out[idx++] = '\n';
            else if (*p == 'r') out[idx++] = '\r';
            else if (*p == 't') out[idx++] = '\t';
            else out[idx++] = *p;
        } else {
            out[idx++] = *p;
        }
        p++;
    }
    out[idx] = '\0';
    return 0;
}

static int parse_json_int_field(const char *json, const char *key, int *out_val) {
    char pattern[64];
    snprintf(pattern, sizeof(pattern), "\"%s\"", key);
    const char *p = strstr(json, pattern);
    if (!p) return -1;
    p = strchr(p + strlen(pattern), ':');
    if (!p) return -1;
    p++;
    while (*p == ' ' || *p == '\t' || *p == '\n' || *p == '\r') p++;
    char *endptr = NULL;
    long v = strtol(p, &endptr, 10);
    if (endptr == p) return -1;
    *out_val = (int)v;
    return 0;
}

static void handle_http_client(int client_fd) {
    char req[8192];
    ssize_t n = recv(client_fd, req, sizeof(req) - 1, 0);
    if (n <= 0) {
        close(client_fd);
        return;
    }
    req[n] = '\0';

    if (strncmp(req, "OPTIONS ", 8) == 0) {
        send_http_response(client_fd, "HTTP/1.1 204 No Content", "application/json", "");
        close(client_fd);
        return;
    }

    if (strncmp(req, "GET /api/state", 14) == 0) {
        size_t cap = 512 * 1024;
        char *json = (char *)malloc(cap);
        if (!json) {
            send_http_response(client_fd, "HTTP/1.1 500 Internal Server Error", "application/json", "{\"error\":\"oom\"}");
            close(client_fd);
            return;
        }
        size_t pos = 0;
        pos += (size_t)snprintf(json + pos, cap - pos, "{\"workers\":[");

        pthread_mutex_lock(&workers_mutex);
        int first_w = 1;
        for (int i = 0; i < MAX_WORKERS; i++) {
            if (workers[i].is_connected) {
                if (!first_w) pos += (size_t)snprintf(json + pos, cap - pos, ",");
                first_w = 0;
                pos += (size_t)snprintf(
                    json + pos, cap - pos,
                    "{\"worker_id\":%d,\"socket_fd\":%d,\"is_connected\":true,\"is_busy\":%s,\"tasks_completed\":%d,\"active_task_id\":%d}",
                    workers[i].worker_id,
                    workers[i].socket_fd,
                    workers[i].is_busy ? "true" : "false",
                    workers[i].tasks_completed,
                    workers[i].active_task_id
                );
            }
        }
        pthread_mutex_unlock(&workers_mutex);

        pos += (size_t)snprintf(json + pos, cap - pos, "],\"tasks\":[");

        pthread_mutex_lock(&history_mutex);
        for (int i = 0; i < task_history_count; i++) {
            if (i > 0) pos += (size_t)snprintf(json + pos, cap - pos, ",");
            TaskRecord *r = &task_history[i];
            pos += (size_t)snprintf(json + pos, cap - pos, "{\"task_id\":%d,\"priority\":%d,\"command\":\"", r->task_id, r->priority);
            json_append_escaped(json, cap, &pos, r->command);
            pos += (size_t)snprintf(json + pos, cap - pos, "\",\"status\":\"%s\",", r->status);
            if (r->worker_id >= 0) {
                pos += (size_t)snprintf(json + pos, cap - pos, "\"worker_id\":%d,", r->worker_id);
            } else {
                pos += (size_t)snprintf(json + pos, cap - pos, "\"worker_id\":null,");
            }
            pos += (size_t)snprintf(
                json + pos, cap - pos,
                "\"created_at\":\"%s\",\"started_at\":\"%s\",\"completed_at\":\"%s\",\"duration_ms\":%ld,\"exit_code\":%d,\"output\":\"",
                r->created_at, r->started_at, r->completed_at, r->duration_ms, r->exit_code
            );
            json_append_escaped(json, cap, &pos, r->output);
            pos += (size_t)snprintf(json + pos, cap - pos, "\"}");
            if (pos + 8192 >= cap) break;
        }
        pthread_mutex_unlock(&history_mutex);

        pos += (size_t)snprintf(json + pos, cap - pos, "]}");
        send_http_response(client_fd, "HTTP/1.1 200 OK", "application/json", json);
        free(json);
        close(client_fd);
        return;
    }

    if (strncmp(req, "POST /api/tasks/execute", 23) == 0) {
        const char *body = strstr(req, "\r\n\r\n");
        if (!body) body = strstr(req, "\n\n");
        int tid = -1;
        if (body) {
            parse_json_int_field(body, "task_id", &tid);
        }
        int executed = execute_staged_tasks(tid);
        printf("\n[MASTER/HTTP] Dispatched %d staged task(s) to Skip List\n", executed);
        fflush(stdout);
        char resp[128];
        snprintf(resp, sizeof(resp), "{\"executed\":%d}", executed);
        send_http_response(client_fd, "HTTP/1.1 200 OK", "application/json", resp);
        close(client_fd);
        return;
    }

    if (strncmp(req, "POST /api/tasks", 15) == 0) {
        const char *body = strstr(req, "\r\n\r\n");
        if (!body) body = strstr(req, "\n\n");
        if (!body) {
            send_http_response(client_fd, "HTTP/1.1 400 Bad Request", "application/json", "{\"error\":\"missing body\"}");
            close(client_fd);
            return;
        }
        char cmd[MAX_CMD_LEN] = "";
        int prio = 50;
        if (parse_json_string_field(body, "command", cmd, sizeof(cmd)) != 0 || strlen(cmd) == 0) {
            send_http_response(client_fd, "HTTP/1.1 400 Bad Request", "application/json", "{\"error\":\"invalid command\"}");
            close(client_fd);
            return;
        }
        parse_json_int_field(body, "priority", &prio);

        int tid = stage_task(cmd, prio);
        printf("\n[MASTER/HTTP] Staged Task #%d: '%s' (Priority %d)\n", tid, cmd, prio);
        fflush(stdout);

        char resp[128];
        snprintf(resp, sizeof(resp), "{\"task_id\":%d,\"status\":\"staged\"}", tid);
        send_http_response(client_fd, "HTTP/1.1 201 Created", "application/json", resp);
        close(client_fd);
        return;
    }

    if (strncmp(req, "POST /api/workers/disconnect", 28) == 0) {
        const char *body = strstr(req, "\r\n\r\n");
        if (!body) body = strstr(req, "\n\n");
        int wid = -1;
        if (!body || parse_json_int_field(body, "worker_id", &wid) != 0) {
            send_http_response(client_fd, "HTTP/1.1 400 Bad Request", "application/json", "{\"error\":\"missing worker_id\"}");
            close(client_fd);
            return;
        }
        if (disconnect_worker_by_id(wid) == 0) {
            char resp[128];
            snprintf(resp, sizeof(resp), "{\"disconnected\":%d}", wid);
            send_http_response(client_fd, "HTTP/1.1 200 OK", "application/json", resp);
        } else {
            send_http_response(client_fd, "HTTP/1.1 404 Not Found", "application/json", "{\"error\":\"worker not found\"}");
        }
        close(client_fd);
        return;
    }

    send_http_response(client_fd, "HTTP/1.1 404 Not Found", "application/json", "{\"error\":\"not found\"}");
    close(client_fd);
}

void *http_api_server(void *arg) {
    int api_fd = *(int *)arg;
    while (1) {
        struct sockaddr_in client_addr;
        socklen_t addrlen = sizeof(client_addr);
        int client_fd = accept(api_fd, (struct sockaddr *)&client_addr, &addrlen);
        if (client_fd < 0) continue;
        handle_http_client(client_fd);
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

    int api_fd = create_server_socket(API_PORT);
    if (api_fd >= 0) {
        printf("[MASTER] HTTP JSON API listening on Port %d\n", API_PORT);
        pthread_t api_thread;
        if (pthread_create(&api_thread, NULL, http_api_server, &api_fd) == 0) {
            pthread_detach(api_thread);
        }
    } else {
        printf("[MASTER] Warning: HTTP API port %d unavailable\n", API_PORT);
    }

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

    if (api_fd >= 0) close(api_fd);
    close(server_fd);

    free_skiplist(queue);

    printf("[MASTER] Clean shutdown complete.\n");

    return 0;
}
