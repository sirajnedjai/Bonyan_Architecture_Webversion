import type { ReactNode } from 'react';

interface SettingsSectionProps {
  title: string;
  description: string;
  children: ReactNode;
  action?: ReactNode;
}

export const SettingsSection = ({ action, children, description, title }: SettingsSectionProps) => {
  return (
    <section className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.12)]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-[#1E2A47]">{title}</h3>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
};
