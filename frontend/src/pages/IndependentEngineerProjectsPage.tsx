import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Pencil, Search } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { OfficeApiError } from '@/lib/office-api';
import {
  formatIndependentProjectDate as date,
  independentProjectStatusLabel as human,
  independentProjectStatusTone as tone,
} from '@/lib/independent-project-presentation';
import {
  getIndependentProject,
  getIndependentProjects,
  updateIndependentProjectProgress,
  updateIndependentProjectStatus,
} from '@/lib/independent-projects-api';
import type {
  IndependentProjectDetail,
  IndependentProjectDetailResponse,
  IndependentProjectListItem,
  IndependentProjectStatus,
  IndependentProjectsListResponse,
} from '@/types/independent-projects';

const card =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';
const input =
  'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#b4872c] focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const statuses: Array<{ value: IndependentProjectStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];
const money = (value: string, currency: string) =>
  `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;
const Status = ({ value }: { value: IndependentProjectStatus }) => (
  <span
    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone(value)}`}
  >
    {human(value)}
  </span>
);
const Progress = ({ value }: { value: number }) => {
  const safe = Math.max(0, Math.min(100, value));
  return (
    <div className="min-w-24">
      <div className="flex justify-between text-xs">
        <span>{safe}%</span>
        <span className="sr-only">Project progress</span>
      </div>
      <div
        className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safe}
        aria-label={`Project progress ${safe}%`}
      >
        <div
          className="h-full rounded-full bg-[#b4872c]"
          style={{ width: `${safe}%` }}
        />
      </div>
    </div>
  );
};
const Skeleton = () => (
  <div aria-label="Loading projects" aria-busy="true" className="space-y-5">
    <div className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
    {Array.from({ length: 5 }, (_, i) => (
      <div
        key={i}
        className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
      />
    ))}
  </div>
);
const ErrorState = ({ text, retry }: { text: string; retry: () => void }) => (
  <section role="alert" className={card}>
    <p className="font-semibold text-[#10243e] dark:text-white">{text}</p>
    <button
      type="button"
      onClick={retry}
      className="mt-4 rounded-xl bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white"
    >
      Retry
    </button>
  </section>
);

export const IndependentEngineerProjectsPage = () => {
  const [data, setData] = useState<IndependentProjectsListResponse>();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [status, setStatus] = useState<IndependentProjectStatus>();
  const [page, setPage] = useState(1);
  const [error, setError] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  const load = useCallback(() => {
    setError(false);
    void getIndependentProjects({ page, search: debouncedSearch, status })
      .then(setData)
      .catch(() => setError(true));
  }, [page, debouncedSearch, status]);
  useEffect(() => {
    load();
  }, [load]);
  if (!data)
    return error ? (
      <ErrorState text="Unable to load projects." retry={load} />
    ) : (
      <Skeleton />
    );
  const filtered = Boolean(debouncedSearch || status);
  const { projects } = data;
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a87609]">
          Engineer Workspace
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#10243e] dark:text-white">
          Projects
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Manage projects created from your accepted proposals and track
          delivery progress.
        </p>
      </header>
      <section className={`${card} grid gap-4 lg:grid-cols-[1fr_14rem]`}>
        <label className="relative block">
          <span className="sr-only">Search projects or clients</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-4 size-4 text-slate-400"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${input} mt-0 pl-9`}
            placeholder="Search projects or clients"
          />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Status
          <select
            value={status ?? ''}
            onChange={(e) => {
              setStatus(
                (e.target.value || undefined) as
                  IndependentProjectStatus | undefined,
              );
              setPage(1);
            }}
            className={input}
          >
            <option value="">All</option>
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </section>
      {projects.data.length ? (
        <ProjectList projects={projects.data} />
      ) : (
        <section className={`${card} border-dashed py-12 text-center`}>
          <h2 className="text-lg font-bold text-[#10243e] dark:text-white">
            {filtered ? 'No projects match your filters.' : 'No projects yet.'}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
            {filtered
              ? 'Try adjusting your search or status filter.'
              : 'Projects will appear here when one of your proposals is accepted.'}
          </p>
        </section>
      )}
      {projects.last_page > 1 && (
        <nav
          aria-label="Projects pagination"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-slate-500">
            {projects.total} total projects
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50 dark:border-slate-700"
            >
              Previous
            </button>
            <span className="text-sm text-slate-500">
              Page {projects.current_page} of {projects.last_page}
            </span>
            <button
              type="button"
              disabled={page >= projects.last_page}
              onClick={() => setPage(page + 1)}
              className="rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50 dark:border-slate-700"
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};

const ProjectList = ({
  projects,
}: {
  projects: IndependentProjectListItem[];
}) => (
  <section className={`${card} overflow-hidden p-0`} aria-label="Projects list">
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800">
          <tr>
            {[
              'Project',
              'Client',
              'Category',
              'Status',
              'Progress',
              'Planned End',
              'Updated',
              '',
            ].map((title) => (
              <th key={title} className="px-5 py-4">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {projects.map((project) => (
            <tr key={project.id}>
              <td className="px-5 py-4 font-semibold text-[#10243e] dark:text-white">
                {project.title}
              </td>
              <td className="px-5 py-4">
                {project.client?.name ?? 'Not specified'}
              </td>
              <td className="px-5 py-4">
                {project.category?.name ?? 'Not specified'}
              </td>
              <td className="px-5 py-4">
                <Status value={project.status} />
              </td>
              <td className="px-5 py-4">
                <Progress value={project.progress} />
              </td>
              <td className="px-5 py-4">{date(project.ends_at)}</td>
              <td className="px-5 py-4">{date(project.updated_at)}</td>
              <td className="px-5 py-4 text-right">
                <Link
                  to={`/engineer/independent/projects/${project.id}`}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-[#10243e] dark:border-slate-700 dark:text-white"
                >
                  Open Project
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="space-y-3 p-4 md:hidden">
      {projects.map((project) => (
        <article
          key={project.id}
          className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
        >
          <div className="flex justify-between gap-3">
            <h2 className="font-semibold text-[#10243e] dark:text-white">
              {project.title}
            </h2>
            <Status value={project.status} />
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {project.client?.name ?? 'Not specified'} ·{' '}
            {project.category?.name ?? 'Not specified'}
          </p>
          <div className="mt-4">
            <Progress value={project.progress} />
          </div>
          <p className="mt-3 text-sm text-slate-500">
            Planned End: {date(project.ends_at)}
          </p>
          <Link
            to={`/engineer/independent/projects/${project.id}`}
            className="mt-4 inline-flex w-full justify-center rounded-xl bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Open Project
          </Link>
        </article>
      ))}
    </div>
  </section>
);

export const IndependentEngineerProjectDetailPage = () => {
  const { projectId } = useParams();
  const [data, setData] = useState<IndependentProjectDetailResponse>();
  const [error, setError] = useState<'load' | 'not-found' | null>(null);
  const [transition, setTransition] = useState<IndependentProjectStatus>();
  const [progressOpen, setProgressOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    if (!projectId) return;
    setError(null);
    void getIndependentProject(Number(projectId))
      .then(setData)
      .catch((reason: OfficeApiError) =>
        setError(reason?.status === 404 ? 'not-found' : 'load'),
      );
  }, [projectId]);
  useEffect(() => {
    load();
  }, [load]);
  if (!data)
    return error ? (
      <ErrorState
        text={
          error === 'not-found'
            ? 'Project not found.'
            : 'Unable to load project.'
        }
        retry={load}
      />
    ) : (
      <Skeleton />
    );
  const { project, currency, recent_activity } = data;
  const canProgress =
    project.status === 'active' || project.status === 'on_hold';
  const transitionLabels: Record<IndependentProjectStatus, string> = {
    draft: 'Draft',
    pending: 'Pending',
    active: project.status === 'on_hold' ? 'Resume Project' : 'Start Project',
    on_hold: 'Put On Hold',
    completed: 'Complete Project',
    cancelled: 'Cancel Project',
  };
  const confirmTransition = async () => {
    if (!transition) return;
    const destructive = transition === 'cancelled';
    if (
      !window.confirm(
        destructive
          ? 'Cancel this project? Historical Project, Proposal, and Contract records will remain.'
          : transition === 'completed'
            ? 'Complete this project? Project progress will become 100%.'
            : `${transitionLabels[transition]}?`,
      )
    )
      return;
    try {
      await updateIndependentProjectStatus(project.id, transition);
      setNotice('Project status updated successfully.');
      load();
    } catch {
      setNotice(
        'This project state has changed. The latest information has been loaded.',
      );
      load();
    } finally {
      setTransition(undefined);
    }
  };
  return (
    <div className="space-y-6">
      <Link
        to="/engineer/independent/projects"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#9b7007]"
      >
        <ArrowLeft size={16} />
        Back to Projects
      </Link>
      <header className={card}>
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a87609]">
              Project
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[#10243e] dark:text-white">
              {project.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Status value={project.status} />
              <span className="text-sm text-slate-500">
                Updated {date(project.updated_at)}
              </span>
            </div>
          </div>
          <div className="min-w-48">
            <Progress value={project.progress} />
          </div>
        </div>
      </header>
      {notice && (
        <p
          role="status"
          className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
        >
          {notice}
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,.8fr)]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Project Overview
            </h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">
              {project.description || 'No project description provided.'}
            </p>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500">Start Date</dt>
                <dd>{date(project.starts_at)}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Planned End</dt>
                <dd>{date(project.ends_at)}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Category</dt>
                <dd>{project.category?.name ?? 'Not specified'}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Client</dt>
                <dd>{project.client?.name ?? 'Not specified'}</dd>
              </div>
            </dl>
          </section>
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Recent Activity
            </h2>
            {recent_activity.length ? (
              <ol className="mt-4 space-y-4">
                {recent_activity.map((item) => (
                  <li
                    key={item.id}
                    className="border-l-2 border-[#d7b34c] pl-4"
                  >
                    <p className="font-medium">{human(item.type)}</p>
                    <p className="text-xs text-slate-500">
                      {item.actor?.name ?? 'System'} · {date(item.occurred_at)}
                    </p>
                    {item.note && (
                      <p className="mt-1 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
                        {item.note}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                No project activity recorded yet.
              </p>
            )}
          </section>
        </div>
        <aside className="space-y-6">
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Lifecycle
            </h2>
            {project.allowed_transitions.length ? (
              <div className="mt-4 space-y-3">
                {project.allowed_transitions.map((target) => (
                  <button
                    key={target}
                    type="button"
                    onClick={() => setTransition(target)}
                    className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold ${target === 'cancelled' ? 'border border-rose-300 text-rose-700 dark:border-rose-800 dark:text-rose-300' : 'bg-[#10243e] text-white'}`}
                  >
                    {transitionLabels[target]}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                This project is in a terminal state.
              </p>
            )}
          </section>
          {canProgress && (
            <section className={card}>
              <h2 className="font-bold text-[#10243e] dark:text-white">
                Project Progress
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Current Progress: {project.progress}%
              </p>
              <button
                type="button"
                onClick={() => setProgressOpen(true)}
                className="mt-4 inline-flex w-full justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold dark:border-slate-700"
              >
                <Pencil size={16} />
                Update Progress
              </button>
            </section>
          )}
          <Summary project={project} currency={currency} />
        </aside>
      </div>
      {transition && (
        <TransitionDialog
          target={transition}
          label={transitionLabels[transition]}
          onClose={() => setTransition(undefined)}
          onConfirm={confirmTransition}
        />
      )}
      {progressOpen && (
        <ProgressDialog
          project={project}
          onClose={() => setProgressOpen(false)}
          onSaved={(message) => {
            setProgressOpen(false);
            setNotice(message);
            load();
          }}
        />
      )}
    </div>
  );
};

const Summary = ({
  project,
  currency,
}: {
  project: IndependentProjectDetail;
  currency: string;
}) => (
  <>
    <section className={card}>
      <h2 className="font-bold text-[#10243e] dark:text-white">
        Original Project Request
      </h2>
      {project.request ? (
        <>
          <p className="mt-3 font-semibold">{project.request.title}</p>
          <Link
            to={`/engineer/independent/requests/${project.request.id}`}
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#9b7007]"
          >
            Open Request <ArrowRight size={15} />
          </Link>
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Not available</p>
      )}
    </section>
    <section className={card}>
      <h2 className="font-bold text-[#10243e] dark:text-white">
        Accepted Proposal
      </h2>
      {project.proposal ? (
        <>
          <dl className="mt-3 space-y-2 text-sm">
            <div>
              <dt className="text-slate-500">Proposal Amount</dt>
              <dd className="font-semibold">
                {money(project.proposal.amount, currency)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Estimated Timeline</dt>
              <dd>{project.proposal.timeline_days} days</dd>
            </div>
            <div>
              <dt className="text-slate-500">Valid Until</dt>
              <dd>{date(project.proposal.valid_until)}</dd>
            </div>
          </dl>
          <Link
            to={`/engineer/independent/proposals/${project.proposal.id}`}
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#9b7007]"
          >
            Open Proposal <ArrowRight size={15} />
          </Link>
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Not available</p>
      )}
    </section>
    <section className={card}>
      <h2 className="font-bold text-[#10243e] dark:text-white">Contract</h2>
      {project.contract ? (
        <dl className="mt-3 space-y-2 text-sm">
          <div>
            <dt className="text-slate-500">Contract Status</dt>
            <dd>{human(project.contract.status)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Contract Value</dt>
            <dd className="font-semibold">
              {money(project.contract.total_amount, currency)}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Not available</p>
      )}
    </section>
  </>
);
const TransitionDialog = ({
  target,
  label,
  onClose,
  onConfirm,
}: {
  target: IndependentProjectStatus;
  label: string;
  onClose: () => void;
  onConfirm: () => void;
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="project-transition-title"
    className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4"
  >
    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
      <h2
        id="project-transition-title"
        className="text-xl font-bold text-[#10243e] dark:text-white"
      >
        {label}?
      </h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {target === 'completed'
          ? 'Project progress will become 100%.'
          : target === 'cancelled'
            ? 'Historical Project, Proposal, and Contract records will remain.'
            : 'The project will be updated using BONYAN’s delivery lifecycle.'}
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border px-4 py-2 text-sm font-semibold dark:border-slate-700"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-xl px-4 py-2 text-sm font-semibold text-white ${target === 'cancelled' ? 'bg-rose-700' : 'bg-[#10243e]'}`}
        >
          Confirm
        </button>
      </div>
    </div>
  </div>
);
const ProgressDialog = ({
  project,
  onClose,
  onSaved,
}: {
  project: IndependentProjectDetail;
  onClose: () => void;
  onSaved: (message: string) => void;
}) => {
  const [progress, setProgress] = useState(String(project.progress));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    const number = Number(progress);
    if (!Number.isInteger(number) || number < 0 || number > 100)
      return setError('Progress must be a whole number between 0 and 100.');
    if (note.length > 2000)
      return setError('Progress Note must be 2000 characters or fewer.');
    setSaving(true);
    try {
      await updateIndependentProjectProgress(project.id, {
        progress: number,
        note: note.trim() || null,
      });
      onSaved('Project progress updated.');
    } catch (reason) {
      if (
        reason instanceof OfficeApiError &&
        (reason.status === 409 || reason.status === 422)
      )
        setError(
          'This project state has changed. The latest information will be loaded.',
        );
      else setError('Unable to update project progress.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-dialog-title"
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
        <h2
          id="progress-dialog-title"
          className="text-xl font-bold text-[#10243e] dark:text-white"
        >
          Update Progress
        </h2>
        <label className="mt-5 block text-sm font-medium">
          Progress
          <input
            aria-label="Progress"
            value={progress}
            onChange={(e) => setProgress(e.target.value)}
            type="number"
            min="0"
            max="100"
            className={input}
          />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Progress Note (optional)
          <textarea
            aria-label="Progress Note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={2000}
            className={`${input} min-h-28`}
          />
        </label>
        <p className="mt-2 text-xs text-slate-500">
          100% progress does not automatically complete the project.
        </p>
        {error && (
          <p
            role="alert"
            className="mt-3 text-sm text-rose-700 dark:text-rose-300"
          >
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border px-4 py-2 text-sm font-semibold dark:border-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void submit()}
            className="rounded-xl bg-[#10243e] px-4 py-2 text-sm font-semibold text-white"
          >
            {saving ? 'Saving…' : 'Save Progress'}
          </button>
        </div>
      </div>
    </div>
  );
};
