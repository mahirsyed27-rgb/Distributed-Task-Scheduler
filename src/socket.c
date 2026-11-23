#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <arpa/inet.h>
#include <sys/socket.h>
#include "../include/socket.h"

/*
 * Phase 1 fixes applied to this file:
 *   FIX-6: create_server_socket() used (fd == 0) to detect socket()
 *           failure.  socket() returns -1 on error; fd 0 is stdin and
 *           is a valid (if unusual) file descriptor.  Changed to (< 0).
 *   FIX-7: bind() and listen() failures previously called exit().
 *           Changed to close the fd and return -1 so the caller
 *           (main) can run its own cleanup before exiting.
 *   FIX-8: setsockopt() return value is now checked and treated as a
 *           non-fatal warning (logged but not fatal — some platforms
 *           allow the bind to proceed).
 *   FIX-9: connect_to_server() now closes the socket before returning
 *           -1 on inet_pton or connect failure (plug a small fd leak).
 *   FIX-10: listen() backlog raised from 5 to 16 to support more
 *            simultaneous worker connection attempts (e.g. 4-worker tests).
 */

/* ------------------------------------------------------------------ */
/* create_server_socket                                                 */
/* ------------------------------------------------------------------ */
int create_server_socket(int port) {

    int server_fd;
    struct sockaddr_in address;
    int opt = 1;

    /* FIX-6: use < 0, not == 0 */
    if ((server_fd = socket(AF_INET, SOCK_STREAM, 0)) < 0) {
        perror("[SOCKET] socket() failed");
        return -1;
    }

    /* FIX-8: check setsockopt; log warning but keep going */
    if (setsockopt(server_fd, SOL_SOCKET, SO_REUSEADDR,
                   &opt, sizeof(opt)) < 0) {
        perror("[SOCKET] setsockopt SO_REUSEADDR warning");
        /* non-fatal: bind may still succeed */
    }

    address.sin_family      = AF_INET;
    address.sin_addr.s_addr = INADDR_ANY;
    address.sin_port        = htons(port);

    /* FIX-7: return -1 instead of exit() so caller can clean up */
    if (bind(server_fd,
             (struct sockaddr *)&address,
             sizeof(address)) < 0) {
        perror("[SOCKET] bind() failed");
        close(server_fd);
        return -1;
    }

    /* FIX-7 + FIX-10: return -1, raise backlog to 16 */
    if (listen(server_fd, 16) < 0) {
        perror("[SOCKET] listen() failed");
        close(server_fd);
        return -1;
    }

    return server_fd;
}

/* ------------------------------------------------------------------ */
/* connect_to_server                                                    */
/* ------------------------------------------------------------------ */
int connect_to_server(const char *ip, int port) {

    int sock;
    struct sockaddr_in serv_addr;

    if ((sock = socket(AF_INET, SOCK_STREAM, 0)) < 0) {
        return -1;
    }

    serv_addr.sin_family = AF_INET;
    serv_addr.sin_port   = htons(port);

    /* FIX-9: close socket on early error paths to avoid fd leak */
    if (inet_pton(AF_INET, ip, &serv_addr.sin_addr) <= 0) {
        close(sock);
        return -1;
    }

    if (connect(sock,
                (struct sockaddr *)&serv_addr,
                sizeof(serv_addr)) < 0) {
        close(sock);
        return -1;
    }

    return sock;
}
