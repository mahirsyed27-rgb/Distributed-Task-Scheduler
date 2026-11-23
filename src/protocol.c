#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include <arpa/inet.h>
#include <sys/socket.h>
#include "../include/protocol.h"

/*
 * Phase 2: TCP Message Framing — Implementation
 * ===============================================
 *
 * send_all / recv_all
 * -------------------
 * POSIX does not guarantee that send() or recv() transfer the full
 * requested byte count in a single call.  These two helpers loop
 * until every byte has been sent or received, or until an error
 * (or connection closure) is detected.
 *
 * Both return 0 on full success, -1 on error or peer disconnect.
 */

/* ------------------------------------------------------------------ */
/* send_all — internal helper                                          */
/* ------------------------------------------------------------------ */
static int send_all(int fd, const char *buf, uint32_t len) {
    uint32_t total = 0;
    while (total < len) {
        ssize_t n = send(fd, buf + total, (size_t)(len - total), 0);
        if (n <= 0)
            return -1;      /* socket error or connection closed */
        total += (uint32_t)n;
    }
    return 0;
}

/* ------------------------------------------------------------------ */
/* recv_all — internal helper                                          */
/* ------------------------------------------------------------------ */
static int recv_all(int fd, char *buf, uint32_t len) {
    uint32_t total = 0;
    while (total < len) {
        ssize_t n = recv(fd, buf + total, (size_t)(len - total), 0);
        if (n <= 0)
            return -1;      /* socket error or connection closed */
        total += (uint32_t)n;
    }
    return 0;
}

/* ------------------------------------------------------------------ */
/* proto_send                                                          */
/* ------------------------------------------------------------------ */
int proto_send(int fd, const char *data, uint32_t len) {

    /* Reject payloads that exceed the protocol limit */
    if (len > PROTO_MAX_MSG_SIZE) {
        fprintf(stderr,
                "[PROTO] proto_send: payload too large (%u bytes, "
                "max %u). Message not sent.\n",
                len, PROTO_MAX_MSG_SIZE);
        return -1;
    }

    /* Step 1: send the 4-byte big-endian length header */
    uint32_t net_len = htonl(len);
    if (send_all(fd, (const char *)&net_len, PROTO_HEADER_SIZE) != 0)
        return -1;

    /* Step 2: send the payload (len == 0 is legal: empty message) */
    if (len > 0 && send_all(fd, data, len) != 0)
        return -1;

    return 0;
}

/* ------------------------------------------------------------------ */
/* proto_recv                                                          */
/* ------------------------------------------------------------------ */
int proto_recv(int fd, char *buf, uint32_t buf_size, uint32_t *out_len) {

    /* Step 1: read the 4-byte length header */
    uint32_t net_len = 0;
    if (recv_all(fd, (char *)&net_len, PROTO_HEADER_SIZE) != 0)
        return -1;      /* peer disconnected or socket error */

    uint32_t msg_len = ntohl(net_len);

    /* Step 2: validate — reject oversized or buffer-busting messages */
    if (msg_len > PROTO_MAX_MSG_SIZE) {
        fprintf(stderr,
                "[PROTO] proto_recv: oversized message declared "
                "(%u bytes, max %u). Connection will be closed.\n",
                msg_len, PROTO_MAX_MSG_SIZE);
        return -2;
    }

    /*
     * We need msg_len payload bytes PLUS one byte for the null
     * terminator we add below.  Reject if that would overflow buf.
     */
    if (msg_len + 1u > buf_size) {
        fprintf(stderr,
                "[PROTO] proto_recv: message (%u bytes) does not fit "
                "in buffer (%u bytes). Connection will be closed.\n",
                msg_len, buf_size);
        return -2;
    }

    /* Step 3: read exactly msg_len payload bytes */
    if (msg_len > 0 && recv_all(fd, buf, msg_len) != 0)
        return -1;

    /* Step 4: null-terminate for safe use as a C string */
    buf[msg_len] = '\0';

    if (out_len)
        *out_len = msg_len;

    return 0;
}

