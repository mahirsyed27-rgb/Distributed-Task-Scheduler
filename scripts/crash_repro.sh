#!/bin/bash
# Minimal crash reproduction: 1 worker, 1 task
set -u
cd /mnt/c/Users/syed_/OneDrive/Documents/Distributed_scheduler
ulimit -c unlimited

FIFO=/tmp/crash_fifo
rm -f "$FIFO"; mkfifo "$FIFO"

./scheduler < "$FIFO" > /tmp/crash_master.txt 2>&1 &
MASTER_PID=$!

# keep FIFO open from writer side
exec 3>"$FIFO"

# wait for port
sleep 0.5
ss -tlnp | grep ':8080' || echo "[DBG] port not up yet"

# connect one worker
./worker 127.0.0.1 > /tmp/crash_w1.txt 2>&1 &
sleep 0.8

# send one task
printf 'hostname\n50\n' >&3
sleep 2

# exit cleanly
printf 'exit\n' >&3
exec 3>&-

wait "$MASTER_PID"
EXITCODE=$?
echo "Master exit code: $EXITCODE"
echo "--- master stdout ---"
cat /tmp/crash_master.txt
echo "--- worker stdout ---"
cat /tmp/crash_w1.txt
echo "--- task log ---"
cat logs/task_results.txt

