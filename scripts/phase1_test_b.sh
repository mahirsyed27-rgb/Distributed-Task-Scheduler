#!/bin/bash
# Phase 1 test: 4 workers, regular build, more verbose diagnostics
set -u
cd /mnt/c/Users/syed_/OneDrive/Documents/Distributed_scheduler

FIFO=/tmp/phase1b_fifo
rm -f "$FIFO"; mkfifo "$FIFO"
truncate -s 0 logs/task_results.txt

echo "[TEST] Starting master..."
./scheduler < "$FIFO" > /tmp/master_b.txt 2>&1 &
MASTER_PID=$!
echo "[TEST] Master PID: $MASTER_PID"

# IMPORTANT: open FIFO write-end in background so we don't block
# (mkfifo open blocks until both sides are open)
(
    sleep 0.3    # let master open read end first
    exec 4>"$FIFO"

    # wait for port
    for i in $(seq 1 20); do
        sleep 0.3
        if ss -tlnp 2>/dev/null | grep -q ':8080'; then
            echo "[FIFO-WRITER] Port 8080 up"
            break
        fi
    done

    # give workers time to connect
    sleep 1

    # submit tasks
    printf 'echo PRIORITY-HIGH-task-A\n100\n' >&4
    printf 'hostname\n80\n'                   >&4
    printf 'date\n70\n'                       >&4
    printf 'uname -r\n60\n'                   >&4
    printf 'echo PRIORITY-MED-task-B\n50\n'   >&4
    printf 'echo CONCURRENT-LOG-TEST-1\n45\n' >&4
    printf 'echo PRIORITY-LOW-task-C\n10\n'   >&4
    echo "[FIFO-WRITER] 7 tasks submitted"

    sleep 7
    printf 'workers\n' >&4
    sleep 0.5
    printf 'exit\n'    >&4
    exec 4>&-
    echo "[FIFO-WRITER] Done"
) &
WRITER_PID=$!

# Wait for port to be up before connecting workers
for i in $(seq 1 20); do
    sleep 0.3
    if ss -tlnp 2>/dev/null | grep -q ':8080'; then
        echo "[TEST] Port 8080 confirmed"
        break
    fi
done

# Connect 4 workers
> /tmp/w1.txt; > /tmp/w2.txt; > /tmp/w3.txt; > /tmp/w4.txt
echo "[TEST] Connecting 4 workers..."
./worker 127.0.0.1 >> /tmp/w1.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/w2.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/w3.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/w4.txt 2>&1 &

echo "[TEST] Waiting for master to finish..."
wait "$MASTER_PID"
MASTER_EXIT=$?
wait "$WRITER_PID" 2>/dev/null

echo "[TEST] Master exited with code: $MASTER_EXIT"
echo ""
echo "=== MASTER OUTPUT ==="
cat /tmp/master_b.txt
echo ""
echo "=== TASK LOG ==="
cat logs/task_results.txt
echo ""
echo "=== WORKER LOGS ==="
for i in 1 2 3 4; do
    echo "--- Worker $i ---"
    cat /tmp/w${i}.txt
done
echo ""
TASK_COUNT=$(grep -c '^\[TASK ID' logs/task_results.txt 2>/dev/null || echo 0)
echo "=== SUMMARY: $TASK_COUNT / 7 tasks logged ==="
[ "$TASK_COUNT" -eq 7 ] && echo "PASS" || echo "PARTIAL/FAIL"

