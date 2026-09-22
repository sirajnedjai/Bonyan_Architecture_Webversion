import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  BriefcaseBusiness,
  FileText,
  Star,
  WalletCards,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/context/auth-context';
import {
  independentApi,
  independentMutation,
} from '@/lib/independent-engineer-api';
import type {
  IndependentDashboardProposal,
  IndependentDashboardResponse,
} from '@/types/independent-dashboard';

type IndependentProfileResponse = {
  account: { name: string };
  professional: {
    headline: string | null;
    bio: string | null;
    specialization: { id: number; name: string } | null;
    location: string | null;
    availability: 'available' | 'limited' | 'busy' | 'unavailable';
    years_of_experience: number | null;
  };
  verification: {
    status: string;
    verified: boolean;
    can_submit_proposals: boolean;
  };
  rating: { average: number; count: number };
};

type Row = Record<string, unknown>;
const list = (data: Row | undefined, key: string): Row[] =>
  Array.isArray(data?.[key])
    ? (data[key] as Row[])
    : ((data?.[key] as { data?: Row[] })?.data ?? []);
const useData = <T extends object>(path: string) => {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    independentApi<T>(path)
      .then(setData)
      .catch((reason: Error) => setError(reason.message));
  }, [path]);
  useEffect(() => {
    void load();
  }, [load]);
  return { data, error, load };
};
const Page = ({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) => (
  <>
    <header className="mb-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a87609]">
        Engineer Workspace
      </p>
      <h1 className="mt-1 text-2xl font-bold text-[#10243e] dark:text-white">
        {title}
      </h1>
      {subtitle && (
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {subtitle}
        </p>
      )}
    </header>
    {children}
  </>
);
const State = ({
  error,
  retry,
  errorMessage = 'We couldn’t load this workspace section.',
}: {
  error?: string;
  retry?: () => void;
  errorMessage?: string;
}) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
    {error ? (
      <>
        <p>{errorMessage}</p>
        {retry && (
          <button
            type="button"
            onClick={retry}
            className="mt-3 rounded-lg bg-[#10243e] px-3 py-2 font-semibold text-white"
          >
            Retry
          </button>
        )}
      </>
    ) : (
      'Loading your workspace…'
    )}
  </div>
);
const titleOf = (row: Row) =>
  String(row.title ?? row.name ?? row.number ?? 'Untitled record');
const money = (value: string | null | undefined, currency: string) =>
  `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(Number(value) || 0)} ${currency}`;
const date = (value: string | null | undefined) =>
  value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(value),
      )
    : null;
const verificationLabel = (status: string, canSubmit: boolean) =>
  canSubmit
    ? 'Verified'
    : status === 'submitted' || status === 'under_review'
      ? 'Pending Verification'
      : 'Unverified';
const availabilityLabel = (value: string | null) =>
  ({
    available: 'Available',
    limited: 'Limited',
    busy: 'Busy',
    unavailable: 'Unavailable',
  })[value ?? ''] ?? 'Availability unknown';
const proposalStatus = (status: IndependentDashboardProposal['status']) =>
  ({
    draft: 'Draft',
    submitted: 'Submitted',
    accepted: 'Accepted',
    rejected: 'Rejected',
    expired: 'Expired',
  })[status] ?? status;
const Badge = ({
  children,
  tone = 'slate',
}: {
  children: ReactNode;
  tone?: 'slate' | 'green' | 'amber';
}) => (
  <span
    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone === 'green' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200' : tone === 'amber' ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}
  >
    {children}
  </span>
);
const Empty = ({ children }: { children: ReactNode }) => (
  <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-500 dark:bg-slate-800 dark:text-slate-300">
    {children === 'No project requests yet.'
      ? 'No available project requests.'
      : children}
  </p>
);
const Section = ({
  title,
  label,
  path,
  children,
}: {
  title: string;
  label: string;
  path: string;
  children: ReactNode;
}) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-bold text-[#10243e] dark:text-white">{title}</h2>
      <Link
        to={path}
        aria-label={label}
        className="text-sm font-semibold text-[#9b7007] hover:text-[#725000]"
      >
        View all
      </Link>
    </div>
    {children}
  </section>
);
const DashboardSkeleton = () => (
  <div aria-busy="true" aria-label="Loading dashboard" className="space-y-6">
    <div className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="h-36 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
        />
      ))}
    </div>
    <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
      <div className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      <div className="space-y-6">
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-36 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
      </div>
    </div>
  </div>
);

export const IndependentDashboard = () => {
  const { user } = useAuth();
  const { data, error, load } =
    useData<IndependentDashboardResponse>('/dashboard');
  if (!data)
    return error ? (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Unable to load your dashboard.
        </p>
        <button
          type="button"
          onClick={load}
          className="mt-3 rounded-lg bg-[#10243e] px-3 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    ) : (
      <DashboardSkeleton />
    );
  const { metrics, profile, currency } = data;
  const primaryPath = profile.can_submit_proposals
    ? '/engineer/independent/requests'
    : '/engineer/independent/verification';
  const primaryLabel = profile.can_submit_proposals
    ? 'Browse Project Requests'
    : 'Complete Verification';
  const cards = [
    {
      label: 'Contracted Value',
      value: money(metrics.contracted_value, currency),
      helper: 'Pending, active, and completed contracts',
      icon: WalletCards,
    },
    {
      label: 'Active Projects',
      value: String(metrics.active_projects),
      helper: 'Projects in progress',
      icon: BriefcaseBusiness,
    },
    {
      label: 'Available Requests',
      value: String(metrics.available_requests),
      helper: 'Project requests available to review',
      icon: FileText,
    },
    {
      label: 'Average Rating',
      value: metrics.average_rating.toFixed(2),
      helper: metrics.ratings_count
        ? `${metrics.ratings_count} rating${metrics.ratings_count === 1 ? '' : 's'} received`
        : 'No ratings yet',
      icon: Star,
    },
  ];
  const initial = (user?.name ?? 'Engineer').slice(0, 1).toUpperCase();
  return (
    <Page
      title={`Good morning, ${user?.name ?? 'Engineer'}`}
      subtitle="A live overview of your projects, proposals, clients, and professional activity."
    >
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#ead7a0] bg-[#fffaf0] p-5 dark:border-amber-700/50 dark:bg-amber-950/20 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-bold text-[#10243e] dark:text-white">
            ENGINEER WORKSPACE
          </h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <Badge tone={profile.can_submit_proposals ? 'green' : 'amber'}>
              {verificationLabel(
                profile.verification_status,
                profile.can_submit_proposals,
              )}
            </Badge>
            <Badge>{availabilityLabel(profile.availability)}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="grid size-9 place-items-center rounded-full bg-[#10243e] text-sm font-bold text-[#ffd36a] dark:bg-slate-800">
              {initial}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#10243e] dark:text-white">
                {user?.name}
              </p>
              <p className="text-[11px] font-bold tracking-wide text-[#9b7007]">
                INDEPENDENT ENGINEER
              </p>
            </div>
          </div>
          <Link
            to={primaryPath}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a3558]"
          >
            {primaryLabel} <ArrowRight size={16} />
          </Link>
        </div>
      </div>
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, helper, icon: Icon }) => (
          <article
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <Icon className="h-5 w-5 text-[#b4872c]" />
            <p className="mt-4 text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold text-[#10243e] dark:text-white">
              {value}
            </p>
            <p className="mt-1 text-xs text-slate-500">{helper}</p>
          </article>
        ))}
      </section>
      <section className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Section
          title="Active Projects"
          label="View all active projects"
          path="/engineer/independent/projects"
        >
          {data.projects.length ? (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {data.projects.map((project) => (
                <article key={project.id} className="py-4 first:pt-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-[#10243e] dark:text-white">
                        {project.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-500">
                        {project.client?.name ?? 'Client'} ·{' '}
                        <span className="capitalize">{project.status}</span>
                      </p>
                    </div>
                    <Link
                      to={`/engineer/independent/projects/${project.id}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#9b7007]"
                    >
                      View project <ArrowRight size={15} />
                    </Link>
                  </div>
                  {project.progress !== null &&
                  project.progress !== undefined ? (
                    <>
                      <div
                        role="progressbar"
                        aria-label={`${project.title} progress`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.max(
                          0,
                          Math.min(100, project.progress),
                        )}
                        className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                      >
                        <div
                          className="h-full bg-[#d4a63f]"
                          style={{
                            width: `${Math.max(0, Math.min(100, project.progress))}%`,
                          }}
                        />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {project.progress}% complete
                        {project.ends_at
                          ? ` · Planned end ${date(project.ends_at)}`
                          : ''}
                      </p>
                    </>
                  ) : project.ends_at ? (
                    <p className="mt-3 text-xs text-slate-500">
                      Planned end {date(project.ends_at)}
                    </p>
                  ) : null}
                </article>
              ))}
            </div>
          ) : (
            <Empty>
              No active projects yet. When one of your proposals is accepted and
              the project starts, it will appear here.
            </Empty>
          )}
        </Section>
        <div className="space-y-6">
          <Section
            title="Available Project Requests"
            label="View all project requests"
            path="/engineer/independent/requests"
          >
            {data.requests.length ? (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {data.requests.map((request) => (
                  <article key={request.id} className="py-4 first:pt-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-[#10243e] dark:text-white">
                          {request.title}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {request.category?.name ?? 'Project request'} ·{' '}
                          {request.client?.name ?? 'Client'}
                        </p>
                      </div>
                      <Link
                        to={`/engineer/independent/requests/${request.id}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-[#9b7007]"
                      >
                        View request <ArrowRight size={15} />
                      </Link>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {request.target_execution_date
                        ? `Target date ${date(request.target_execution_date)}`
                        : 'Target date not specified'}
                      {request.budget
                        ? ` · Budget ${money(request.budget, currency)}`
                        : ''}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <Empty>
                No available project requests. New marketplace opportunities
                will appear here when available.
              </Empty>
            )}
          </Section>
          <Section
            title="Recent Proposals"
            label="View all proposals"
            path="/engineer/independent/proposals"
          >
            {data.proposals.length ? (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {data.proposals.map((proposal) => (
                  <article key={proposal.id} className="py-4 first:pt-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-[#10243e] dark:text-white">
                          {proposal.request?.title ?? 'Project request'}
                        </h3>
                        <div className="mt-1">
                          <Badge
                            tone={
                              proposal.status === 'accepted'
                                ? 'green'
                                : proposal.status === 'rejected' ||
                                    proposal.status === 'expired'
                                  ? 'amber'
                                  : 'slate'
                            }
                          >
                            {proposalStatus(proposal.status)}
                          </Badge>
                        </div>
                      </div>
                      <Link
                        to={`/engineer/independent/proposals/${proposal.id}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-[#9b7007]"
                      >
                        View proposal <ArrowRight size={15} />
                      </Link>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      {money(proposal.amount, currency)}
                      {proposal.created_at
                        ? ` · Created ${date(proposal.created_at)}`
                        : ''}
                      {proposal.valid_until
                        ? ` · Valid until ${date(proposal.valid_until)}`
                        : ''}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <Empty>
                No proposals submitted yet.
                {profile.can_submit_proposals
                  ? ' Browse available Project Requests to prepare your first proposal.'
                  : ''}
              </Empty>
            )}
          </Section>
        </div>
      </section>
    </Page>
  );
};

const GenericPreviewList = ({
  title,
  empty,
  rows,
  path,
}: {
  title: string;
  empty: string;
  rows: Row[];
  path: string;
}) => (
  <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <h2 className="font-bold text-[#10243e] dark:text-white">{title}</h2>
    {rows.length ? (
      <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
        {rows.map((row) => (
          <article
            key={String(row.id)}
            className="flex flex-wrap items-center justify-between gap-3 py-4"
          >
            <div>
              <h3 className="font-semibold text-[#10243e] dark:text-white">
                {titleOf(row)}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {String(
                  row.request_state ?? row.status ?? row.type ?? 'Available',
                )}
              </p>
            </div>
            <Link
              to={`${path}/${row.id}`}
              className="text-sm font-semibold text-[#9b7007]"
            >
              View
            </Link>
          </article>
        ))}
      </div>
    ) : (
      <Empty>{empty}</Empty>
    )}
  </section>
);
export const IndependentCollection = ({
  kind,
  title,
}: {
  kind: string;
  title: string;
}) => {
  const [page, setPage] = useState(1);
  const paginated =
    kind === 'requests' ||
    kind === 'proposals' ||
    kind === 'projects' ||
    kind === 'clients' ||
    kind === 'documents';
  const { data, error, load } = useData<Row>(
    `/${kind}${paginated ? `?page=${page}` : ''}`,
  );
  if (!data)
    return (
      <State
        error={error}
        retry={load}
        errorMessage={
          kind === 'documents'
            ? 'Unable to load documents.'
            : 'We couldn’t load this workspace section.'
        }
      />
    );
  const key = kind === 'portfolio' ? 'portfolios' : kind;
  const rows = list(data, key);
  const envelope = data[key] as
    { current_page?: number; last_page?: number } | undefined;
  const heading = kind === 'requests' ? 'Available Project Requests' : title;
  const empty =
    kind === 'requests'
      ? 'No available project requests.'
      : kind === 'documents'
        ? 'No documents uploaded yet.'
        : kind === 'projects'
          ? 'No projects yet. Projects will appear here when one of your proposals is accepted.'
          : kind === 'proposals'
            ? 'No proposals submitted yet.'
            : kind === 'clients'
              ? 'No clients yet. Clients will appear here after you begin working on accepted projects.'
              : `No ${title.toLowerCase()} yet.`;

  return (
    <Page
      title={heading}
      subtitle={
        kind === 'proposals'
          ? 'Create proposals that reflect each project’s actual requirements.'
          : undefined
      }
    >
      <GenericPreviewList
        title={heading}
        empty={empty}
        rows={rows}
        path={`/engineer/independent/${kind}`}
      />
      {paginated && (envelope?.last_page ?? 1) > 1 && (
        <nav
          aria-label={`${heading} pagination`}
          className="mt-5 flex items-center justify-end gap-3"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
          >
            Previous
          </button>
          <span className="text-sm text-slate-500">
            Page {envelope?.current_page ?? page} of {envelope?.last_page}
          </span>
          <button
            type="button"
            disabled={page >= (envelope?.last_page ?? 1)}
            onClick={() => setPage(page + 1)}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
          >
            Next
          </button>
        </nav>
      )}
    </Page>
  );
};
export const IndependentDetail = ({
  kind,
  title,
}: {
  kind: string;
  title: string;
}) => {
  const { id } = useParams();
  const { data, error, load } = useData<Row>(`/${kind}/${id}`);
  if (!data)
    return (
      <State
        error={error}
        retry={load}
        errorMessage={
          kind === 'documents'
            ? 'Unable to load documents.'
            : 'We couldn’t load this workspace section.'
        }
      />
    );
  const row = (data[kind === 'requests' ? 'request' : kind.slice(0, -1)] ??
    data) as Row;
  const description =
    kind === 'clients'
      ? [row.company_name, row.location].filter(Boolean).join(' · ') ||
        'Contracted client relationship.'
      : String(
          row.description ?? row.summary ?? 'Authorized workspace resource.',
        );
  return (
    <Page title={title}>
      <section className="rounded-2xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold text-[#10243e] dark:text-white">
          {titleOf(row)}
        </h2>
        <p className="mt-3 whitespace-pre-wrap text-slate-600 dark:text-slate-300">
          {description}
        </p>
      </section>
    </Page>
  );
};
export const IndependentProfile = () => {
  const { data, error, load } = useData<IndependentProfileResponse>('/profile');
  if (!data) return <State error={error} retry={load} />;
  const { professional } = data;
  return (
    <Page
      title="Professional Profile"
      subtitle="Your client-facing professional identity."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void independentMutation('/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(
              Object.fromEntries(new FormData(event.currentTarget)),
            ),
          });
        }}
        className="grid max-w-3xl gap-4 rounded-2xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-2"
      >
        <label className="grid gap-1 text-sm font-medium">
          Professional title
          <input
            name="headline"
            defaultValue={professional.headline ?? ''}
            className="rounded-lg border p-2"
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Availability
          <select
            name="availability"
            defaultValue={professional.availability}
            className="rounded-lg border p-2"
          >
            <option value="available">Available</option>
            <option value="limited">Limited</option>
            <option value="busy">Busy</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium md:col-span-2">
          Biography
          <textarea
            name="bio"
            defaultValue={professional.bio ?? ''}
            className="min-h-32 rounded-lg border p-2"
          />
        </label>
        <button className="w-fit rounded-lg bg-[#10243e] px-4 py-2 text-sm font-semibold text-white">
          Save Profile
        </button>
      </form>
    </Page>
  );
};
export const IndependentReviews = () => {
  const { data, error, load } =
    useData<IndependentDashboardResponse>('/dashboard');
  if (!data) return <State error={error} retry={load} />;
  const metrics = data.metrics;
  return (
    <Page
      title="Ratings"
      subtitle="Ratings associated with your professional profile."
    >
      <section className="max-w-2xl rounded-2xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <Star className="text-[#b4872c]" />
          <div>
            <p className="text-2xl font-bold text-[#10243e] dark:text-white">
              {metrics.average_rating.toFixed(2)}
            </p>
            <p className="text-sm text-slate-500">
              Average rating from {metrics.ratings_count} ratings
            </p>
          </div>
        </div>
        <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-800">
          {metrics.ratings_count
            ? 'Individual rating details will be available in this workspace when rating history is enabled.'
            : 'No ratings received yet.'}
        </p>
      </section>
    </Page>
  );
};
