#ifndef SOCKET_H
#define SOCKET_H

#include <sys/socket.h>

#define PORT 8080
#define BUFFER_SIZE 2048

int create_server_socket(int port);
int connect_to_server(const char *ip, int port);

#endif