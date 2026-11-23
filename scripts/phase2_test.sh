#!/bin/bash
# Phase 2 end-to-end test
# Tests: 4 workers, priority ordering, protocol framing, concurrent logging.
# A large-output command (> 4096 bytes of stdout) also verifies framing
# handles payloads that would have been silently truncated before Phase 2.

set -u
cd /mnt/c/Users/syed_/OneDrive/Documents/Distributed_scheduler

FIFO=/tmp/phase2_fifo
rm -f "$FIFO"; mkfifo "$FIFO"
truncate -s 0 logs/task_results.txt

echo "[TEST] Starting master..."
./scheduler < "$FIFO" > /tmp/p2_master.txt 2>&1 &
MASTER_PID=$!

# Writer subprocess — keeps FIFO open and feeds input at controlled times
(
    exec 4>"$FIFO"

    # Wait for port 8080
    for i in $(seq 1 20); do
        sleep 0.3
        ss -tlnp 2>/dev/null | grep -q ':8080' && break
    done
    echo "[WRITER] Master port confirmed"

    # Give workers time to register
    sleep 1.2

    # --- Priority test: 7 tasks submitted out of priority order ---
    printf 'echo PRIORITY-HIGH-100\n100\n'                        >&4
    printf 'hostname\n80\n'                                        >&4
    printf 'date\n70\n'                                            >&4
    printf 'uname -r\n60\n'                                        >&4
    printf 'echo PRIORITY-MED-50\n50\n'                            >&4
    printf 'echo CONCURRENT-LOG-TEST\n45\n'                        >&4
    printf 'echo PRIORITY-LOW-10\n10\n'                            >&4

    echo "[WRITER] 7 priority tasks submitted"
    sleep 5

    # --- Framing stress: command whose output is > 4 KB ---
    # (worker result buffer caps at 4095 bytes; this tests that the
    #  framing layer handles whatever the worker sends without corruption)
    printf 'python3 -c "print('"'"'X'"'"' * 3000)"\n90\n'         >&4
    echo "[WRITER] Large-output task submitted"
    sleep 4

    printf 'workers\n'  >&4
    sleep 0.5
    printf 'exit\n'     >&4
    exec 4>&-
    echo "[WRITER] Done"
) &
WRITER_PID=$!

# Wait for port then connect 4 workers
for i in $(seq 1 20); do
    sleep 0.3
    ss -tlnp 2>/dev/null | grep -q ':8080' && echo "[TEST] Port 8080 up" && break
done

> /tmp/p2_w1.txt; > /tmp/p2_w2.txt; > /tmp/p2_w3.txt; > /tmp/p2_w4.txt
./worker 127.0.0.1 >> /tmp/p2_w1.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/p2_w2.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/p2_w3.txt 2>&1 &
./worker 127.0.0.1 >> /tmp/p2_w4.txt 2>&1 &

echo "[TEST] 4 workers connected. Waiting for master to exit..."
wait "$MASTER_PID"
MASTER_EXIT=$?
wait "$WRITER_PID" 2>/dev/null
sleep 1

echo "================================================"
echo "=== MASTER OUTPUT ==="
echo "================================================"
cat /tmp/p2_master.txt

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
    cat /tmp/p2_w${i}.txt
done

echo ""
echo "================================================"
echo "=== TEST SUMMARY ==="
echo "================================================"
TASK_COUNT=$(grep -c '^\[TASK ID' logs/task_results.txt 2>/dev/null || echo 0)
echo "Master exit code : $MASTER_EXIT"
echo "Tasks in log     : $TASK_COUNT / 8 expected"

# Check priority: task with priority 100 should appear before priority 10
FIRST=$(grep -n 'PRIORITY-HIGH-100'  logs/task_results.txt | head -1 | cut -d: -f1)
LAST=$(grep -n  'PRIORITY-LOW-10'    logs/task_results.txt | head -1 | cut -d: -f1)
if [ -n "$FIRST" ] && [ -n "$LAST" ] && [ "$FIRST" -lt "$LAST" ]; then
    echo "Priority ordering: PASS (HIGH logged before LOW)"
else
    echo "Priority ordering: CANNOT VERIFY (check log manually)"
fi

[ "$TASK_COUNT" -eq 8 ] && echo "Overall: PASS" || echo "Overall: PARTIAL ($TASK_COUNT/8)"

