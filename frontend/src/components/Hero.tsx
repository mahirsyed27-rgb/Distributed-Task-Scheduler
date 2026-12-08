import React from 'react';
import { 
  Plus, 
  ArrowRight, 
  Layers, 
  Cpu, 
  Radio, 
  BookOpen,
  Sparkles
} from 'lucide-react';

interface HeroProps {
  onOpenNewTaskModal: () => void;
  onExploreWorkers: () => void;
  onExploreQueue: () => void;
}

export const Hero: React.FC<HeroProps> = ({
  onOpenNewTaskModal,
  onExploreWorkers,
  onExploreQueue,
}) => {
  return (
    <section className="relative pt-6 pb-10">
      {/* The Iconic Hero Card matching the reference screenshot */}
      <div className="bg-[#FFF08A] border-[3px] border-[#111111] rounded-3xl shadow-[8px_8px_0px_#111111] p-6 sm:p-10 lg:p-14 relative overflow-hidden">
        
        {/* Top Tag / Pill Badge */}
        <div className="inline-flex items-center gap-2 bg-white border-2 border-[#111111] px-3.5 py-1.5 rounded-xl shadow-[3px_3px_0px_#111111] text-xs font-bold text-[#111111] mb-6 sm:mb-8">
          <BookOpen className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Distributed Systems Lab · CS Architecture</span>
        </div>

        {/* Large Prominent Headline */}
        <div className="max-w-4xl mb-6">
          <h1 className="font-heading font-extrabold text-4xl sm:text-6xl lg:text-7xl tracking-tight text-[#111111] leading-[1.08]">
            Tasks Distributed.
            <br />
            <span className="relative inline-block">
              Workers Connected.
              {/* Playful squiggly SVG underline - exact match to reference */}
              <svg 
                className="absolute -bottom-2.5 left-0 w-full h-3.5 text-[#111111] pointer-events-none" 
                viewBox="0 0 450 16" 
                fill="none" 
                xmlns="http://www.w3.org/2000/svg"
                preserveAspectRatio="none"
              >
                <path 
                  d="M2 10C35 2 65 14 95 10C125 6 155 14 185 10C215 6 245 14 275 10C305 6 335 14 365 10C395 6 425 14 448 10" 
                  stroke="currentColor" 
                  strokeWidth="3.2" 
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>
        </div>

        {/* Supporting text with inline brutalist badge */}
        <p className="text-base sm:text-lg text-[#111111] font-medium max-w-2xl leading-relaxed mb-8 sm:mb-10">
          An intelligent task orchestration system that distributes priority-driven workloads across connected worker nodes using concurrent execution and TCP communication.
          <span className="inline-flex items-center gap-1 mx-2 px-2.5 py-0.5 bg-white border-2 border-[#111111] rounded-lg text-xs font-bold shadow-[2px_2px_0px_#111111]">
            <Sparkles className="w-3 h-3 text-[#FFB52E] fill-[#FFB52E]" />
            O(log n) SkipList
          </span>
          Tasks rank directly by numerical priority.
        </p>

        {/* CTA Buttons */}
        <div className="flex flex-wrap items-center gap-3.5 sm:gap-4 mb-10">
          <button
            onClick={onOpenNewTaskModal}
            className="flex items-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 bg-[#FFB52E] border-2 border-[#111111] rounded-2xl shadow-[5px_5px_0px_#111111] font-heading font-extrabold text-sm sm:text-base text-[#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0px_#111111] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all cursor-pointer"
          >
            <div className="w-5 h-5 rounded-full bg-white border border-[#111111] flex items-center justify-center">
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
            </div>
            <span>Dispatch a Task</span>
          </button>

          <button
            onClick={onExploreWorkers}
            className="flex items-center gap-2.5 px-6 sm:px-7 py-3.5 sm:py-4 bg-white border-2 border-[#111111] rounded-2xl shadow-[5px_5px_0px_#111111] font-heading font-extrabold text-sm sm:text-base text-[#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0px_#111111] active:translate-x-[5px] active:translate-y-[5px] active:shadow-none transition-all cursor-pointer"
          >
            <span>Explore Worker Network</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {/* Thin Black Divider */}
        <div className="w-full h-[2px] bg-[#111111] mb-8" />

        {/* Hero Information Strip — exact reference styling */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Component 1: Priority-Based Scheduler */}
          <div 
            onClick={onExploreQueue}
            className="group bg-white border-2 border-[#111111] rounded-2xl p-4 shadow-[4px_4px_0px_#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] transition-all cursor-pointer flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FFF08A] border-2 border-[#111111] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-[#111111] stroke-[2.2]" />
            </div>
            <div>
              <h4 className="font-heading font-extrabold text-sm text-[#111111] flex items-center gap-1.5">
                Priority-Based Scheduler
              </h4>
              <p className="text-xs text-[#555555] font-medium leading-snug mt-0.5">
                Tasks are organized and dispatched according to priority.
              </p>
            </div>
          </div>

          {/* Component 2: Concurrent Worker Execution */}
          <div 
            onClick={onExploreWorkers}
            className="group bg-white border-2 border-[#111111] rounded-2xl p-4 shadow-[4px_4px_0px_#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_#111111] transition-all cursor-pointer flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-[#FFF08A] border-2 border-[#111111] flex items-center justify-center shrink-0">
              <Cpu className="w-5 h-5 text-[#111111] stroke-[2.2]" />
            </div>
            <div>
              <h4 className="font-heading font-extrabold text-sm text-[#111111] flex items-center gap-1.5">
                Concurrent Worker Execution
              </h4>
              <p className="text-xs text-[#555555] font-medium leading-snug mt-0.5">
                Independent worker nodes execute tasks in parallel.
              </p>
            </div>
          </div>

          {/* Component 3: TCP Communication */}
          <div className="bg-white border-2 border-[#111111] rounded-2xl p-4 shadow-[4px_4px_0px_#111111] flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FFF08A] border-2 border-[#111111] flex items-center justify-center shrink-0">
              <Radio className="w-5 h-5 text-[#111111] stroke-[2.2]" />
            </div>
            <div>
              <h4 className="font-heading font-extrabold text-sm text-[#111111]">
                TCP Communication
              </h4>
              <p className="text-xs text-[#555555] font-medium leading-snug mt-0.5">
                Reliable framed communication between master & workers.
              </p>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
