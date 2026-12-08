import React from 'react';
import { 
  User, 
  Server, 
  Layers, 
  Cpu, 
  Radio, 
  Terminal, 
  FileText,
  ArrowRight,
  ArrowDown,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';

export const Architecture: React.FC = () => {
  const steps = [
    {
      num: '01',
      icon: User,
      title: 'User Dispatches Task',
      desc: 'Command & priority entered via CLI thread or web interface.',
      tag: 'CLI Thread',
      color: 'bg-white',
    },
    {
      num: '02',
      icon: Server,
      title: 'Master Scheduler',
      desc: 'Central POSIX coordinator manages threads, workers & locks.',
      tag: 'POSIX pthreads',
      color: 'bg-[#FFF08A]',
    },
    {
      num: '03',
      icon: Layers,
      title: 'Skip List Priority Queue',
      desc: 'Probabilistic index keeps tasks ordered descending by priority.',
      tag: 'O(log n) Heap/List',
      color: 'bg-white',
    },
    {
      num: '04',
      icon: Cpu,
      title: 'Worker Selection',
      desc: 'Next idle worker claimed; worker status switched to BUSY.',
      tag: 'Mutex Locked',
      color: 'bg-[#FFB52E]',
    },
    {
      num: '05',
      icon: Radio,
      title: 'TCP Framed Communication',
      desc: '4-byte length prefix ensures message boundary reassembly.',
      tag: 'Phase 2 Protocol',
      color: 'bg-white',
    },
    {
      num: '06',
      icon: Terminal,
      title: 'Worker popen() Execution',
      desc: 'Child process created to run command and capture stdout pipe.',
      tag: 'POSIX popen',
      color: 'bg-[#FFF08A]',
    },
    {
      num: '07',
      icon: FileText,
      title: 'Result Return & Logging',
      desc: 'Framed stdout returned and written to logs/task_results.txt.',
      tag: 'Thread-safe Log',
      color: 'bg-white',
    },
  ];

  return (
    <section id="architecture" className="py-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-[#111111]">
              System Architecture
            </h2>
            <span className="bg-[#FFF08A] text-[#111111] border-2 border-[#111111] text-xs font-black px-2.5 py-0.5 rounded-lg shadow-[2px_2px_0px_#111111]">
              POSIX & TCP
            </span>
          </div>
          <p className="text-sm text-[#555555] font-medium">
            End-to-end dataflow pipeline from task submission to multi-worker execution.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold bg-white border-2 border-[#111111] px-3 py-1.5 rounded-xl shadow-[2px_2px_0px_#111111]">
          <ShieldCheck className="w-4 h-4 text-[#10B981]" />
          <span>Formally Verified in Phase 1 & 2</span>
        </div>
      </div>

      {/* Architecture Infographic Grid */}
      <div className="bg-[#FAF9F3] border-[3px] border-[#111111] rounded-3xl p-6 sm:p-8 lg:p-10 shadow-[6px_6px_0px_#111111]">
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 relative">
          {steps.map((step, idx) => {
            const Icon = step.icon;

            return (
              <div 
                key={idx}
                className={`${step.color} border-2 border-[#111111] rounded-2xl p-5 shadow-[4px_4px_0px_#111111] flex flex-col justify-between relative group hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] transition-all`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono font-black text-xs text-[#555555]">
                      STEP {step.num}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-white border-2 border-[#111111] flex items-center justify-center shadow-[2px_2px_0px_#111111]">
                      <Icon className="w-4 h-4 text-[#111111] stroke-[2.4]" />
                    </div>
                  </div>

                  <h4 className="font-heading font-extrabold text-base text-[#111111] mb-1.5">
                    {step.title}
                  </h4>

                  <p className="text-xs text-[#555555] font-semibold leading-relaxed mb-4">
                    {step.desc}
                  </p>
                </div>

                <div className="pt-3 border-t border-black/10 flex items-center justify-between">
                  <span className="text-[10px] font-black bg-white border border-black px-2 py-0.5 rounded shadow-[1px_1px_0px_#111111]">
                    {step.tag}
                  </span>
                  {idx < steps.length - 1 && (
                    <span className="text-xs font-black text-[#111111] hidden lg:inline">
                      →
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Final summary card */}
          <div className="bg-[#111111] text-white border-2 border-[#111111] rounded-2xl p-5 shadow-[4px_4px_0px_#111111] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="font-mono font-black text-xs text-[#FFF08A]">
                  OUTCOME
                </span>
                <CheckCircle2 className="w-5 h-5 text-[#10B981]" />
              </div>
              <h4 className="font-heading font-extrabold text-base text-white mb-1.5">
                Zero Deadlock Flow
              </h4>
              <p className="text-xs text-gray-300 font-semibold leading-relaxed mb-4">
                Skip list level pruning preserves O(log n) efficiency. Framed protocol eliminates packet coalescing bugs.
              </p>
            </div>
            <div className="pt-3 border-t border-gray-700 text-[10px] font-mono text-[#FFF08A]">
              Tested with 4 parallel nodes
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};
