import React from 'react';
import { cn } from '../lib/utils';

export function Logo({ className = "w-10 h-10" }: { className?: string }) {
  return null;
}

export function PoweredBy() {
  return (
    <p className="text-[9px] font-medium text-slate-400 font-mono uppercase tracking-[0.25em] mt-1 flex items-center gap-1.5 leading-none">
      <span className="w-4 h-[1px] bg-slate-200"></span>
      Powered by Vantorix
    </p>
  );
}
