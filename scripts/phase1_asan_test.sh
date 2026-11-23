#!/bin/bash
# Phase 1 test with ASAN master binary + 4 workers
set -u
cd /mnt/c/Users/syed_/OneDrive/Documents/Distributed_scheduler

FIFO=/tmp/phase1_fifo
rm -f "$FIFO"; mkfifo "$FIFO"
truncate -s 0 logs/task_results.txt
> /tmp/masan.txt

./scheduler_asan < "$FIFO" > /tmp/masan.txt 2>&1 &
MASTER_PID=$!

# keep FIFO write end open
exec 3>"$FIFO"

# wait for port 8080
for i in $(seq 1 20); do
    sleep 0.3
    if ss -tlnp 2>/dev/null | grep -q ':8080'; then
        echo "[TEST] Port 8080 up after ${i} * 0.3 s"
        break
    fi
done

# connect 4 workers
> /tmp/w1.txt; > /tmp/w2.txt; > /tmp/w3.txt; > /tmp/w4.txt
./worker 127.0.0.1 >> /tmp/w1.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/w2.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/w3.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/w4.txt 2>&1 &
sleep 1

# submit 7 tasks (un-ordered priorities)
printf 'echo PRIORITY-HIGH-task-A\n100\n' >&3
printf 'hostname\n80\n'                   >&3
printf 'date\n70\n'                       >&3
printf 'uname -r\n60\n'                   >&3
printf 'echo PRIORITY-MED-task-B\n50\n'   >&3
printf 'echo CONCURRENT-LOG-TEST-1\n45\n' >&3
printf 'echo PRIORITY-LOW-task-C\n10\n'   >&3

echo "[TEST] Tasks submitted — waiting 6s..."
sleep 6

printf 'workers\n' >&3
sleep 0.5
printf 'exit\n'    >&3
exec 3>&-

wait "$MASTER_PID"
echo "Master exit code: $?"

echo "=== MASTER/ASAN OUTPUT ==="
cat /tmp/masan.txt

echo ""
echo "=== TASK LOG ==="
cat logs/task_results.txt

echo ""
echo "=== WORKER LOGS ==="
for i in 1 2 3 4; do
    echo "--- Worker $i ---"
    cat /tmp/w${i}.txt
done

TASK_COUNT=$(grep -c '^\[TASK ID' logs/task_results.txt 2>/dev/null || echo 0)
echo ""
echo "=== SUMMARY ==="
echo "Tasks in log: $TASK_COUNT / 7"
[ "$TASK_COUNT" -eq 7 ] && echo "PASS" || echo "FAIL"

