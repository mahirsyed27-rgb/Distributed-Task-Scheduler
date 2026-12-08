import React, { useState } from 'react';
import { X, Plus, Terminal, Zap, Shield, Sparkles } from 'lucide-react';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (command: string, priority: number, description: string) => void;
}

const PRESET_COMMANDS = [
  {
    label: 'Host & Kernel Sysinfo',
    command: 'uname -a && cat /proc/loadavg',
    priority: 85,
    description: 'System kernel architecture & current 1/5/15m load averages',
  },
  {
    label: 'Cryptographic Token Generator',
    command: 'openssl rand -hex 32',
    priority: 75,
    description: 'Hardware random entropy 256-bit hexadecimal string',
  },
  {
    label: 'High Priority Cluster Verification',
    command: 'echo "PRIORITY-ALERT-CLUSTER" && date -u',
    priority: 100,
    description: 'Immediate execution probe to test queue preemption',
  },
  {
    label: '64KB TCP Framing Stress Test',
    command: 'python3 -c "print(\'X\' * 3500)"',
    priority: 90,
    description: 'Multi-packet TCP framing protocol reassembly test',
  },
  {
    label: 'Factorial Calculation Batch',
    command: 'python3 -c "import math; print([math.factorial(i) for i in range(15)])"',
    priority: 60,
    description: 'Mathematical CPU workload distributed execution',
  },
];

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [command, setCommand] = useState('');
  const [priority, setPriority] = useState(75);
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!command.trim()) return;
    onSubmit(command.trim(), priority, description.trim() || 'Custom user dispatched task');
    setCommand('');
    setDescription('');
    setPriority(75);
    onClose();
  };

  const handleSelectPreset = (preset: typeof PRESET_COMMANDS[0]) => {
    setCommand(preset.command);
    setPriority(preset.priority);
    setDescription(preset.description);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px]">
      <div 
        className="w-full max-w-xl bg-white border-[3px] border-[#111111] rounded-3xl shadow-[8px_8px_0px_#111111] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Yellow Header Accent */}
        <div className="bg-[#FFF08A] border-b-[3px] border-[#111111] p-5 sm:p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border-2 border-[#111111] flex items-center justify-center shadow-[2px_2px_0px_#111111]">
              <Plus className="w-5 h-5 text-[#111111] stroke-[3]" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-xl text-[#111111]">
                Dispatch New Task
              </h3>
              <p className="text-xs font-semibold text-[#555555]">
                Insert into Skip List priority queue for immediate worker pickup.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white border-2 border-[#111111] flex items-center justify-center shadow-[2px_2px_0px_#111111] hover:bg-gray-100 hover:translate-x-[1px] hover:translate-y-[1px] cursor-pointer"
          >
            <X className="w-4 h-4 text-[#111111] stroke-[2.5]" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-5">
          
          {/* Preset Buttons */}
          <div>
            <label className="block text-xs font-heading font-extrabold uppercase tracking-wider text-[#555555] mb-2 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#FFB52E]" />
              Quick Presets
            </label>
            <div className="flex flex-wrap gap-2">
              {PRESET_COMMANDS.slice(0, 3).map((p, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => handleSelectPreset(p)}
                  className="px-2.5 py-1.5 bg-[#FAF9F3] hover:bg-[#FFF08A] border-2 border-[#111111] rounded-lg text-xs font-bold text-[#111111] shadow-[2px_2px_0px_#111111] hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer"
                >
                  {p.label} (P-{p.priority})
                </button>
              ))}
            </div>
          </div>

          {/* Command Input */}
          <div>
            <label className="block text-xs font-heading font-extrabold uppercase tracking-wider text-[#111111] mb-2">
              Shell Command to Execute (POSIX popen)
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="e.g. uname -r, python3 script.py, hostname"
                value={command}
                onChange={(e) => setCommand(e.target.value)}
                className="w-full px-4 py-3 bg-[#FAF9F3] border-2 border-[#111111] rounded-xl font-mono text-sm font-bold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#FFF08A] shadow-[3px_3px_0px_#111111]"
              />
            </div>
          </div>

          {/* Priority Slider */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-heading font-extrabold uppercase tracking-wider text-[#111111]">
                Numerical Priority (1 – 100)
              </label>
              <span className="px-3 py-1 bg-[#FFF08A] border-2 border-[#111111] rounded-lg text-sm font-black shadow-[2px_2px_0px_#111111]">
                Priority: {priority}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="100"
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value))}
              className="w-full h-3 bg-gray-200 border-2 border-[#111111] rounded-lg appearance-none cursor-pointer accent-[#111111]"
            />
            <div className="flex justify-between text-[10px] font-bold text-[#555555] mt-1">
              <span>1 (Background / Low)</span>
              <span>50 (Standard)</span>
              <span className="text-[#111111]">100 (Immediate Preemption)</span>
            </div>
          </div>

          {/* Description Input */}
          <div>
            <label className="block text-xs font-heading font-extrabold uppercase tracking-wider text-[#111111] mb-2">
              Task Notes / Purpose (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Distributed matrix test run"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2.5 bg-[#FAF9F3] border-2 border-[#111111] rounded-xl text-sm font-semibold text-[#111111] focus:outline-none focus:ring-2 focus:ring-[#FFF08A] shadow-[3px_3px_0px_#111111]"
            />
          </div>

          {/* Modal Footer Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t-2 border-black/10">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-white border-2 border-[#111111] rounded-xl shadow-[3px_3px_0px_#111111] text-xs font-bold text-[#111111] hover:bg-gray-100 hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-6 py-2.5 bg-[#FFF08A] border-2 border-[#111111] rounded-xl shadow-[4px_4px_0px_#111111] font-heading font-extrabold text-sm text-[#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Queue Task</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
