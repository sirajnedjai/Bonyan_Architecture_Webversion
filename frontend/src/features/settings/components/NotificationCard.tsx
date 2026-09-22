import type { ReactNode } from 'react';

interface NotificationCardProps {
  title: string;
  description: string;
  children?: ReactNode;
}

export const NotificationCard = ({ children, description, title }: NotificationCardProps) => {
  return (
    <div className="rounded-[20px] border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="font-semibold text-[#1E2A47]">{title}</h4>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {children}
      </div>
    </div>
  );
};
