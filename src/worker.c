#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/socket.h>
#include "socket.h"

// Place the function right above main() or above your worker loop
void execute_and_respond(int master_fd, const char *command) {
    FILE *fp = popen(command, "r");
    if (fp == NULL) {
        char err[] = "Execution failed\n";
        send(master_fd, err, strlen(err), 0);
        return;
    }

    char buffer[1024];
    char result[4096] = "";

    while (fgets(buffer, sizeof(buffer), fp) != NULL) {
        // Prevent buffer overflow if stdout exceeds 4096 bytes
        if (strlen(result) + strlen(buffer) < sizeof(result) - 1) {
            strcat(result, buffer);
        }
    }
    pclose(fp);

    // Send stdout back to Master over the socket
    send(master_fd, result, strlen(result), 0);
}


int main(int argc, char const *argv[]) {
    if (argc < 2) {
        printf("Usage: ./worker <Master_IP>\n");
        return -1;
    }

    int worker_id = getpid();

    printf("[WORKER %d] Starting...\n", worker_id);

    int master_fd = connect_to_server(argv[1], PORT);

    if (master_fd < 0) {
        printf("[WORKER %d] Failed to connect to Master.\n", worker_id);
        return -1;
    }

    printf("[WORKER %d] Connected to Master successfully!\n", worker_id);
    printf("[WORKER %d] STATUS: IDLE\n", worker_id);

    char command_buf[256];

    while (1) {
        memset(command_buf, 0, sizeof(command_buf));

        int bytes_received = recv(
            master_fd,
            command_buf,
            sizeof(command_buf) - 1,
            0
        );

        if (bytes_received <= 0) {
            printf("[WORKER %d] Master disconnected. Exiting.\n", worker_id);
            break;
        }

        command_buf[bytes_received] = '\0';

        printf("[WORKER %d] STATUS: BUSY\n", worker_id);
        printf("[WORKER %d] Executing: '%s'\n", worker_id, command_buf);

        execute_and_respond(master_fd, command_buf);

        printf("[WORKER %d] STATUS: IDLE\n", worker_id);
    }

    close(master_fd);
    return 0;
}
