import React from 'react';
import { 
  Network, 
  RotateCw, 
  Plus, 
  Layers, 
  Server, 
  Activity, 
  GitFork, 
  Sparkles,
  BarChart2
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  onSelectTab: (tab: string) => void;
  onOpenNewTaskModal: () => void;
  onRefresh: () => void;
  isSimulating: boolean;
  onToggleSimulation: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  onOpenNewTaskModal,
  onRefresh,
  isSimulating,
  onToggleSimulation,
}) => {
  const navItems = [
    { id: 'overview', label: 'Overview', icon: Layers },
    { id: 'queue', label: 'Task Queue', icon: Activity },
    { id: 'workers', label: 'Workers', icon: Server },
    { id: 'analytics', label: 'Analytics', icon: BarChart2 },
    { id: 'architecture', label: 'Architecture', icon: GitFork },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F3] border-b-2 border-[#111111]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo & Branding - exact reference style */}
          <div className="flex items-center gap-3.5 cursor-pointer" onClick={() => onSelectTab('overview')}>
            <div className="w-11 h-11 rounded-xl bg-[#FFF08A] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center">
              <Network className="w-6 h-6 text-[#111111] stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-extrabold text-lg text-[#111111] tracking-tight">
                  Distributed Scheduler
                </span>
                <span className="bg-[#111111] text-[#FFF08A] text-[9px] font-black px-1.5 py-0.5 rounded tracking-widest uppercase">
                  LAB
                </span>
              </div>
              <p className="text-xs font-semibold text-[#555555]">
                Distributed Systems Lab · POSIX & TCP
              </p>
            </div>
          </div>

          {/* Center Navigation Links - horizontal pill tabs matching reference */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 text-sm font-bold rounded-xl transition-all ${
                    isActive
                      ? 'bg-[#FFF08A] text-[#111111] border-2 border-[#111111] shadow-[3px_3px_0px_#111111]'
                      : 'text-[#333333] hover:text-[#111111] hover:bg-black/5'
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[2.2]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Demo Mode Badge */}
            <button
              onClick={onToggleSimulation}
              title={isSimulating ? 'Click to Pause Simulation' : 'Click to Resume Simulation'}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 bg-white border-2 border-[#111111] rounded-lg shadow-[2px_2px_0px_#111111] text-xs font-bold text-[#111111] hover:translate-x-[1px] hover:translate-y-[1px] transition-transform"
            >
              <span className={`w-2.5 h-2.5 rounded-full border border-black ${isSimulating ? 'bg-[#10B981] animate-pulse' : 'bg-[#FFB52E]'}`} />
              <span>{isSimulating ? 'SIMULATION ACTIVE' : 'SIMULATION PAUSED'}</span>
            </button>

            {/* Refresh */}
            <button
              onClick={onRefresh}
              className="p-2.5 bg-white border-2 border-[#111111] rounded-xl shadow-[3px_3px_0px_#111111] text-[#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_#111111] transition-all cursor-pointer"
              title="Refresh / Step Simulation"
            >
              <RotateCw className="w-4 h-4 stroke-[2.5]" />
            </button>

            {/* CTA Button: + Dispatch */}
            <button
              onClick={onOpenNewTaskModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-[#FFF08A] border-2 border-[#111111] rounded-xl shadow-[3px_3px_0px_#111111] font-heading font-bold text-sm text-[#111111] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[1px_1px_0px_#111111] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.8]" />
              <span className="hidden sm:inline">Dispatch Task</span>
              <span className="sm:hidden">Task</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation bar */}
        <div className="lg:hidden flex items-center justify-between pb-3 pt-1 overflow-x-auto gap-2 scrollbar-none">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-[#FFF08A] text-[#111111] border-2 border-[#111111] shadow-[2px_2px_0px_#111111]'
                    : 'text-[#333333] border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5 stroke-[2.2]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
