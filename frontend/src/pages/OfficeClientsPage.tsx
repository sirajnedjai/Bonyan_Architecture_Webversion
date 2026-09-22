import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Building2, Search, UsersRound } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui';
import { OfficeApiError } from '@/lib/office-api';
import { formatOfficeMoney } from '@/lib/office-financial-api';
import {
  getOfficeClient,
  listOfficeClients,
  type OfficeClientDetail,
  type OfficeClientListItem,
  type OfficeClientSummary,
} from '@/lib/office-clients-api';
import type {
  OfficeProjectListItem,
  OfficeProjectStatus,
  Pagination,
} from '@/lib/office-projects-api';

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const formatDate = (value: string | null | undefined) =>
  value ? dateFormatter.format(new Date(value)) : 'Not set';
const humanize = (value: string | null | undefined) =>
  value
    ? value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
    : 'Not set';
const initials = (name: string | null) => {
  const letters = (name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('');
  return letters.toUpperCase() || 'C';
};
const projectStatusClass = (status: OfficeProjectStatus) =>
  status === 'completed'
    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200'
    : status === 'cancelled'
      ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-200'
      : status === 'active'
        ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-200'
        : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-100';
const clampProgress = (value: number) =>
  Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
const money = (value: string | null | undefined, currency: string) =>
  value === null || value === undefined
    ? 'Not available'
    : formatOfficeMoney(value, currency);

export const OfficeClientsPage = () => {
  const [summary, setSummary] = useState<OfficeClientSummary | null>(null);
  const [clients, setClients] = useState<Pagination<OfficeClientListItem> | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState(false);
  const [currency, setCurrency] = useState('DZD');
  const load = useCallback(async () => {
    setError(false);
    setClients(null);
    try {
      const response = await listOfficeClients({ page, search: query });
      setCurrency(response.currency);
      setSummary(response.summary);
      setClients(response.clients);
    } catch {
      setError(true);
    }
  }, [page, query]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!clients && !error) return <ClientsLoading />;
  if (!clients) return <ClientsError retry={() => void load()} />;
  const searching = Boolean(query.trim());

  return (
    <div className="space-y-6 pb-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
          Office workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-slate-100">
          Clients
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Manage clients with active or historical project relationships with your office.
        </p>
      </header>

      {summary ? <ClientMetrics summary={summary} /> : null}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#14213d] dark:text-white">Office clients</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Clients connected to your office through awarded, contracted projects.
            </p>
          </div>
          <label className="relative w-full sm:max-w-sm">
            <span className="sr-only">Search clients</span>
            <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-3 text-slate-400" />
            <input
              aria-label="Search clients"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }}
              placeholder="Search clients"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#b4872c] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
        </div>
        {error ? <ClientsError compact retry={() => void load()} /> : null}
        <ClientList clients={clients.data} currency={currency} searching={searching} clearSearch={() => { setQuery(''); setPage(1); }} />
        <PaginationControls data={clients} page={page} setPage={setPage} label="Client pages" />
      </section>
    </div>
  );
};

const ClientMetrics = ({ summary }: { summary: OfficeClientSummary }) => {
  const metrics = [
    ['Total Clients', summary.total_clients],
    ['Active Clients', summary.active_clients],
    ['Repeat Clients', summary.repeat_clients],
    ['Clients with Outstanding', summary.clients_with_outstanding],
  ] as const;
  return (
    <section aria-label="Client relationship metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(([label, value]) => (
        <article key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
          <p className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">{value.toLocaleString()}</p>
        </article>
      ))}
    </section>
  );
};

const ClientList = ({ clients, currency, searching, clearSearch }: { clients: OfficeClientListItem[]; currency: string; searching: boolean; clearSearch: () => void }) => {
  if (!clients.length) return <ClientEmpty searching={searching} clearSearch={clearSearch} />;
  return (
    <>
      <div className="mt-6 hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[940px] text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <tr><th className="px-3 py-3">Client</th><th className="px-3 py-3">Contact</th><th className="px-3 py-3">Projects</th><th className="px-3 py-3">Active Projects</th><th className="px-3 py-3">Outstanding</th><th className="px-3 py-3">Last Project Activity</th><th className="px-3 py-3">Actions</th></tr>
          </thead>
          <tbody>{clients.map((client) => <ClientTableRow key={client.id} client={client} currency={currency} />)}</tbody>
        </table>
      </div>
      <div className="mt-6 grid gap-4 lg:hidden">{clients.map((client) => <ClientCard key={client.id} client={client} currency={currency} />)}</div>
    </>
  );
};

const ClientIdentity = ({ client }: { client: OfficeClientListItem }) => (
  <div className="flex items-center gap-3">
    <div aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#edf3fa] text-sm font-bold text-[#14213d] dark:bg-slate-800 dark:text-white">{initials(client.name)}</div>
    <div><p className="font-semibold text-[#14213d] dark:text-white">{client.name || 'Client'}</p>{client.company_name ? <p className="text-xs text-slate-600 dark:text-slate-300">{client.company_name}</p> : null}{client.location ? <p className="text-xs text-slate-500 dark:text-slate-400">{client.location}</p> : null}</div>
  </div>
);

const ClientTableRow = ({ client, currency }: { client: OfficeClientListItem; currency: string }) => (
  <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
    <td className="px-3 py-4"><ClientIdentity client={client} /></td>
    <td className="px-3 py-4 text-slate-600 dark:text-slate-300"><p>{client.email || 'Not set'}</p><p className="mt-1 text-xs text-slate-500">{client.phone || 'Not set'}</p></td>
    <td className="px-3 py-4 font-medium text-[#14213d] dark:text-white">{client.projects_count} {client.projects_count === 1 ? 'project' : 'projects'}</td>
    <td className="px-3 py-4 text-slate-600 dark:text-slate-300">{client.active_projects_count} active</td>
    <td className="px-3 py-4 font-semibold text-[#14213d] dark:text-white">{money(client.financial.outstanding_amount, currency)}</td>
    <td className="px-3 py-4 text-slate-600 dark:text-slate-300">{formatDate(client.last_project_activity_at)}</td>
    <td className="px-3 py-4"><Link to={`/office/clients/${client.id}`} className="inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-[#14213d] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800">View Client</Link></td>
  </tr>
);

const ClientCard = ({ client, currency }: { client: OfficeClientListItem; currency: string }) => (
  <article className="rounded-xl border border-slate-200 p-5 dark:border-slate-800"><ClientIdentity client={client} /><dl className="mt-5 grid grid-cols-2 gap-4 text-sm"><DetailValue label="Email" value={client.email || 'Not set'} /><DetailValue label="Phone" value={client.phone || 'Not set'} /><DetailValue label="Projects" value={`${client.projects_count} ${client.projects_count === 1 ? 'project' : 'projects'}`} /><DetailValue label="Active Projects" value={`${client.active_projects_count} active`} /><DetailValue label="Outstanding" value={money(client.financial.outstanding_amount, currency)} /><DetailValue label="Last Project Activity" value={formatDate(client.last_project_activity_at)} /></dl><Link to={`/office/clients/${client.id}`} className="mt-5 inline-flex w-full justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#14213d] dark:border-slate-700 dark:text-white">View Client</Link></article>
);

const ClientEmpty = ({ searching, clearSearch }: { searching: boolean; clearSearch: () => void }) => (
  <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
    <UsersRound className="mx-auto text-[#b4872c]" aria-hidden="true" />
    <h3 className="mt-3 font-bold text-[#14213d] dark:text-white">{searching ? 'No clients match your search' : 'No clients yet'}</h3>
    <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-300">{searching ? 'Try a different name, email address, or company.' : 'Clients will appear here after a project is awarded to your office and a contracted relationship is created.'}</p>
    {searching ? <Button className="mt-5" variant="outline" onClick={clearSearch}>Clear Search</Button> : null}
  </div>
);

export const OfficeClientDetailPage = () => {
  const { clientId } = useParams();
  const id = Number(clientId);
  const [data, setData] = useState<OfficeClientDetail | null>(null);
  const [projectPage, setProjectPage] = useState(1);
  const [error, setError] = useState<'not-found' | 'generic' | null>(null);
  const load = useCallback(async () => {
    if (!Number.isInteger(id) || id < 1) { setError('not-found'); return; }
    setError(null);
    setData(null);
    try { setData(await getOfficeClient(id, projectPage)); }
    catch (requestError) { setError(requestError instanceof OfficeApiError && requestError.status === 404 ? 'not-found' : 'generic'); }
  }, [id, projectPage]);
  useEffect(() => { void load(); }, [load]);

  if (!data && !error) return <ClientDetailLoading />;
  if (!data) return <ClientDetailError kind={error ?? 'generic'} retry={() => void load()} />;
  const { client, summary, financial, projects, currency } = data;
  return (
    <div className="space-y-6 pb-8">
      <Link to="/office/clients" className="inline-flex items-center gap-2 text-sm font-semibold text-[#14213d] hover:text-[#b4872c] dark:text-white"><ArrowLeft size={16} aria-hidden="true" />Back to Clients</Link>
      <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <div aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full bg-[#edf3fa] text-xl font-bold text-[#14213d] dark:bg-slate-800 dark:text-white">{initials(client.name)}</div>
          <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Office client</p><h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">{client.name || 'Client'}</h1><p className="mt-1 text-slate-600 dark:text-slate-300">{[client.company_name, client.location].filter(Boolean).join(' · ') || 'Client relationship'}</p></div>
        </div>
        <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-5 text-sm sm:grid-cols-2 dark:border-slate-800"><DetailValue label="Email" value={client.email || 'Not set'} /><DetailValue label="Phone" value={client.phone || 'Not set'} /></dl>
      </header>

      <section aria-label="Client project summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard label="Projects" value={summary.projects_count} /><SummaryCard label="Active Projects" value={summary.active_projects_count} /><SummaryCard label="Completed Projects" value={summary.completed_projects_count} /><SummaryCard label="Last Project Activity" value={formatDate(summary.last_project_activity_at)} /></section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center gap-2"><Building2 className="text-[#b4872c]" size={19} aria-hidden="true" /><h2 className="text-lg font-bold text-[#14213d] dark:text-white">Financial Summary</h2></div><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Recorded contract and payment values for projects with your office.</p><div className="mt-5 grid gap-4 md:grid-cols-3"><FinancialCard label="Contracted Value" value={money(financial.contracted_value, currency)} /><FinancialCard label="Recorded Payments" value={money(financial.recorded_payments, currency)} /><FinancialCard label="Outstanding Amount" value={money(financial.outstanding_amount, currency)} /></div></section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div><h2 className="text-lg font-bold text-[#14213d] dark:text-white">Projects with this Office</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Project and contract history scoped to your office relationship.</p></div><ProjectHistory projects={projects.data} currency={currency} /><PaginationControls data={projects} page={projectPage} setPage={setProjectPage} label="Client project history pages" /></section>
    </div>
  );
};

const DetailValue = ({ label, value }: { label: string; value: string }) => <div><dt className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt><dd className="mt-1 break-words font-medium text-[#14213d] dark:text-white">{value}</dd></div>;
const SummaryCard = ({ label, value }: { label: string; value: string | number }) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-sm text-slate-600 dark:text-slate-300">{label}</p><p className="mt-2 text-2xl font-bold text-[#14213d] dark:text-white">{typeof value === 'number' ? value.toLocaleString() : value}</p></article>;
const FinancialCard = ({ label, value }: { label: string; value: string }) => <article className="rounded-lg bg-slate-50 p-4 dark:bg-slate-800/70"><p className="text-sm text-slate-600 dark:text-slate-300">{label}</p><p className="mt-2 text-xl font-bold text-[#14213d] dark:text-white">{value}</p></article>;

const ProjectHistory = ({ projects, currency }: { projects: OfficeProjectListItem[]; currency: string }) => !projects.length ? <p className="mt-6 rounded-lg bg-slate-50 p-5 text-sm text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">No projects are available in this client relationship yet.</p> : <><div className="mt-6 hidden overflow-x-auto lg:block"><table className="w-full min-w-[900px] text-left text-sm"><thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800"><tr><th className="px-3 py-3">Project</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Progress</th><th className="px-3 py-3">Contract Value</th><th className="px-3 py-3">Recorded Payments</th><th className="px-3 py-3">Outstanding</th><th className="px-3 py-3">Last Activity</th><th className="px-3 py-3">Action</th></tr></thead><tbody>{projects.map((project) => <ProjectRow key={project.id} project={project} currency={currency} />)}</tbody></table></div><div className="mt-6 grid gap-4 lg:hidden">{projects.map((project) => <ProjectCard key={project.id} project={project} currency={currency} />)}</div></>;
const ProjectStatus = ({ status }: { status: OfficeProjectStatus }) => <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${projectStatusClass(status)}`}>{humanize(status)}</span>;
const Progress = ({ progress }: { progress: number }) => { const value = clampProgress(progress); return <div className="min-w-24"><div className="mb-1 flex justify-between text-xs text-slate-600 dark:text-slate-300"><span>Progress</span><span>{value}%</span></div><div aria-label={`Project progress ${value}%`} className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"><div className="h-full rounded-full bg-[#b4872c]" style={{ width: `${value}%` }} /></div></div>; };
const ProjectRow = ({ project, currency }: { project: OfficeProjectListItem; currency: string }) => <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800"><td className="px-3 py-4"><p className="font-semibold text-[#14213d] dark:text-white">{project.title}</p><p className="mt-1 text-xs text-slate-500">{project.category?.name || 'Uncategorized'}</p></td><td className="px-3 py-4"><ProjectStatus status={project.status} /></td><td className="px-3 py-4"><Progress progress={project.progress} /></td><td className="px-3 py-4 text-[#14213d] dark:text-white">{money(project.contract?.total_amount, currency)}</td><td className="px-3 py-4 text-[#14213d] dark:text-white">{money(project.financial?.recorded_payments, currency)}</td><td className="px-3 py-4 font-semibold text-[#14213d] dark:text-white">{money(project.financial?.outstanding_amount, currency)}</td><td className="px-3 py-4 text-slate-600 dark:text-slate-300">{formatDate(project.updated_at)}</td><td className="px-3 py-4"><Link to={`/office/projects/${project.id}`} className="inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-[#14213d] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800">Open Project</Link></td></tr>;
const ProjectCard = ({ project, currency }: { project: OfficeProjectListItem; currency: string }) => <article className="rounded-xl border border-slate-200 p-5 dark:border-slate-800"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-[#14213d] dark:text-white">{project.title}</h3><p className="mt-1 text-sm text-slate-500">{project.category?.name || 'Uncategorized'}</p></div><ProjectStatus status={project.status} /></div><div className="mt-5"><Progress progress={project.progress} /></div><dl className="mt-5 grid grid-cols-2 gap-4 text-sm"><DetailValue label="Contract Value" value={money(project.contract?.total_amount, currency)} /><DetailValue label="Recorded Payments" value={money(project.financial?.recorded_payments, currency)} /><DetailValue label="Outstanding" value={money(project.financial?.outstanding_amount, currency)} /><DetailValue label="Last Activity" value={formatDate(project.updated_at)} /></dl><Link to={`/office/projects/${project.id}`} className="mt-5 inline-flex w-full justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#14213d] dark:border-slate-700 dark:text-white">Open Project</Link></article>;

const PaginationControls = <T,>({ data, page, setPage, label }: { data: Pagination<T>; page: number; setPage: (value: number) => void; label: string }) => data.last_page > 1 ? <nav aria-label={label} className="mt-5 flex items-center justify-center gap-3"><Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button><span className="text-sm text-slate-600 dark:text-slate-300">Page {data.current_page} of {data.last_page}</span><Button size="sm" variant="outline" disabled={page === data.last_page} onClick={() => setPage(page + 1)}>Next</Button></nav> : null;
const ClientsLoading = () => <div className="space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div><div className="h-96 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /></div>;
const ClientDetailLoading = () => <div className="space-y-6"><div className="h-7 w-36 animate-pulse rounded bg-slate-100 dark:bg-slate-800" /><div className="h-52 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div><div className="h-72 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /></div>;
const ClientsError = ({ retry, compact = false }: { retry: () => void; compact?: boolean }) => <div role="alert" className={`${compact ? 'mt-5' : ''} rounded-xl border border-red-200 bg-red-50 p-5 text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200`}><p className="font-semibold">Unable to load clients.</p><p className="mt-1 text-sm">Please try again.</p><Button className="mt-4" size="sm" variant="outline" onClick={retry}>Retry</Button></div>;
const ClientDetailError = ({ kind, retry }: { kind: 'not-found' | 'generic'; retry: () => void }) => <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/60 dark:bg-red-950/30"><h1 className="font-bold text-red-800 dark:text-red-200">{kind === 'not-found' ? 'Client not found' : 'Unable to load client'}</h1><p className="mt-2 text-sm text-red-700 dark:text-red-300">{kind === 'not-found' ? 'This client is not available to your office.' : 'Please try again.'}</p><div className="mt-5 flex justify-center gap-3"><Link to="/office/clients" className="inline-flex rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-[#14213d] dark:border-slate-700 dark:bg-slate-900 dark:text-white">Back to Clients</Link>{kind === 'generic' ? <Button onClick={retry}>Retry</Button> : null}</div></div>;
