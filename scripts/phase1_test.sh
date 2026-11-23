#!/bin/bash
# Phase 1 integration test — robust version
# Keeps master alive via FIFO; waits for port 8080 before starting workers.

set -u
cd /mnt/c/Users/syed_/OneDrive/Documents/Distributed_scheduler

FIFO=/tmp/sched_fifo
rm -f "$FIFO"; mkfifo "$FIFO"

truncate -s 0 logs/task_results.txt

echo "[TEST] Starting master..."
./scheduler < "$FIFO" > /tmp/master_out.txt 2>&1 &
MASTER_PID=$!

# Keep FIFO write-end open so master's stdin never gets EOF early
exec 3>"$FIFO"

# Wait up to 5 s for port 8080 to appear
for i in $(seq 1 10); do
    sleep 0.5
    if ss -tlnp 2>/dev/null | grep -q ':8080'; then
        echo "[TEST] Port 8080 is up after ${i} * 0.5 s"
        break
    fi
done

if ! ss -tlnp 2>/dev/null | grep -q ':8080'; then
    echo "[TEST] ERROR: master never bound port 8080. Aborting."
    printf 'exit\n' >&3; exec 3>&-; wait "$MASTER_PID"; exit 1
fi

# Connect 4 workers
echo "[TEST] Connecting 4 workers..."
> /tmp/w1.txt; > /tmp/w2.txt; > /tmp/w3.txt; > /tmp/w4.txt
./worker 127.0.0.1 >> /tmp/w1.txt 2>&1 & W1=$!
./worker 127.0.0.1 >> /tmp/w2.txt 2>&1 & W2=$!
./worker 127.0.0.1 >> /tmp/w3.txt 2>&1 & W3=$!
./worker 127.0.0.1 >> /tmp/w4.txt 2>&1 & W4=$!

sleep 1    # let workers register

# Submit 7 tasks with INTENTIONALLY un-ordered priorities
# Expected dispatch order (by priority DESC): 100, 80, 70, 60, 50, 45, 10
printf 'echo PRIORITY-HIGH-task-A\n100\n'   >&3
printf 'hostname\n80\n'                      >&3
printf 'date\n70\n'                          >&3
printf 'uname -r\n60\n'                      >&3
printf 'echo PRIORITY-MED-task-B\n50\n'      >&3
printf 'echo CONCURRENT-LOG-TEST-1\n45\n'    >&3
printf 'echo PRIORITY-LOW-task-C\n10\n'      >&3

echo "[TEST] 7 tasks submitted. Waiting 6s for execution..."
sleep 6

# Ask for worker registry then exit
printf 'workers\n' >&3
sleep 0.5
printf 'exit\n'    >&3
exec 3>&-

wait "$MASTER_PID"
sleep 1

echo ""
echo "================================================"
echo "=== MASTER OUTPUT ==="
echo "================================================"
cat /tmp/master_out.txt

echo ""
echo "================================================"
echo "=== TASK LOG (logs/task_results.txt) ==="
echo "================================================"
cat logs/task_results.txt

echo ""
echo "================================================"
echo "=== WORKER LOGS ==="
echo "================================================"
for i in 1 2 3 4; do
    echo "--- Worker $i ---"
    cat /tmp/w${i}.txt
done

echo ""
echo "================================================"
echo "=== TEST SUMMARY ==="
echo "================================================"
TASK_COUNT=$(grep -c '^\[TASK ID' logs/task_results.txt 2>/dev/null || echo 0)
echo "Tasks logged in task_results.txt: $TASK_COUNT / 7 expected"
if [ "$TASK_COUNT" -eq 7 ]; then
    echo "PASS: All 7 tasks logged"
else
    echo "FAIL: Expected 7, got $TASK_COUNT"
fi
