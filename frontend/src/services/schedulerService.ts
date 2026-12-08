import type { Task, Worker, ExecutionLog } from '../types';

export const INITIAL_WORKERS: Worker[] = [
  {
    worker_id: 1001,
    socket_fd: 4,
    is_connected: true,
    is_busy: false,
    active_task: null,
    tasks_completed: 18,
    ip: '127.0.0.1',
    port: 52140,
    cpu_usage: 14,
    memory_mb: 342,
    uptime_sec: 1420,
  },
  {
    worker_id: 1002,
    socket_fd: 5,
    is_connected: true,
    is_busy: true,
    active_task: {
      task_id: 108,
      command: 'python3 -c "print(\'COMPUTE_HASH:\' + hex(2**64 - 1))"',
      priority: 95,
      status: 'running',
      worker_id: 1002,
      created_at: '2026-11-24 20:25:10',
      started_at: '2026-11-24 20:25:12',
      description: 'Distributed 64-bit integer modulus & hashing',
    },
    tasks_completed: 24,
    ip: '127.0.0.1',
    port: 52142,
    cpu_usage: 78,
    memory_mb: 512,
    uptime_sec: 1418,
  },
  {
    worker_id: 1003,
    socket_fd: 6,
    is_connected: true,
    is_busy: false,
    active_task: null,
    tasks_completed: 15,
    ip: '127.0.0.1',
    port: 52146,
    cpu_usage: 9,
    memory_mb: 288,
    uptime_sec: 1390,
  },
  {
    worker_id: 1004,
    socket_fd: 7,
    is_connected: true,
    is_busy: false,
    active_task: null,
    tasks_completed: 21,
    ip: '127.0.0.1',
    port: 52150,
    cpu_usage: 12,
    memory_mb: 310,
    uptime_sec: 1385,
  },
];

export const INITIAL_TASKS: Task[] = [
  {
    task_id: 112,
    command: 'uname -r && cat /proc/sys/kernel/hostname',
    priority: 100,
    status: 'pending',
    worker_id: null,
    created_at: '2026-11-24 20:28:01',
    description: 'Kernel version validation & cluster host verification',
  },
  {
    task_id: 111,
    command: 'python3 -c "import math; print([math.factorial(i) for i in range(12)])"',
    priority: 85,
    status: 'pending',
    worker_id: null,
    created_at: '2026-11-24 20:27:44',
    description: 'Factorial array calculation for statistical model',
  },
  {
    task_id: 110,
    command: 'openssl rand -hex 32',
    priority: 70,
    status: 'pending',
    worker_id: null,
    created_at: '2026-11-24 20:27:10',
    description: 'Cryptographic session nonce generation',
  },
  {
    task_id: 109,
    command: 'df -h / | awk \'NR==2{print $5, $4 " available"}\'',
    priority: 40,
    status: 'pending',
    worker_id: null,
    created_at: '2026-11-24 20:26:30',
    description: 'Worker filesystem disk capacity healthcheck',
  },
  {
    task_id: 108,
    command: 'python3 -c "print(\'COMPUTE_HASH:\' + hex(2**64 - 1))"',
    priority: 95,
    status: 'running',
    worker_id: 1002,
    created_at: '2026-11-24 20:25:10',
    started_at: '2026-11-24 20:25:12',
    description: 'Distributed 64-bit integer modulus & hashing',
  },
  {
    task_id: 107,
    command: 'echo "PRIORITY-HIGH-VERIFY-100" && date -u',
    priority: 90,
    status: 'completed',
    worker_id: 1001,
    created_at: '2026-11-24 20:23:40',
    started_at: '2026-11-24 20:23:41',
    completed_at: '2026-11-24 20:23:42',
    duration_ms: 1240,
    exit_code: 0,
    output: "PRIORITY-HIGH-VERIFY-100\nMon Nov 24 20:23:41 UTC 2026\n[Process completed with exit code 0]",
    description: 'High priority cluster sync timestamp probe',
  },
  {
    task_id: 106,
    command: 'python3 -c "print(\'TCP_FRAME_TEST:\' + \'#\'*80)"',
    priority: 65,
    status: 'completed',
    worker_id: 1004,
    created_at: '2026-11-24 20:22:15',
    started_at: '2026-11-24 20:22:16',
    completed_at: '2026-11-24 20:22:18',
    duration_ms: 1820,
    exit_code: 0,
    output: "TCP_FRAME_TEST:################################################################################\n[Length-prefixed frame: 95 bytes received successfully]",
    description: 'Framing protocol boundary verification',
  },
  {
    task_id: 105,
    command: 'uptime -p',
    priority: 30,
    status: 'completed',
    worker_id: 1003,
    created_at: '2026-11-24 20:20:00',
    started_at: '2026-11-24 20:20:01',
    completed_at: '2026-11-24 20:20:02',
    duration_ms: 890,
    exit_code: 0,
    output: "up 2 hours, 45 minutes\n",
    description: 'Node uptime metrics poll',
  },
];

export const INITIAL_LOGS: ExecutionLog[] = [
  {
    id: 'log-107',
    task_id: 107,
    worker_id: 1001,
    command: 'echo "PRIORITY-HIGH-VERIFY-100" && date -u',
    priority: 90,
    output: "PRIORITY-HIGH-VERIFY-100\nMon Nov 24 20:23:41 UTC 2026\n",
    exit_code: 0,
    duration_ms: 1240,
    timestamp: '2026-11-24 20:23:42',
    framed_packet_bytes: 58,
  },
  {
    id: 'log-106',
    task_id: 106,
    worker_id: 1004,
    command: 'python3 -c "print(\'TCP_FRAME_TEST:\' + \'#\'*80)"',
    priority: 65,
    output: "TCP_FRAME_TEST:################################################################################\n",
    exit_code: 0,
    duration_ms: 1820,
    timestamp: '2026-11-24 20:22:18',
    framed_packet_bytes: 96,
  },
  {
    id: 'log-105',
    task_id: 105,
    worker_id: 1003,
    command: 'uptime -p',
    priority: 30,
    output: "up 2 hours, 45 minutes\n",
    exit_code: 0,
    duration_ms: 890,
    timestamp: '2026-11-24 20:20:02',
    framed_packet_bytes: 27,
  },
  {
    id: 'log-104',
    task_id: 104,
    worker_id: 1002,
    command: 'hostname && whoami',
    priority: 50,
    output: "worker-syslab-02\nposix-runner\n",
    exit_code: 0,
    duration_ms: 910,
    timestamp: '2026-11-24 20:18:14',
    framed_packet_bytes: 32,
  },
];

export function generateOutputForCommand(command: string): { output: string; exit_code: number } {
  const cmd = command.toLowerCase();
  if (cmd.includes('uname')) {
    return {
      output: "Linux 6.6.21-syslab-posix #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux\nArchitecture: x86_64\nByte Order: Little Endian\n",
      exit_code: 0,
    };
  }
  if (cmd.includes('factor')) {
    return {
      output: "[1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880, 3628800, 39916800]\n[Computation completed in 0.003s]\n",
      exit_code: 0,
    };
  }
  if (cmd.includes('hash') || cmd.includes('compute_hash')) {
    return {
      output: "COMPUTE_HASH: 0xffffffffffffffff\nCRC32: 0x9be2a107\nSHA256: 7b89f8128d8c399b2e043\n",
      exit_code: 0,
    };
  }
  if (cmd.includes('rand') || cmd.includes('openssl')) {
    const hex = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    return {
      output: `${hex}\n[Entropy source: /dev/urandom]\n`,
      exit_code: 0,
    };
  }
  if (cmd.includes('df')) {
    return {
      output: "Filesystem      Size  Used Avail Use% Mounted on\n/dev/root        58G   14G   42G  25% /\n",
      exit_code: 0,
    };
  }
  if (cmd.includes('hostname')) {
    return {
      output: `worker-node-${Math.floor(1000 + Math.random() * 10)}.dist-sys.local\n`,
      exit_code: 0,
    };
  }
  if (cmd.includes('stress') || cmd.includes('bench')) {
    return {
      output: "stress-ng: info:  [1294] dispatching 2 bogo ops cpu workers\nstress-ng: pass:  [1294] completed 14,892 bogo ops in 2.01s (7,408 bogo ops/sec)\n",
      exit_code: 0,
    };
  }
  return {
    output: `[Command executed: '${command}']\nProcess returned: 0 OK\nExecution timestamp: ${new Date().toISOString()}\nStandard output captured via POSIX popen() pipe.\n`,
    exit_code: 0,
  };
}
