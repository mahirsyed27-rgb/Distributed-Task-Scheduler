#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <sys/socket.h>
#include "socket.h"
#include "protocol.h"
#include "skiplist.h"

/*
 * execute_and_respond
 * -------------------
 * Runs 'command' via popen(), collects stdout, then sends the result
 * back to the Master using the Phase 2 framing protocol.
 *
 * Phase 2 change: both send() calls replaced with proto_send() so the
 * Master receives a properly framed message it can read with proto_recv().
 */
void execute_and_respond(int master_fd, const char *command) {
    FILE *fp = popen(command, "r");
    if (fp == NULL) {
        const char err[] = "Execution failed\n";
        /* Phase 2: framed send even for the error response */
        proto_send(master_fd, err, (uint32_t)strlen(err));
        return;
    }

    char buffer[1024];
    char result[4096] = "";

    while (fgets(buffer, sizeof(buffer), fp) != NULL) {
        /* Accumulate stdout; guard against buffer overflow */
        if (strlen(result) + strlen(buffer) < sizeof(result) - 1) {
            strcat(result, buffer);
        }
    }
    pclose(fp);

    /* Phase 2: framed send — 4-byte length prefix + stdout payload */
    proto_send(master_fd, result, (uint32_t)strlen(result));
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

    char command_buf[MAX_CMD_LEN];

    while (1) {
        /*
         * Phase 2 — framed recv:
         * Reads the 4-byte length header from the Master, then reads
         * exactly that many bytes into command_buf.  Handles partial
         * TCP reads internally — a command split across multiple TCP
         * segments is reassembled correctly before popen() is called.
         */
        uint32_t cmd_len = 0;
        int rc = proto_recv(master_fd,
                            command_buf,
                            (uint32_t)sizeof(command_buf),
                            &cmd_len);

        if (rc != 0) {
            printf("[WORKER %d] Master disconnected or framing error."
                   " Exiting.\n", worker_id);
            break;
        }

        printf("[WORKER %d] STATUS: BUSY\n", worker_id);
        printf("[WORKER %d] Executing: '%s'\n", worker_id, command_buf);

        execute_and_respond(master_fd, command_buf);

        printf("[WORKER %d] STATUS: IDLE\n", worker_id);
    }

    close(master_fd);
    return 0;
}
