import { type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

type ClientDashboardStatCardProps = {
  icon: LucideIcon;
  label: string;
  value: number;
  detail: string;
  to: string;
};

export const ClientDashboardStatCard = ({ icon: Icon, label, value, detail, to }: ClientDashboardStatCardProps) => (
  <Link to={to} className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#d6af42] hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]">
    <div className="flex items-start justify-between gap-3">
      <div className="rounded-xl bg-[#fff7dc] p-2.5 text-[#a87609]"><Icon aria-hidden="true" size={20} /></div>
      <span className="text-2xl font-bold tabular-nums text-[#10243e]">{value}</span>
    </div>
    <p className="mt-4 text-sm font-semibold text-[#10243e]">{label}</p>
    <p className="mt-1 text-xs text-slate-500">{detail}</p>
  </Link>
);
