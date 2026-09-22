import { useEffect, useState } from 'react';
import { Activity, ArrowLeft, BriefcaseBusiness, Building2, ClipboardList, FileSignature, FileText, Handshake, Headphones, Plus, TicketCheck, UserRoundSearch } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ClientDashboardEmptyState, ClientDashboardPanel } from '@/features/client/components/ClientDashboardPanel';
import { ClientDashboardStatCard } from '@/features/client/components/ClientDashboardStatCard';
import { ClientProjectOverviewCard } from '@/features/client/components/ClientProjectOverviewCard';
import type { ClientDashboardPayload } from '@/features/client/types/dashboard';
import { ROUTES } from '@/constants/routes';
import { clientApi } from '@/lib/client-api';

const requestCreateRoute = '/client/project-requests/create';

const formatDate = (date: string | null): string => {
  if (!date) return 'Date unavailable';
  const value = new Date(date);
  return Number.isNaN(value.getTime()) ? 'Date unavailable' : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(value);
};

const timeAgo = (date: string | null): string => {
  if (!date) return 'Recently';
  const difference = Date.now() - new Date(date).getTime();
  if (!Number.isFinite(difference) || difference < 60_000) return 'Just now';
  const minutes = Math.floor(difference / 60_000);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
};

const titleCase = (value: string): string => value.replace(/_/g, ' ').replace(/\b\w/g, (letter: string) => letter.toUpperCase());

const ClientDashboardSkeleton = () => (
  <div aria-label="Loading dashboard" className="animate-pulse space-y-6">
    <div className="h-24 rounded-2xl bg-slate-200" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-36 rounded-2xl bg-slate-200" />)}</div>
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,.8fr)]"><div className="h-80 rounded-2xl bg-slate-200" /><div className="h-80 rounded-2xl bg-slate-200" /></div>
  </div>
);

export const ClientDashboardPage = () => {
  const [dashboard, setDashboard] = useState<ClientDashboardPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setDashboard(null);
    setError(null);
    clientApi<ClientDashboardPayload>('/dashboard')
      .then((payload) => { if (active) setDashboard(payload); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'Unable to load your dashboard.'); });
    return () => { active = false; };
  }, [attempt]);

  if (!dashboard && !error) return <ClientDashboardSkeleton />;
  if (!dashboard) return (
    <section role="alert" className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-[#10243e]">Your dashboard could not be loaded</h1>
      <p className="mt-2 text-sm text-slate-600">{error}</p>
      <button type="button" onClick={() => setAttempt((value) => value + 1)} className="mt-4 rounded-lg bg-[#10243e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#19385e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]">Retry</button>
    </section>
  );

  const firstName = dashboard.client.user.name.trim().split(/\s+/)[0] || dashboard.client.user.name;
  const stats = [
    { icon: BriefcaseBusiness, label: 'Total Projects', value: dashboard.metrics.total_projects, detail: 'All your projects', to: ROUTES.clientProjects },
    { icon: Activity, label: 'Active Projects', value: dashboard.metrics.active_projects, detail: 'Currently in progress', to: `${ROUTES.clientProjects}?status=active` },
    { icon: ClipboardList, label: 'Pending Requests', value: dashboard.metrics.pending_requests, detail: 'Awaiting a project outcome', to: ROUTES.clientRequests },
    { icon: FileText, label: 'Proposals Received', value: dashboard.metrics.proposals_received, detail: 'Ready for your review', to: '/client/proposals' },
    { icon: FileSignature, label: 'Active Contracts', value: dashboard.metrics.active_contracts, detail: 'Current agreements', to: ROUTES.clientContracts },
    { icon: TicketCheck, label: 'Open Support Tickets', value: dashboard.metrics.open_support_tickets, detail: 'Support conversations in progress', to: ROUTES.clientSupport },
  ];

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a87609]">Client workspace</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#10243e] sm:text-3xl">Welcome back, {firstName}</h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">Here’s an overview of your projects and recent activity.</p>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2 self-start sm:self-auto">
          <Link to={ROUTES.home} aria-label="Back to home" title="Back to home" className="inline-flex size-10 items-center justify-center rounded-lg border border-slate-200 text-[#10243e] transition hover:border-[#d6af42] hover:bg-[#fff7dc] hover:text-[#a87609] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]"><ArrowLeft aria-hidden="true" size={19} /></Link>
          <Link to={requestCreateRoute} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#19385e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]"><Plus aria-hidden="true" size={18} />New Project Request</Link>
        </div>
      </header>

      <section aria-label="Client account summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{stats.map((stat) => <ClientDashboardStatCard key={stat.label} {...stat} />)}</section>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,.8fr)]">
        <div className="space-y-6">
          <ClientDashboardPanel title="Active Projects" description="The projects currently moving forward." action={<Link to={ROUTES.clientProjects} className="text-sm font-semibold text-[#9b7007] hover:text-[#725000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]">View all projects</Link>}>
            <div className="grid gap-3">
              {dashboard.active_projects.length > 0
                ? dashboard.active_projects.map((project) => <ClientProjectOverviewCard key={project.id} project={project} />)
                : <ClientDashboardEmptyState title="No active projects yet."><p>Start by submitting a project request or finding an engineering professional.</p><div className="mt-3 flex flex-wrap gap-3"><Link to={requestCreateRoute} className="font-semibold text-[#9b7007] hover:text-[#725000]">Create project request</Link><Link to={ROUTES.clientOffices} className="font-semibold text-[#9b7007] hover:text-[#725000]">Find an office</Link></div></ClientDashboardEmptyState>}
            </div>
          </ClientDashboardPanel>

          <ClientDashboardPanel title="Requests & Proposals" description="Your latest project requests and the proposals they received." action={<Link to={ROUTES.clientRequests} className="text-sm font-semibold text-[#9b7007] hover:text-[#725000] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]">View all requests</Link>}>
            {dashboard.requests.length === 0 ? <ClientDashboardEmptyState title="You haven’t submitted any project requests yet."><Link to={requestCreateRoute} className="font-semibold text-[#9b7007] hover:text-[#725000]">Create your first request</Link></ClientDashboardEmptyState> : <div className="divide-y divide-slate-100">{dashboard.requests.map((request) => <article key={request.id} className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-semibold text-[#10243e]">{request.title}</h3><p className="mt-1 text-sm text-slate-500">{request.category ?? 'Project request'} · Created {formatDate(request.created_at)}</p><span className="mt-2 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{titleCase(request.status)}</span></div><div className="shrink-0 text-left sm:text-right"><p className="text-sm font-medium text-[#10243e]">{request.proposals_count} {request.proposals_count === 1 ? 'proposal' : 'proposals'}</p>{request.proposals_count > 0 ? <Link to={`/client/project-requests/${request.id}`} className="mt-1 inline-block text-sm font-semibold text-[#9b7007] hover:text-[#725000]">Review proposals</Link> : <p className="mt-1 text-sm text-slate-500">Waiting for proposals</p>}</div></article>)}</div>}
          </ClientDashboardPanel>

          <ClientDashboardPanel title="Recent Activity" description="Meaningful updates from your work on BONYAN.">
            {dashboard.recent_activity.length === 0 ? <ClientDashboardEmptyState title="No recent activity yet.">Updates to projects, proposals and contracts will appear here.</ClientDashboardEmptyState> : <ol className="space-y-4">{dashboard.recent_activity.map((activity) => <li key={activity.id} className="flex gap-3"><span className="mt-0.5 rounded-full bg-[#fff7dc] p-2 text-[#a87609]"><Activity aria-hidden="true" size={15} /></span><div className="min-w-0"><p className="text-sm text-slate-700"><span className="font-medium text-[#10243e]">{activity.description}</span>{activity.entity && <><span className="text-slate-400"> · </span><span>{activity.entity}</span></>}</p><time className="mt-1 block text-xs text-slate-500" dateTime={activity.created_at ?? undefined}>{timeAgo(activity.created_at)}</time></div></li>)}</ol>}
          </ClientDashboardPanel>
        </div>

        <aside className="space-y-6">
          <ClientDashboardPanel title="Quick Actions" description="Continue the work that matters most.">
            <nav aria-label="Client quick actions" className="grid gap-2">
              <Link to={requestCreateRoute} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-[#10243e] transition hover:border-[#d6af42] hover:bg-[#fffaf0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]"><Plus aria-hidden="true" size={17} />Create Project Request</Link>
              <Link to={ROUTES.clientOffices} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-[#10243e] transition hover:border-[#d6af42] hover:bg-[#fffaf0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]"><Building2 aria-hidden="true" size={17} />Find Engineering Office</Link>
              <Link to={ROUTES.clientEngineers} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-[#10243e] transition hover:border-[#d6af42] hover:bg-[#fffaf0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]"><UserRoundSearch aria-hidden="true" size={17} />Find Independent Engineer</Link>
              <Link to={ROUTES.clientContracts} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-[#10243e] transition hover:border-[#d6af42] hover:bg-[#fffaf0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]"><Handshake aria-hidden="true" size={17} />View Contracts</Link>
              <Link to={ROUTES.clientSupport} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-[#10243e] transition hover:border-[#d6af42] hover:bg-[#fffaf0] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]"><Headphones aria-hidden="true" size={17} />Contact Support</Link>
            </nav>
          </ClientDashboardPanel>

          <ClientDashboardPanel title="Contracts Requiring Attention" action={<Link to={ROUTES.clientContracts} className="text-sm font-semibold text-[#9b7007] hover:text-[#725000]">View all</Link>}>
            {dashboard.contracts_requiring_attention.length === 0 ? <ClientDashboardEmptyState title="No contracts require your attention.">Any agreement awaiting your review will be shown here.</ClientDashboardEmptyState> : <div className="space-y-3">{dashboard.contracts_requiring_attention.map((contract) => <article key={contract.id} className="rounded-xl border border-amber-100 bg-amber-50/40 p-3"><h3 className="font-semibold text-[#10243e]">{contract.reference}</h3><p className="mt-1 text-sm text-slate-600">{contract.project ?? 'Related project unavailable'}</p><p className="mt-1 text-xs text-slate-500">{contract.provider ?? 'Provider'} · {titleCase(contract.status)}</p><Link to={`/client/contracts/${contract.id}`} className="mt-3 inline-block text-sm font-semibold text-[#9b7007] hover:text-[#725000]">Review contract</Link></article>)}</div>}
          </ClientDashboardPanel>

          <ClientDashboardPanel title="Upcoming" description="The nearest milestones and deadlines.">
            {dashboard.upcoming.length === 0 ? <ClientDashboardEmptyState title="Nothing upcoming yet.">Upcoming milestones and project deadlines will appear here.</ClientDashboardEmptyState> : <ol className="space-y-3">{dashboard.upcoming.map((item) => <li key={`${item.type}-${item.project}-${item.date}`} className="border-l-2 border-[#d6af42] pl-3"><p className="text-xs font-semibold uppercase tracking-wide text-[#a87609]">{item.type}</p><p className="mt-1 text-sm font-semibold text-[#10243e]">{item.title}</p><p className="mt-1 text-sm text-slate-600">{item.project}</p><time className="mt-1 block text-xs text-slate-500" dateTime={item.date}>{formatDate(item.date)}</time></li>)}</ol>}
          </ClientDashboardPanel>
        </aside>
      </div>
    </div>
  );
};
