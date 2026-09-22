import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BriefcaseBusiness, ClipboardList, Star, Wallet } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { officeApi } from '@/lib/office-api';
import { formatOfficeMoney } from '@/lib/office-financial-api';

type DashboardData = { currency: string; office: { name: string; rating: string | null }; metrics: { active_projects: number; pending_requests: number; total_revenue: string | number; office_rating: string | null }; projects: Array<{ id: number; title: string; status: string; ends_at: string | null }>; engineers: Array<{ id: number; full_name: string; specialization: string | null; status: string }> };

export const OfficeDashboardPage = () => {
  const [data, setData] = useState<DashboardData>(); const [error, setError] = useState('');
  const dashboardRequest = useRef<Promise<DashboardData> | null>(null);
  useEffect(() => {
    let current = true;
    const request = dashboardRequest.current ?? officeApi<DashboardData>('/dashboard');
    dashboardRequest.current = request;

    request.then((payload) => {
      if (current) setData(payload);
    }).catch((requestError: Error) => {
      dashboardRequest.current = null;
      if (current) setError(requestError.message);
    });

    return () => { current = false; };
  }, []);
  if (error) return <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">{error}</div>;
  if (!data) return <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-200" />)}</div>;
  const cards = [['Recorded Payments', formatOfficeMoney(data.metrics.total_revenue, data.currency), Wallet], ['Active Projects', String(data.metrics.active_projects), BriefcaseBusiness], ['Pending Requests', String(data.metrics.pending_requests), ClipboardList], ['Office Rating', data.metrics.office_rating ?? '—', Star]] as const;
  return <div className="space-y-7"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="text-sm font-semibold uppercase tracking-[.18em] text-[#b4872c]">Office workspace</p><h1 className="mt-2 text-3xl font-bold text-[#14213d]">Good morning, {data.office.name}</h1><p className="mt-2 text-slate-600">A live overview of your office performance and delivery.</p></div><Link to={ROUTES.officeRequests} className="rounded-lg bg-[#d4a63f] px-4 py-2.5 text-sm font-semibold text-[#14213d]">View Project Requests</Link></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, Icon]) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><Icon className="h-5 w-5 text-[#b4872c]"/><p className="mt-4 text-sm text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-[#14213d]">{value}</p></article>)}</div><div className="grid gap-6 xl:grid-cols-2"><section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold text-[#14213d]">Active projects</h2>{data.projects.length ? <div className="mt-4 divide-y">{data.projects.map(p => <div key={p.id} className="flex justify-between py-3"><div><p className="font-medium">{p.title}</p><p className="text-sm capitalize text-slate-500">{p.status.replace('_',' ')}</p></div><p className="text-sm text-slate-500">{p.ends_at ?? 'No deadline'}</p></div>)}</div> : <p className="mt-4 text-sm text-slate-500">No office projects yet.</p>}</section><section className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold text-[#14213d]">Team availability</h2>{data.engineers.length ? <div className="mt-4 divide-y">{data.engineers.map(e => <div key={e.id} className="flex justify-between py-3"><div><p className="font-medium">{e.full_name}</p><p className="text-sm text-slate-500">{e.specialization ?? 'General engineering'}</p></div><span className="text-sm capitalize text-[#b4872c]">{e.status}</span></div>)}</div> : <p className="mt-4 text-sm text-slate-500">No engineers have joined this office yet.</p>}</section></div></div>;
};
