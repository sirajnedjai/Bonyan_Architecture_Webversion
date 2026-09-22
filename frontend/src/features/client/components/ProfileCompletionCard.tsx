import { CheckCircle2, CircleDashed } from 'lucide-react';

interface CompletionItem {
  label: string;
  done: boolean;
}

interface ProfileCompletionCardProps {
  items: CompletionItem[];
}

export const ProfileCompletionCard = ({ items }: ProfileCompletionCardProps) => {
  return (
    <section className="rounded-[30px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.16)]">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-[#D4A63F]">Profile Completion</p>
          <h2 className="mt-2 text-2xl font-semibold text-[#1E2A47]">Next steps</h2>
        </div>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.label} className="flex items-center justify-between rounded-[18px] border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-3">
              {item.done ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <CircleDashed className="h-5 w-5 text-slate-400" />}
              <span className="font-medium text-[#1E2A47]">{item.label}</span>
            </div>
            <span className={`text-sm font-semibold ${item.done ? 'text-emerald-600' : 'text-slate-500'}`}>{item.done ? 'Done' : 'Pending'}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
