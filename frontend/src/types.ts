export type TaskStatus = 'staged' | 'pending' | 'running' | 'completed' | 'failed';

export interface Task {
  task_id: number;
  command: string;
  priority: number;
  status: TaskStatus;
  worker_id: number | null;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  duration_ms?: number;
  output?: string;
  exit_code?: number;
  description?: string;
}

export interface Worker {
  worker_id: number;
  socket_fd: number;
  is_connected: boolean;
  is_busy: boolean;
  active_task: Task | null;
  tasks_completed: number;
  ip: string;
  port: number;
  cpu_usage: number;
  memory_mb: number;
  uptime_sec: number;
}

export interface SystemStats {
  connected_workers: number;
  pending_tasks: number;
  completed_tasks: number;
  failed_tasks: number;
  total_throughput: number;
  avg_execution_ms: number;
}

export interface ExecutionLog {
  id: string;
  task_id: number;
  worker_id: number;
  command: string;
  priority: number;
  output: string;
  exit_code: number;
  duration_ms: number;
  timestamp: string;
  framed_packet_bytes?: number;
}
