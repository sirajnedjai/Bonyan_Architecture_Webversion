import type { LucideIcon } from 'lucide-react';

interface TimelineStepProps {
  icon: LucideIcon;
  title: string;
  description: string;
  index: number;
}

export const Timeline = ({ icon: Icon, title, description, index }: TimelineStepProps) => {
  return (
    <div className="relative rounded-[22px] border border-slate-200 bg-white p-5 shadow-sm">
      {index < 5 ? <div className="absolute -right-3 top-8 hidden h-px w-6 bg-slate-300 lg:block" /> : null}
      <div className="mb-4 inline-flex rounded-2xl bg-[#FFF8E8] p-3 text-[#D4A63F]">
        <Icon className="h-5 w-5" />
      </div>
      <div className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1E2A47] text-sm font-semibold text-white">
        {index + 1}
      </div>
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
};
