import type { ReactNode } from 'react';

interface PreferenceCardProps {
  title: string;
  description: string;
  children: ReactNode;
}

export const PreferenceCard = ({ children, description, title }: PreferenceCardProps) => {
  return (
    <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
      <h4 className="font-semibold text-[#1E2A47]">{title}</h4>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
      <div className="mt-4">{children}</div>
    </div>
  );
};
