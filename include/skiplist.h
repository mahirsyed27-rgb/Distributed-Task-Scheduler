#ifndef SKIPLIST_H
#define SKIPLIST_H

#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>

#define MAX_LEVEL 6  // Defines maximum levels for Skip List indexing
#define MAX_CMD_LEN 2048

typedef struct Task {
    int task_id;
    int priority;
    char command[MAX_CMD_LEN];
} Task;

typedef struct SkipNode {
    Task task;
    struct SkipNode **forward;
} SkipNode;

typedef struct SkipList {
    int level;
    SkipNode *header;
} SkipList;

// Function declarations
SkipList* create_skiplist();
void free_skiplist(SkipList *list);
void insert_task(SkipList *list, Task task);
int get_next_task(SkipList *list, Task *task);

#endif