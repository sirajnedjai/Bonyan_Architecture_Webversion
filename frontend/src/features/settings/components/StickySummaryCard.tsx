import { ShieldCheck, HardDrive, Sparkles } from 'lucide-react';

export const StickySummaryCard = () => {
  return (
    <div className="sticky top-6 rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.12)]">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D4A63F]">Workspace summary</p>
      <div className="mt-4 space-y-3">
        <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Profile Completion</span>
            <span className="font-semibold text-[#1E2A47]">87%</span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-slate-200">
            <div className="h-full w-[87%] rounded-full bg-[linear-gradient(90deg,#D4A63F_0%,#1E2A47_100%)]" />
          </div>
        </div>
        <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-[#1E2A47]">
            <ShieldCheck className="h-4 w-4 text-[#D4A63F]" />
            <span className="font-semibold">Security Score</span>
          </div>
          <p className="mt-2 text-sm text-slate-500">Strong protection across your workspace.</p>
        </div>
        <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-[#1E2A47]">
            <HardDrive className="h-4 w-4 text-[#D4A63F]" />
            <span className="font-semibold">Storage Usage</span>
          </div>
          <p className="mt-2 text-sm text-slate-500">2.4/5 GB used</p>
        </div>
        <div className="rounded-[18px] border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center gap-2 text-[#1E2A47]">
            <Sparkles className="h-4 w-4 text-[#D4A63F]" />
            <span className="font-semibold">Current Plan</span>
          </div>
          <p className="mt-2 text-sm text-slate-500">Enterprise • 24/7 support</p>
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <p className="text-sm font-semibold text-[#1E2A47]">Quick links</p>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-[#FFF8E8] px-3 py-1 text-sm font-medium text-[#D4A63F]">Support</span>
          <span className="rounded-full bg-[#FFF8E8] px-3 py-1 text-sm font-medium text-[#D4A63F]">Security</span>
          <span className="rounded-full bg-[#FFF8E8] px-3 py-1 text-sm font-medium text-[#D4A63F]">Billing</span>
        </div>
      </div>
    </div>
  );
};
