#ifndef PROTOCOL_H
#define PROTOCOL_H

#include <stdint.h>

/*
 * Phase 2: TCP Message Framing Protocol
 * ======================================
 * TCP is a byte-stream protocol — a single send() may be delivered as
 * multiple recv() calls, and multiple send() calls may coalesce into one
 * recv().  This header defines a simple length-prefixed framing layer
 * that sits on top of the raw TCP socket to solve that problem.
 *
 * Wire format for EVERY message in both directions:
 *
 *   +-----------+------------------------------+
 *   |  length   |          payload             |
 *   |  4 bytes  |       'length' bytes         |
 *   | (uint32_t |  (task command  OR  result)  |
 *   | big-endian|                              |
 *   |  network  |                              |
 *   |   order)  |                              |
 *   +-----------+------------------------------+
 *
 * The receiver reads the 4-byte header first to learn the exact payload
 * size, then reads exactly that many bytes — regardless of how many TCP
 * segments the data arrived in.
 */

/* Maximum payload bytes in a single message (64 KB) */
#define PROTO_MAX_MSG_SIZE  (64u * 1024u)

/* Size of the fixed length prefix (bytes) */
#define PROTO_HEADER_SIZE   4u

/* ------------------------------------------------------------------ */

/*
 * proto_send
 * ----------
 * Sends 'len' bytes from 'data' over socket 'fd'.
 * Writes the 4-byte big-endian length header first, then the payload.
 * Loops internally until every byte has been written, handling the
 * POSIX partial-send case transparently.
 *
 * Returns:  0  on success
 *          -1  on socket error, connection closed, or oversized payload
 */
int proto_send(int fd, const char *data, uint32_t len);

/*
 * proto_recv
 * ----------
 * Reads one complete framed message from socket 'fd'.
 * Reads the 4-byte length header, validates it, then reads exactly that
 * many payload bytes into 'buf'.  The result is null-terminated.
 * *out_len (may be NULL) receives the payload byte count.
 *
 * Returns:  0  on success
 *          -1  on socket error or connection closed by peer
 *          -2  if the declared length exceeds PROTO_MAX_MSG_SIZE or
 *              the caller-supplied buf_size (message rejected; caller
 *              should close the connection)
 */
int proto_recv(int fd, char *buf, uint32_t buf_size, uint32_t *out_len);

#endif /* PROTOCOL_H */

