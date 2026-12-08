import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  ArrowUpDown, 
  Terminal, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  Eye,
  SlidersHorizontal,
  Play
} from 'lucide-react';
import { Task } from '../types';

interface TaskQueueProps {
  tasks: Task[];
  onOpenNewTaskModal: () => void;
  onSelectTask: (task: Task) => void;
  onExecuteTask?: (taskId: number) => void;
  onExecuteAll?: () => void;
}

export const TaskQueue: React.FC<TaskQueueProps> = ({
  tasks,
  onOpenNewTaskModal,
  onSelectTask,
  onExecuteTask,
  onExecuteAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'staged' | 'pending' | 'running' | 'completed'>('all');
  const stagedCount = tasks.filter((t) => t.status === 'staged').length;

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = 
      t.command.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.task_id.toString().includes(searchQuery) ||
      (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <section id="queue" className="py-8">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-6 gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#111111]">
              Priority Queue
            </h2>
            <span className="bg-[#FFF08A] text-[#111111] border-2 border-[#111111] text-xs font-black px-2.5 py-0.5 rounded-lg shadow-[2px_2px_0px_#111111]">
              {tasks.length} TASKS
            </span>
          </div>
          <p className="text-sm text-[#555555] font-medium">
            Tasks are organized and dispatched by priority through the scheduler's Skip List.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {stagedCount > 0 && onExecuteAll && (
            <button
              onClick={onExecuteAll}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#10B981] border-2 border-[#111111] rounded-xl shadow-[3px_3px_0px_#111111] font-heading font-extrabold text-sm text-white hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_#111111] transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Execute All ({stagedCount})</span>
            </button>
          )}
          {/* Add New Task Button */}
          <button
            onClick={onOpenNewTaskModal}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#FFF08A] border-2 border-[#111111] rounded-xl shadow-[3px_3px_0px_#111111] font-heading font-extrabold text-sm text-[#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_#111111] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>+ Add New Task</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border-2 border-[#111111] rounded-2xl p-4 shadow-[4px_4px_0px_#111111] mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#555555]" />
          <input
            type="text"
            placeholder="Search tasks, commands, IDs..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-[#FAF9F3] border-2 border-[#111111] rounded-xl text-sm font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#FFF08A] shadow-[2px_2px_0px_#111111]"
          />
        </div>

        {/* Status Pill Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {(['all', 'staged', 'pending', 'running', 'completed'] as const).map((status) => {
            const count = status === 'all' ? tasks.length : tasks.filter(t => t.status === status).length;
            const isActive = statusFilter === status;
            return (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#111111] capitalize transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#111111] text-white shadow-[2px_2px_0px_#111111]'
                    : 'bg-white text-[#111111] hover:bg-[#FAF9F3] shadow-[1px_1px_0px_#111111]'
                }`}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Editorial Table Container */}
      <div className="bg-white border-[3px] border-[#111111] rounded-3xl shadow-[6px_6px_0px_#111111] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF9F3] border-b-2 border-[#111111]">
                <th className="py-4 px-5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#111111]">
                  Task ID
                </th>
                <th className="py-4 px-5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#111111]">
                  Command & Payload
                </th>
                <th className="py-4 px-5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#111111]">
                  Priority
                </th>
                <th className="py-4 px-5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#111111]">
                  Status
                </th>
                <th className="py-4 px-5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#111111]">
                  Assigned Worker
                </th>
                <th className="py-4 px-5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#111111]">
                  Created
                </th>
                <th className="py-4 px-5 font-heading font-extrabold text-xs uppercase tracking-wider text-[#111111] text-right">
                  Inspect
                </th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-black/10">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm font-semibold text-[#555555]">
                    No tasks found matching current criteria.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const isHighPriority = task.priority >= 80;
                  const isRunning = task.status === 'running';

                  return (
                    <tr 
                      key={task.task_id}
                      onClick={() => onSelectTask(task)}
                      className={`hover:bg-[#FFF08A]/15 cursor-pointer transition-colors ${
                        isRunning ? 'bg-[#FFB52E]/10' : ''
                      }`}
                    >
                      {/* ID */}
                      <td className="py-4 px-5 font-mono font-bold text-sm text-[#111111]">
                        #{task.task_id}
                      </td>

                      {/* Command */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2">
                          <code className="font-mono text-xs font-bold text-[#111111] bg-[#FAF9F3] border border-black/20 px-2 py-1 rounded max-w-xs sm:max-w-md truncate block">
                            {task.command}
                          </code>
                        </div>
                        {task.description && (
                          <span className="text-[11px] text-[#555555] font-medium block mt-1">
                            {task.description}
                          </span>
                        )}
                      </td>

                      {/* Priority Badge */}
                      <td className="py-4 px-5">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-extrabold border-2 border-[#111111] shadow-[2px_2px_0px_#111111] ${
                          isHighPriority 
                            ? 'bg-[#FFF08A] text-[#111111]' 
                            : task.priority >= 50
                            ? 'bg-white text-[#111111]'
                            : 'bg-gray-100 text-[#555555]'
                        }`}>
                          P-{task.priority}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-5">
                        {task.status === 'staged' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#E0E7FF] text-[#1E3A8A] border-2 border-[#111111] rounded-lg text-xs font-bold shadow-[2px_2px_0px_#111111]">
                            <Clock className="w-3 h-3" />
                            Staged
                          </span>
                        )}
                        {task.status === 'running' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#FFB52E] text-[#111111] border-2 border-[#111111] rounded-lg text-xs font-bold shadow-[2px_2px_0px_#111111]">
                            <span className="w-2 h-2 rounded-full bg-[#111111] animate-ping" />
                            Running
                          </span>
                        )}
                        {task.status === 'pending' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-[#111111] border-2 border-[#111111] rounded-lg text-xs font-bold shadow-[2px_2px_0px_#111111]">
                            <Clock className="w-3 h-3 text-[#555555]" />
                            Queued
                          </span>
                        )}
                        {task.status === 'completed' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#10B981]/20 text-[#065F46] border-2 border-[#111111] rounded-lg text-xs font-bold shadow-[2px_2px_0px_#111111]">
                            <CheckCircle className="w-3 h-3" />
                            Completed
                          </span>
                        )}
                        {task.status === 'failed' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-100 text-red-800 border-2 border-[#111111] rounded-lg text-xs font-bold shadow-[2px_2px_0px_#111111]">
                            <AlertCircle className="w-3 h-3" />
                            Failed
                          </span>
                        )}
                      </td>

                      {/* Assigned Worker */}
                      <td className="py-4 px-5 text-sm font-semibold text-[#111111]">
                        {task.worker_id ? (
                          <span className="inline-flex items-center gap-1 bg-[#FAF9F3] border border-black/30 px-2 py-0.5 rounded text-xs font-mono font-bold">
                            Worker #{task.worker_id}
                          </span>
                        ) : (
                          <span className="text-xs text-[#555555] italic">
                            Unassigned
                          </span>
                        )}
                      </td>

                      {/* Time */}
                      <td className="py-4 px-5 text-xs text-[#555555] font-medium whitespace-nowrap">
                        {task.created_at.split(' ')[1] || task.created_at}
                      </td>

                      {/* Inspect / Execute Actions */}
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {task.status === 'staged' && onExecuteTask && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onExecuteTask(task.task_id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#10B981] text-white border-2 border-[#111111] rounded-lg shadow-[2px_2px_0px_#111111] hover:translate-x-[1px] hover:translate-y-[1px] text-xs font-extrabold transition-all cursor-pointer"
                              title="Dispatch staged task to Skip List"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Execute</span>
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectTask(task);
                            }}
                            className="p-1.5 bg-white border-2 border-[#111111] rounded-lg shadow-[2px_2px_0px_#111111] hover:bg-[#FFF08A] hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#111111]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};
