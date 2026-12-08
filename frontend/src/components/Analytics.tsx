import React from 'react';
import { BarChart3, PieChart, Activity, TrendingUp, Layers, CheckCircle } from 'lucide-react';
import { Worker, Task } from '../types';

interface AnalyticsProps {
  workers: Worker[];
  tasks: Task[];
}

export const Analytics: React.FC<AnalyticsProps> = ({ workers, tasks }) => {
  // Priority buckets
  const priorityBuckets = [
    { label: '90 – 100 (Critical)', count: tasks.filter(t => t.priority >= 90).length, color: '#FFB52E' },
    { label: '70 – 89 (High)', count: tasks.filter(t => t.priority >= 70 && t.priority < 90).length, color: '#FFF08A' },
    { label: '40 – 69 (Medium)', count: tasks.filter(t => t.priority >= 40 && t.priority < 70).length, color: '#FFFFFF' },
    { label: '1 – 39 (Low)', count: tasks.filter(t => t.priority < 40).length, color: '#E5E7EB' },
  ];

  const maxBucketCount = Math.max(...priorityBuckets.map(b => b.count), 1);

  // Worker task distribution
  const maxWorkerTasks = Math.max(...workers.map(w => w.tasks_completed), 1);

  return (
    <section id="analytics" className="py-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#111111]">
              System Analytics
            </h2>
            <span className="bg-[#FFF08A] text-[#111111] border-2 border-[#111111] text-xs font-black px-2.5 py-0.5 rounded-lg shadow-[2px_2px_0px_#111111]">
              METRICS
            </span>
          </div>
          <p className="text-sm text-[#555555] font-medium">
            Task execution distribution, worker utilization, and queue performance.
          </p>
        </div>

        <div className="text-xs font-bold text-[#111111] bg-white border-2 border-[#111111] px-3.5 py-1.5 rounded-xl shadow-[2px_2px_0px_#111111] flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#FFB52E]" />
          <span>Real-time POSIX thread monitoring</span>
        </div>
      </div>

      {/* Analytics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Chart 1: Task Priority Distribution */}
        <div className="bg-white border-[3px] border-[#111111] rounded-3xl p-6 sm:p-7 shadow-[6px_6px_0px_#111111]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-heading font-extrabold text-lg text-[#111111]">
                Priority Distribution
              </h3>
              <p className="text-xs text-[#555555] font-semibold mt-0.5">
                Breakdown of tasks queued in the Skip List
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-[#FFF08A] border-2 border-[#111111] flex items-center justify-center">
              <Layers className="w-4 h-4 text-[#111111]" />
            </div>
          </div>

          <div className="space-y-4 pt-2">
            {priorityBuckets.map((bucket, idx) => {
              const percentage = Math.round((bucket.count / maxBucketCount) * 100);
              return (
                <div key={idx}>
                  <div className="flex justify-between text-xs font-bold text-[#111111] mb-1.5">
                    <span>{bucket.label}</span>
                    <span className="font-mono">{bucket.count} tasks</span>
                  </div>
                  <div className="w-full h-5 bg-[#FAF9F3] border-2 border-[#111111] rounded-lg overflow-hidden shadow-[2px_2px_0px_#111111] p-0.5">
                    <div 
                      className="h-full rounded-sm border border-black/20 transition-all duration-500"
                      style={{ 
                        width: `${Math.max(percentage, 6)}%`,
                        backgroundColor: bucket.color 
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t-2 border-black/10 flex items-center justify-between text-xs font-semibold text-[#555555]">
            <span>Algorithm: Multi-level Skip List (Max 6 levels)</span>
            <span className="font-bold text-[#111111]">O(log n) dequeue</span>
          </div>
        </div>

        {/* Chart 2: Worker Utilization & Load Balance */}
        <div className="bg-white border-[3px] border-[#111111] rounded-3xl p-6 sm:p-7 shadow-[6px_6px_0px_#111111]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-heading font-extrabold text-lg text-[#111111]">
                Worker Load Distribution
              </h3>
              <p className="text-xs text-[#555555] font-semibold mt-0.5">
                Completed task count per individual worker socket
              </p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-[#FFB52E] border-2 border-[#111111] flex items-center justify-center">
              <BarChart3 className="w-4 h-4 text-[#111111]" />
            </div>
          </div>

          <div className="space-y-4 pt-2">
            {workers.map((worker) => {
              const percentage = Math.round((worker.tasks_completed / maxWorkerTasks) * 100);
              const isBusy = worker.is_connected && worker.is_busy;

              return (
                <div key={worker.worker_id}>
                  <div className="flex justify-between text-xs font-bold text-[#111111] mb-1.5">
                    <span className="flex items-center gap-1.5">
                      Worker #{worker.worker_id}
                      {isBusy && (
                        <span className="bg-[#FFB52E] text-black text-[9px] px-1.5 py-0.2 rounded font-black border border-black">
                          BUSY
                        </span>
                      )}
                    </span>
                    <span className="font-mono">{worker.tasks_completed} finished</span>
                  </div>
                  <div className="w-full h-5 bg-[#FAF9F3] border-2 border-[#111111] rounded-lg overflow-hidden shadow-[2px_2px_0px_#111111] p-0.5">
                    <div 
                      className={`h-full rounded-sm border border-black/20 transition-all duration-500 ${
                        isBusy ? 'bg-[#FFB52E]' : 'bg-[#FFF08A]'
                      }`}
                      style={{ width: `${Math.max(percentage, 8)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t-2 border-black/10 flex items-center justify-between text-xs font-semibold text-[#555555]">
            <span>Connection Protocol: TCP Stream Framing</span>
            <span className="font-bold text-[#10B981]">Balanced Load</span>
          </div>
        </div>

      </div>
    </section>
  );
};
