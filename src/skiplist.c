#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
#include "../include/skiplist.h"

// Mutex lock to protect concurrency across threads
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;

SkipNode *create_node(int level, Task task) {
    SkipNode *n = (SkipNode *)malloc(sizeof(SkipNode));
    if (!n) return NULL;

    n->task = task;
    n->forward = (SkipNode **)malloc(sizeof(SkipNode *) * (level + 1));
    for (int i = 0; i <= level; i++) {
        n->forward[i] = NULL;
    }
    return n;
}

SkipList *create_skiplist() {
    SkipList *list = (SkipList *)malloc(sizeof(SkipList));
    if (!list) return NULL;

    list->level = 0;
    Task dummy_task = {0, -1, ""};
    list->header = create_node(MAX_LEVEL, dummy_task);
    return list;
}

int random_level() {
    int lvl = 0;
    while ((rand() % 2) && lvl < MAX_LEVEL) {
        lvl++;
    }
    return lvl;
}

void insert_task(SkipList *list, Task task) {
    pthread_mutex_lock(&lock);

    SkipNode *update[MAX_LEVEL + 1];
    SkipNode *current = list->header;

    // Search from highest level down to find insertion points (highest priority first)
    for (int i = list->level; i >= 0; i--) {
        while (current->forward[i] != NULL && current->forward[i]->task.priority >= task.priority) {
            current = current->forward[i];
        }
        update[i] = current;
    }

    int rlevel = random_level();
    if (rlevel > list->level) {
        for (int i = list->level + 1; i <= rlevel; i++) {
            update[i] = list->header;
        }
        list->level = rlevel;
    }

    SkipNode *new_node = create_node(rlevel, task);
    for (int i = 0; i <= rlevel; i++) {
        new_node->forward[i] = update[i]->forward[i];
        update[i]->forward[i] = new_node;
    }

    pthread_mutex_unlock(&lock);
}

int get_next_task(SkipList *list, Task *task) {
    pthread_mutex_lock(&lock);

    if (!list || !list->header || !list->header->forward[0]) {
        pthread_mutex_unlock(&lock);
        return 0; // Queue is empty
    }

    // Pop top node from base level
    SkipNode *node = list->header->forward[0];
    *task = node->task;

    for (int i = 0; i <= list->level; i++) {
        if (list->header->forward[i] == node) {
            list->header->forward[i] = node->forward[i];
        }
    }

    free(node->forward);
    free(node);

    pthread_mutex_unlock(&lock);
    return 1; // Task successfully popped
}

void free_skiplist(SkipList *list) {
    if (!list) return;

    SkipNode *current = list->header->forward[0];
    while (current != NULL) {
        SkipNode *next = current->forward[0];
        free(current->forward);
        free(current);
        current = next;
    }

    free(list->header->forward);
    free(list->header);
    free(list);
}