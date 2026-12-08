import React from 'react';
import { Network, Terminal, GitBranch, Shield, ArrowUp } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="mt-20 border-t-2 border-[#111111] bg-[#FAF9F3] py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b-2 border-black/10">
          
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#FFF08A] border-2 border-[#111111] shadow-[3px_3px_0px_#111111] flex items-center justify-center">
              <Network className="w-5 h-5 text-[#111111] stroke-[2.4]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-extrabold text-base text-[#111111]">
                  Distributed Task Scheduler
                </span>
                <span className="bg-[#111111] text-[#FFF08A] text-[9px] font-black px-1.5 py-0.5 rounded tracking-wider uppercase">
                  V2.0
                </span>
              </div>
              <p className="text-xs font-semibold text-[#555555]">
                Distributed Systems Lab · Multi-threaded POSIX & TCP Architecture
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-[#555555]">
              Built with: C99, pthreads, BSD sockets, Skip List
            </span>
            <button
              onClick={scrollToTop}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white border-2 border-[#111111] rounded-xl shadow-[2px_2px_0px_#111111] text-xs font-bold text-[#111111] hover:bg-[#FFF08A] hover:translate-x-[1px] hover:translate-y-[1px] transition-all cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Back to Top</span>
            </button>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-semibold text-[#555555]">
          <p>
            Strict Reference Neo-Brutalist Interface · Designed for High-Throughput Task Orchestration
          </p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" />
              Local Port 8080 Active
            </span>
            <span>TCP Framing v2</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
