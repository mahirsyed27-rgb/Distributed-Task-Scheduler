import React from 'react';
import { 
  Server, 
  Cpu, 
  ArrowDown, 
  Play, 
  Power, 
  CheckCircle, 
  Radio, 
  Plus, 
  ShieldCheck,
  Activity
} from 'lucide-react';
import { Worker, Task } from '../types';

interface WorkerNetworkProps {
  workers: Worker[];
  tasks: Task[];
  onToggleWorkerConnection: (workerId: number) => void;
  onAddWorker: () => void;
  onSelectWorker?: (worker: Worker) => void;
}

export const WorkerNetwork: React.FC<WorkerNetworkProps> = ({
  workers,
  tasks,
  onToggleWorkerConnection,
  onAddWorker,
  onSelectWorker,
}) => {
  const activeTask = tasks.find((t) => t.status === 'running');
  const connectedCount = workers.filter((w) => w.is_connected).length;
  const busyCount = workers.filter((w) => w.is_connected && w.is_busy).length;

  return (
    <section id="workers" className="py-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#111111]">
              Worker Network
            </h2>
            <span className="bg-[#FFF08A] text-[#111111] border-2 border-[#111111] text-xs font-black px-2.5 py-0.5 rounded-lg shadow-[2px_2px_0px_#111111]">
              {connectedCount} NODES
            </span>
          </div>
          <p className="text-sm text-[#555555] font-medium">
            The scheduler distributes work across independent execution nodes using TCP socket streams.
          </p>
        </div>

        <button
          onClick={onAddWorker}
          className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-[#111111] rounded-xl shadow-[3px_3px_0px_#111111] font-heading font-bold text-xs text-[#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_#111111] transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5 stroke-[3]" />
          <span>+ Spawn Worker Node</span>
        </button>
      </div>

      {/* Visual Infographic Container */}
      <div className="bg-[#FAF9F3] border-[3px] border-[#111111] rounded-3xl p-6 sm:p-8 lg:p-10 shadow-[6px_6px_0px_#111111] relative">
        
        {/* Tier 1: Master Scheduler (Yellow-highlighted node) */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-xl bg-[#FFF08A] border-2 border-[#111111] rounded-2xl p-5 shadow-[5px_5px_0px_#111111] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className="w-12 h-12 rounded-xl bg-white border-2 border-[#111111] shadow-[2px_2px_0px_#111111] flex items-center justify-center shrink-0">
                <Server className="w-6 h-6 text-[#111111] stroke-[2.2]" />
              </div>
              <div>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <h3 className="font-heading font-extrabold text-lg text-[#111111]">
                    MASTER SCHEDULER
                  </h3>
                  <span className="bg-[#111111] text-[#FFF08A] text-[10px] font-black px-1.5 py-0.5 rounded uppercase">
                    PORT 8080
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#555555] mt-0.5">
                  Listening on INADDR_ANY · Connection listener & CLI thread active
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-white border-2 border-[#111111] px-3 py-1.5 rounded-xl shadow-[2px_2px_0px_#111111] text-xs font-bold text-[#111111]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-pulse" />
              <span>Backlog: 16 slots</span>
            </div>
          </div>

          {/* Vertical Connecting Flow Line */}
          <div className="flex flex-col items-center my-3">
            <div className="w-0.5 h-6 bg-[#111111]" />
            <div className="w-6 h-6 rounded-full bg-white border-2 border-[#111111] flex items-center justify-center shadow-[1px_1px_0px_#111111]">
              <ArrowDown className="w-3.5 h-3.5 text-[#111111] stroke-[3]" />
            </div>
            <div className="w-0.5 h-6 bg-[#111111]" />
          </div>

          {/* Tier 2: Priority Queue Block (Skip List with express lanes) */}
          <div className="w-full max-w-lg bg-white border-2 border-[#111111] rounded-2xl p-4 shadow-[4px_4px_0px_#111111] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFB52E] border-2 border-[#111111] flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5 text-[#111111] stroke-[2.4]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-heading font-extrabold text-sm text-[#111111]">
                    SKIP LIST PRIORITY QUEUE
                  </h4>
                  <span className="text-[10px] font-black bg-[#FAF9F3] border border-black px-1.5 py-0.2 rounded">
                    O(log n)
                  </span>
                </div>
                <p className="text-xs text-[#555555] font-semibold mt-0.5">
                  Mutex protected · Level 0..6 dynamic index pruning · Head dequeue
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <span className="text-xs font-black bg-[#FFF08A] border-2 border-[#111111] px-2.5 py-1 rounded-lg shadow-[2px_2px_0px_#111111] inline-block">
                {tasks.filter(t => t.status === 'pending').length} Queued
              </span>
            </div>
          </div>

          {/* Diverging Network Lines to Workers */}
          <div className="w-full max-w-4xl my-4 hidden md:flex flex-col items-center">
            <div className="w-0.5 h-5 bg-[#111111]" />
            <div className="w-full border-t-2 border-[#111111] relative">
              <div className="absolute left-[12.5%] -top-2 w-4 h-4 rounded-full bg-white border-2 border-[#111111]" />
              <div className="absolute left-[37.5%] -top-2 w-4 h-4 rounded-full bg-white border-2 border-[#111111]" />
              <div className="absolute left-[62.5%] -top-2 w-4 h-4 rounded-full bg-white border-2 border-[#111111]" />
              <div className="absolute left-[87.5%] -top-2 w-4 h-4 rounded-full bg-white border-2 border-[#111111]" />
            </div>
            <div className="w-full flex justify-between px-10">
              <div className="w-0.5 h-5 bg-[#111111]" />
              <div className="w-0.5 h-5 bg-[#111111]" />
              <div className="w-0.5 h-5 bg-[#111111]" />
              <div className="w-0.5 h-5 bg-[#111111]" />
            </div>
          </div>
        </div>

        {/* Tier 3: Workers Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          {workers.map((worker) => {
            const isBusy = worker.is_connected && worker.is_busy;
            const isDisconnected = !worker.is_connected;

            return (
              <div
                key={worker.worker_id}
                onClick={() => onSelectWorker?.(worker)}
                className={`bg-white border-2 border-[#111111] rounded-2xl p-4 shadow-[4px_4px_0px_#111111] transition-all relative overflow-hidden flex flex-col justify-between ${
                  isBusy
                    ? 'ring-2 ring-[#FFB52E]'
                    : isDisconnected
                    ? 'opacity-60 bg-gray-50'
                    : 'hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111]'
                }`}
              >
                {/* Active Execution Indicator Bar */}
                {isBusy && (
                  <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#FFB52E] animate-pulse" />
                )}

                <div>
                  {/* Worker Card Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg border-2 border-[#111111] flex items-center justify-center font-heading font-black text-xs ${
                        isBusy ? 'bg-[#FFB52E]' : isDisconnected ? 'bg-gray-200' : 'bg-[#FFF08A]'
                      }`}>
                        #{worker.worker_id.toString().slice(-2)}
                      </div>
                      <div>
                        <span className="font-heading font-extrabold text-sm text-[#111111] block">
                          Worker {worker.worker_id}
                        </span>
                        <span className="text-[10px] text-[#555555] font-mono">
                          FD: {worker.socket_fd} · TCP
                        </span>
                      </div>
                    </div>

                    {/* Status Pill Badge */}
                    <div className="flex items-center gap-1">
                      {isDisconnected ? (
                        <span className="bg-gray-200 text-gray-700 text-[10px] font-black px-2 py-0.5 rounded border border-black">
                          OFFLINE
                        </span>
                      ) : isBusy ? (
                        <span className="bg-[#FFB52E] text-black text-[10px] font-black px-2 py-0.5 rounded border border-black flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping" />
                          BUSY
                        </span>
                      ) : (
                        <span className="bg-[#FFF08A] text-black text-[10px] font-black px-2 py-0.5 rounded border border-black">
                          IDLE
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Current Activity Box */}
                  <div className="bg-[#FAF9F3] border border-black/20 rounded-xl p-2.5 mb-3 text-xs">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#555555] block mb-1">
                      {isBusy ? 'Executing Command:' : 'Current Status:'}
                    </span>
                    {isBusy && worker.active_task ? (
                      <code className="font-mono text-[11px] font-semibold text-[#111111] block truncate bg-white p-1 rounded border border-black/10">
                        {worker.active_task.command}
                      </code>
                    ) : (
                      <p className="text-xs text-[#555555] italic">
                        {isDisconnected ? 'Connection closed' : 'Waiting for next priority task...'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Footer: Metrics & Toggle */}
                <div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-black/10 mb-3 font-semibold text-[#555555]">
                    <span>Completed: <strong>{worker.tasks_completed}</strong></span>
                    <span>Load: {isBusy ? `${worker.cpu_usage}%` : '5%'}</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWorkerConnection(worker.worker_id);
                    }}
                    className={`w-full py-1.5 rounded-lg border-2 border-[#111111] text-xs font-bold shadow-[2px_2px_0px_#111111] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all flex items-center justify-center gap-1.5 ${
                      isDisconnected
                        ? 'bg-[#10B981] text-white'
                        : 'bg-white text-[#111111] hover:bg-red-50'
                    }`}
                  >
                    <Power className="w-3 h-3 stroke-[2.5]" />
                    <span>{isDisconnected ? 'Reconnect' : 'Disconnect'}</span>
                  </button>
                </div>

              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};
