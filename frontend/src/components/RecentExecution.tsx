import React, { useState } from 'react';
import { 
  Terminal, 
  Clock, 
  Cpu, 
  Copy, 
  Check, 
  ExternalLink, 
  ShieldCheck,
  FileText
} from 'lucide-react';
import { ExecutionLog } from '../types';

interface RecentExecutionProps {
  logs: ExecutionLog[];
  selectedTaskId?: number | null;
}

export const RecentExecution: React.FC<RecentExecutionProps> = ({ logs, selectedTaskId }) => {
  const [activeLogId, setActiveLogId] = useState<string>(
    logs.length > 0 ? logs[0].id : ''
  );
  const [copied, setCopied] = useState(false);

  // If a task is selected from outside, match it
  React.useEffect(() => {
    if (selectedTaskId) {
      const match = logs.find((l) => l.task_id === selectedTaskId);
      if (match) setActiveLogId(match.id);
    }
  }, [selectedTaskId, logs]);

  const activeLog = logs.find((l) => l.id === activeLogId) || logs[0];

  const handleCopy = () => {
    if (!activeLog) return;
    navigator.clipboard.writeText(activeLog.output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section id="execution" className="py-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#111111]">
              Recent Execution
            </h2>
            <span className="bg-[#FFF08A] text-[#111111] border-2 border-[#111111] text-xs font-black px-2.5 py-0.5 rounded-lg shadow-[2px_2px_0px_#111111]">
              STDOUT LOGS
            </span>
          </div>
          <p className="text-sm text-[#555555] font-medium">
            Live execution stream and standard output collected from remote workers via Phase 2 TCP framing.
          </p>
        </div>

        <div className="text-xs font-mono font-bold text-[#555555] bg-white border-2 border-[#111111] px-3 py-1.5 rounded-xl shadow-[2px_2px_0px_#111111]">
          logs/task_results.txt · MUTEX PROTECTED
        </div>
      </div>

      {/* Main Grid: Left log list, Right deep terminal viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Recent Tasks List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-[#555555] block mb-1">
            Completed Task Stream ({logs.length})
          </span>

          {logs.map((log) => {
            const isSelected = log.id === activeLog?.id;

            return (
              <div
                key={log.id}
                onClick={() => setActiveLogId(log.id)}
                className={`p-4 rounded-2xl border-2 border-[#111111] transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#FFF08A] shadow-[4px_4px_0px_#111111] translate-x-1'
                    : 'bg-white shadow-[2px_2px_0px_#111111] hover:bg-[#FAF9F3] hover:translate-x-0.5'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-sm text-[#111111]">
                      Task #{log.task_id}
                    </span>
                    <span className="text-[10px] font-extrabold bg-white border border-black px-1.5 py-0.2 rounded shadow-[1px_1px_0px_#111111]">
                      P-{log.priority}
                    </span>
                  </div>

                  <span className="text-[11px] font-mono font-bold text-[#555555]">
                    Worker #{log.worker_id}
                  </span>
                </div>

                <code className="font-mono text-xs font-semibold text-[#111111] truncate block bg-black/5 p-1 rounded border border-black/10 mb-2">
                  {log.command}
                </code>

                <div className="flex items-center justify-between text-[11px] text-[#555555] font-semibold">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {log.duration_ms}ms duration
                  </span>
                  <span className="text-[#10B981] font-bold">
                    Exit 0 OK
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Column: Deep Terminal Viewer (7 cols) */}
        <div className="lg:col-span-7">
          <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-[#555555] block mb-1">
            Terminal Standard Output Inspector
          </span>

          <div className="bg-[#111111] border-[3px] border-[#111111] rounded-3xl shadow-[6px_6px_0px_#111111] overflow-hidden text-white">
            
            {/* Terminal Window Header Bar */}
            <div className="bg-[#1E1E1E] px-4 py-3 border-b-2 border-black flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-[#FF5F56] border border-black/40 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-black/40 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-[#27C93F] border border-black/40 inline-block" />
                </div>
                <span className="text-xs font-mono font-semibold text-gray-300 ml-2">
                  worker-session-{activeLog?.worker_id}.sh
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[10px] font-mono bg-white/10 px-2 py-0.5 rounded text-gray-300">
                  {activeLog?.framed_packet_bytes || 64} bytes framed
                </span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-white/10 hover:bg-white/20 rounded text-xs font-bold text-white transition-all cursor-pointer"
                  title="Copy terminal output"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Terminal Body */}
            <div className="p-5 font-mono text-xs leading-relaxed overflow-x-auto min-h-[300px] max-h-[460px]">
              {activeLog ? (
                <div>
                  {/* Metadata banner inside terminal */}
                  <div className="text-gray-400 mb-4 pb-3 border-b border-gray-800 text-[11px] space-y-1">
                    <p className="text-[#FFF08A]">
                      [MASTER] PROTO_RECV &gt;&gt; Task #{activeLog.task_id} from Worker {activeLog.worker_id}
                    </p>
                    <p>
                      Timestamp: <span className="text-gray-200">{activeLog.timestamp}</span> · Duration: <span className="text-gray-200">{activeLog.duration_ms} ms</span>
                    </p>
                    <p>
                      Command: <span className="text-[#10B981] font-bold">{activeLog.command}</span>
                    </p>
                    <p>
                      Framing header: <span className="text-gray-200">4-byte uint32 big-endian length prefix valid</span>
                    </p>
                  </div>

                  {/* Standard output content */}
                  <div className="text-emerald-400 font-semibold mb-2">
                    $ {activeLog.command}
                  </div>
                  <pre className="text-gray-100 whitespace-pre-wrap font-mono">
                    {activeLog.output}
                  </pre>
                  <div className="mt-4 text-gray-500 text-[11px] pt-3 border-t border-gray-800 flex items-center justify-between">
                    <span>[Worker exit code: 0]</span>
                    <span className="text-[#10B981]">✔ Socket channel closed cleanly</span>
                  </div>
                </div>
              ) : (
                <p className="text-gray-400 italic">No execution logs available yet.</p>
              )}
            </div>

          </div>
        </div>

      </div>
    </section>
  );
};
