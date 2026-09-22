import { ShieldCheck, LockKeyhole, Laptop2, Clock3 } from 'lucide-react';

interface SecurityCardProps {
  score: 'Weak' | 'Medium' | 'Strong';
}

export const SecurityCard = ({ score }: SecurityCardProps) => {
  return (
    <div className="rounded-[24px] border border-slate-200 bg-[linear-gradient(135deg,#FFF8E8_0%,#FFFFFF_100%)] p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D4A63F]">Security score</p>
          <h4 className="mt-2 text-xl font-semibold text-[#1E2A47]">{score}</h4>
        </div>
        <div className="rounded-2xl bg-white p-3 text-[#D4A63F]">
          <ShieldCheck className="h-5 w-5" />
        </div>
      </div>
      <div className="mt-5 space-y-3">
        <div className="flex items-center justify-between rounded-[16px] border border-slate-200 bg-white px-3 py-3 text-sm text-slate-600">
          <span className="flex items-center gap-2"><LockKeyhole className="h-4 w-4" /> Password status</span>
          <span className="font-semibold text-[#1E2A47]">Updated 2 weeks ago</span>
        </div>
        <div className="flex items-center justify-between rounded-[16px] border border-slate-200 bg-white px-3 py-3 text-sm text-slate-600">
          <span className="flex items-center gap-2"><Laptop2 className="h-4 w-4" /> Login sessions</span>
          <span className="font-semibold text-[#1E2A47]">3 active</span>
        </div>
        <div className="flex items-center justify-between rounded-[16px] border border-slate-200 bg-white px-3 py-3 text-sm text-slate-600">
          <span className="flex items-center gap-2"><Clock3 className="h-4 w-4" /> Last login</span>
          <span className="font-semibold text-[#1E2A47]">2h ago</span>
        </div>
      </div>
    </div>
  );
};
