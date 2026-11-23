#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
#include "../include/skiplist.h"

/*
 * Phase 1 fixes applied to this file:
 *   FIX-1: create_node() now checks malloc failure for ->forward and frees
 *           the node itself before returning NULL.
 *   FIX-2: create_skiplist() checks if header creation failed and frees the
 *           SkipList struct before returning NULL (prevents crash on OOM).
 *   FIX-3: insert_task() checks create_node() return; aborts cleanly on OOM
 *           instead of NULL-dereferencing.
 *   FIX-4: get_next_task() copies *task BEFORE touching any list pointers,
 *           and the removal loop uses the proven correct head-node approach:
 *           since the removed node is ALWAYS header->forward[0] (highest
 *           priority), its only predecessors at every level are the header
 *           sentinel itself — so checking header->forward[i] == node is
 *           both necessary and sufficient. Original logic is preserved; a
 *           concurrent-traversal bug in the update-array variant was
 *           identified and reverted.
 *   FIX-5: get_next_task() decrements list->level after a pop so stale
 *           upper levels are pruned, keeping traversal O(log n).
 */

/* Mutex protecting all Skip List operations across threads */
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;

/* ------------------------------------------------------------------ */
/* create_node                                                          */
/* ------------------------------------------------------------------ */
SkipNode *create_node(int level, Task task) {

    SkipNode *n = (SkipNode *)malloc(sizeof(SkipNode));
    if (!n) return NULL;

    n->task    = task;
    n->forward = (SkipNode **)malloc(sizeof(SkipNode *) * (level + 1));

    /* FIX-1: check ->forward allocation; free node on failure */
    if (!n->forward) {
        free(n);
        return NULL;
    }

    for (int i = 0; i <= level; i++) {
        n->forward[i] = NULL;
    }

    return n;
}

/* ------------------------------------------------------------------ */
/* create_skiplist                                                      */
/* ------------------------------------------------------------------ */
SkipList *create_skiplist() {

    SkipList *list = (SkipList *)malloc(sizeof(SkipList));
    if (!list) return NULL;

    list->level = 0;

    Task dummy_task = {0, -1, ""};

    list->header = create_node(MAX_LEVEL, dummy_task);

    /* FIX-2: check header creation */
    if (!list->header) {
        free(list);
        return NULL;
    }

    return list;
}

/* ------------------------------------------------------------------ */
/* random_level                                                         */
/* ------------------------------------------------------------------ */
int random_level() {
    int lvl = 0;
    while ((rand() % 2) && lvl < MAX_LEVEL) {
        lvl++;
    }
    return lvl;
}

/* ------------------------------------------------------------------ */
/* insert_task                                                          */
/* ------------------------------------------------------------------ */
void insert_task(SkipList *list, Task task) {

    pthread_mutex_lock(&lock);

    SkipNode *update[MAX_LEVEL + 1];
    SkipNode *current = list->header;

    /* Search from highest level down; highest priority dequeued first */
    for (int i = list->level; i >= 0; i--) {
        while (current->forward[i] != NULL &&
               current->forward[i]->task.priority >= task.priority) {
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

    /* FIX-3: guard against OOM in create_node */
    SkipNode *new_node = create_node(rlevel, task);
    if (!new_node) {
        pthread_mutex_unlock(&lock);
        fprintf(stderr,
                "[SKIPLIST] ERROR: malloc failed — Task #%d dropped.\n",
                task.task_id);
        return;
    }

    for (int i = 0; i <= rlevel; i++) {
        new_node->forward[i] = update[i]->forward[i];
        update[i]->forward[i] = new_node;
    }

    pthread_mutex_unlock(&lock);
}

/* ------------------------------------------------------------------ */
/* get_next_task                                                        */
/* ------------------------------------------------------------------ */
int get_next_task(SkipList *list, Task *task) {

    pthread_mutex_lock(&lock);

    if (!list || !list->header || !list->header->forward[0]) {
        pthread_mutex_unlock(&lock);
        return 0;   /* queue is empty */
    }

    /*
     * The highest-priority node is ALWAYS header->forward[0] because the
     * skip list is ordered descending by priority.  Removing the head node
     * means its only predecessor at every level it occupies is the header
     * sentinel itself — no intermediate node can sit between header and
     * the highest-priority node.
     *
     * FIX-4: Copy the task BEFORE touching any pointers.
     * FIX-5: After unlinking, check whether the top levels are now empty
     *        and decrement list->level accordingly so traversal stays O(log n).
     */
    SkipNode *node = list->header->forward[0];

    /* Safe copy before we unlink or free anything */
    *task = node->task;

    /* Unlink node from every level where the header still points to it */
    for (int i = 0; i <= list->level; i++) {
        if (list->header->forward[i] != node)
            break;  /* node does not appear at this level or higher */
        list->header->forward[i] = node->forward[i];
    }

    /* FIX-5: prune stale upper levels so list->level stays accurate */
    while (list->level > 0 &&
           list->header->forward[list->level] == NULL) {
        list->level--;
    }

    free(node->forward);
    free(node);

    pthread_mutex_unlock(&lock);
    return 1;   /* task successfully popped */
}

/* ------------------------------------------------------------------ */
/* free_skiplist                                                        */
/* ------------------------------------------------------------------ */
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
