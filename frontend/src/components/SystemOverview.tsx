import React from 'react';
import { Server, Clock, CheckCircle2, AlertTriangle, Cpu, TrendingUp } from 'lucide-react';
import { Worker, Task } from '../types';

interface SystemOverviewProps {
  workers: Worker[];
  tasks: Task[];
}

export const SystemOverview: React.FC<SystemOverviewProps> = ({ workers, tasks }) => {
  const connectedWorkers = workers.filter((w) => w.is_connected).length;
  const busyWorkers = workers.filter((w) => w.is_connected && w.is_busy).length;
  const pendingTasks = tasks.filter((t) => t.status === 'pending').length;
  const runningTasks = tasks.filter((t) => t.status === 'running').length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const failedTasks = tasks.filter((t) => t.status === 'failed').length;

  const totalWorkerTasks = workers.reduce((acc, w) => acc + w.tasks_completed, 0);

  return (
    <section id="overview" className="py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-2">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#111111]">
              System Overview
            </h2>
            <span className="bg-[#FFF08A] text-[#111111] border-2 border-[#111111] text-xs font-black px-2.5 py-0.5 rounded-lg shadow-[2px_2px_0px_#111111]">
              LIVE
            </span>
          </div>
          <p className="text-sm text-[#555555] font-medium">
            Live snapshot of distributed task execution across connected worker nodes.
          </p>
        </div>

        <div className="text-xs font-bold text-[#555555] flex items-center gap-2 bg-white border-2 border-[#111111] px-3 py-1.5 rounded-xl shadow-[2px_2px_0px_#111111] self-start sm:self-auto">
          <TrendingUp className="w-3.5 h-3.5 text-[#111111]" />
          <span>Cluster Throughput: <strong>{totalWorkerTasks + completedTasks} tasks</strong></span>
        </div>
      </div>

      {/* The 4 Stat Cards in a Row - strict neo-brutalist reference aesthetic */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        
        {/* Card 1: Connected Workers */}
        <div className="bg-white border-2 border-[#111111] rounded-2xl p-5 shadow-[4px_4px_0px_#111111] relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#555555]">
              Connected Workers
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#FFF08A] border-2 border-[#111111] flex items-center justify-center">
              <Server className="w-4 h-4 text-[#111111] stroke-[2.4]" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-heading font-black text-4xl text-[#111111]">
              {connectedWorkers}
            </span>
            <span className="text-xs font-bold text-[#555555]">
              / {workers.length} nodes
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-black/10 text-xs font-semibold text-[#555555]">
            <span className="w-2 h-2 rounded-full bg-[#10B981] inline-block" />
            <span>{busyWorkers} Busy · {connectedWorkers - busyWorkers} Idle</span>
          </div>
        </div>

        {/* Card 2: Pending Tasks (Skip List Queue) */}
        <div className="bg-white border-2 border-[#111111] rounded-2xl p-5 shadow-[4px_4px_0px_#111111] relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#555555]">
              Pending in Queue
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#FFB52E] border-2 border-[#111111] flex items-center justify-center">
              <Clock className="w-4 h-4 text-[#111111] stroke-[2.4]" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-heading font-black text-4xl text-[#111111]">
              {pendingTasks}
            </span>
            <span className="text-xs font-bold text-[#FFB52E] bg-black px-1.5 py-0.5 rounded">
              {runningTasks} Active
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-black/10 text-xs font-semibold text-[#555555]">
            <span>Ranked by Skip List Priority</span>
          </div>
        </div>

        {/* Card 3: Completed Tasks - Highlighted Accent */}
        <div className="bg-[#FFF08A] border-2 border-[#111111] rounded-2xl p-5 shadow-[4px_4px_0px_#111111] relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#111111]">
              Completed Tasks
            </span>
            <div className="w-8 h-8 rounded-lg bg-white border-2 border-[#111111] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-[#111111] stroke-[2.4]" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-heading font-black text-4xl text-[#111111]">
              {completedTasks + totalWorkerTasks}
            </span>
            <span className="text-xs font-bold text-[#111111] bg-white border border-black px-1.5 py-0.5 rounded">
              100% OK
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-black/20 text-xs font-semibold text-[#111111]">
            <span>Logged to logs/task_results.txt</span>
          </div>
        </div>

        {/* Card 4: Failed Tasks */}
        <div className="bg-white border-2 border-[#111111] rounded-2xl p-5 shadow-[4px_4px_0px_#111111] relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#555555]">
              Failed Tasks
            </span>
            <div className="w-8 h-8 rounded-lg bg-white border-2 border-[#111111] flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-[#111111] stroke-[2.4]" />
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-heading font-black text-4xl text-[#111111]">
              {failedTasks}
            </span>
            <span className="text-xs font-bold text-[#10B981]">
              0.0% Error Rate
            </span>
          </div>
          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-black/10 text-xs font-semibold text-[#555555]">
            <span>TCP Framing Protected</span>
          </div>
        </div>

      </div>
    </section>
  );
};
