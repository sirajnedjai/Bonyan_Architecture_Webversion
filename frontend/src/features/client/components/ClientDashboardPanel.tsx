import { type ReactNode } from 'react';

type ClientDashboardPanelProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export const ClientDashboardPanel = ({ title, description, action, children, className = '' }: ClientDashboardPanelProps) => (
  <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
    <div className="mb-5 flex items-start justify-between gap-4">
      <div>
        <h2 className="text-lg font-semibold text-[#10243e]">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export const ClientDashboardEmptyState = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-600">
    <p className="font-medium text-[#10243e]">{title}</p>
    <div className="mt-1 leading-6">{children}</div>
  </div>
);
