import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Building2, ClipboardCheck, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getAdminDashboard } from '@/lib/admin-api';
import type { AdminDashboard } from '@/types/admin-account';

type MetricKey = keyof AdminDashboard;

const metrics: Array<{ key: MetricKey; label: string; description: string; icon: typeof ClipboardCheck; emphasized?: boolean }> = [
  { key: 'pending_verifications', label: 'Pending Verifications', description: 'Requests awaiting review', icon: ClipboardCheck, emphasized: true },
  { key: 'clients', label: 'Clients', description: 'Registered client accounts', icon: UsersRound },
  { key: 'offices', label: 'Offices', description: 'Engineering offices', icon: Building2 },
  { key: 'engineers', label: 'Engineers', description: 'Engineer accounts', icon: UsersRound },
];

const DashboardSkeleton = () => <section aria-busy="true" aria-label="Loading dashboard" className="space-y-8">
  <div className="animate-pulse space-y-3"><div className="h-3 w-36 rounded bg-slate-200" /><div className="h-8 w-44 rounded bg-slate-200" /><div className="h-4 w-80 max-w-full rounded bg-slate-200" /></div>
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map((metric) => <div key={metric.key} className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white" />)}</div>
  <div className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white" />
</section>;

export const AdminDashboardPage = () => {
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setError(''); try { setData(await getAdminDashboard()); } catch { setError('We could not load the dashboard. Please try again.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  if (!data && !error) return <DashboardSkeleton />;
  if (!data) return <section role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900 shadow-sm"><h1 className="text-lg font-bold">Dashboard unavailable</h1><p className="mt-1 text-sm text-rose-800">{error}</p><button type="button" onClick={() => void load()} className="mt-4 inline-flex items-center rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1a3558] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10243e]">Retry</button></section>;

  const hasPendingVerifications = data.pending_verifications > 0;
  return <section className="space-y-8">
    <header className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a87609]">Platform administration</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#10243e] sm:text-4xl">Dashboard</h1><p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">Keep the platform moving by reviewing engineer verification requests and monitoring the account overview.</p></header>
    <section aria-label="Platform metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(({ key, label, description, icon: Icon, emphasized }) => <article key={key} className={`rounded-2xl border p-5 shadow-sm transition ${emphasized ? 'border-[#d4a63f]/50 bg-[#fffcf5]' : 'border-slate-200 bg-white'}`}><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold text-slate-700">{label}</p><p className="mt-3 text-4xl font-bold tracking-tight text-[#10243e]">{data[key]}</p></div><span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${emphasized ? 'bg-[#f4e4ad] text-[#8a6208]' : 'bg-slate-100 text-[#315276]'}`}><Icon className="h-5 w-5" /></span></div><p className="mt-4 text-sm text-slate-500">{description}</p></article>)}</section>
    <section className="overflow-hidden rounded-2xl border border-[#d4a63f]/40 bg-white shadow-sm lg:grid lg:grid-cols-[1.3fr_.7fr]"><div className="p-6 sm:p-7"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a87609]">Primary action</p><h2 className="mt-2 text-2xl font-bold tracking-tight text-[#10243e]">Verification Queue</h2><p className="mt-3 max-w-xl text-sm leading-6 text-slate-600">Review Independent Engineer verification submissions before they can send proposals.</p><p className="mt-5 text-sm font-medium text-slate-700">{hasPendingVerifications ? `${data.pending_verifications} ${data.pending_verifications === 1 ? 'request is' : 'requests are'} waiting for review.` : 'No verification requests are waiting for review.'}</p><Link to="/admin/verifications" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1a3558] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10243e]">Review Verifications <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div><div className="flex min-h-44 flex-col justify-between bg-[#10243e] p-6 text-white sm:p-7"><ClipboardCheck aria-hidden="true" className="h-8 w-8 text-[#ffd36a]" /><div><p className="text-sm font-medium text-slate-200">Awaiting an Admin decision</p><p className="mt-1 text-5xl font-bold tracking-tight">{data.pending_verifications}</p></div></div></section>
    <section aria-labelledby="platform-overview-title" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#a87609]">At a glance</p><h2 id="platform-overview-title" className="mt-2 text-xl font-bold text-[#10243e]">Platform overview</h2></div><dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{metrics.map(({ key, label }) => <div key={key} className="rounded-xl bg-slate-50 px-4 py-4"><dt className="text-sm font-medium text-slate-600">{label}</dt><dd className="mt-1 text-2xl font-bold text-[#10243e]">{data[key]}</dd></div>)}</dl></section>
  </section>;
};
