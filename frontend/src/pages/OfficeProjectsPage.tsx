import {
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useState,
} from 'react';
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  Landmark,
  Search,
  UsersRound,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, Modal } from '@/components/ui';
import { OfficeApiError, officeApi } from '@/lib/office-api';
import {
  formatOfficeMoney,
} from '@/lib/office-financial-api';
import {
  assignOfficeProjectEngineer,
  getOfficeProject,
  listOfficeProjects,
  transitionOfficeProjectStatus,
  type OfficeProjectAssignment,
  type OfficeProjectDetail,
  type OfficeProjectListItem,
  type OfficeProjectStatus,
  type Pagination,
  unassignOfficeProjectEngineer,
} from '@/lib/office-projects-api';

const statuses: OfficeProjectStatus[] = [
  'draft',
  'pending',
  'active',
  'on_hold',
  'completed',
  'cancelled',
];
const humanize = (value: string | null | undefined) =>
  value
    ? value
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : 'Not set';
const formatDate = (value: string | null | undefined) =>
  value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(value),
      )
    : 'Not set';
const clampProgress = (value: number) =>
  Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
const mutableProject = (status: string) =>
  !['completed', 'cancelled'].includes(status);
const transitionLabels: Partial<Record<OfficeProjectStatus, string>> = {
  active: 'Start Project',
  on_hold: 'Put On Hold',
  completed: 'Complete Project',
  cancelled: 'Cancel Project',
};
const transitionLabel = (status: OfficeProjectStatus) =>
  transitionLabels[status] ?? humanize(status);
const transitionDescriptions: Partial<Record<OfficeProjectStatus, string>> = {
  active:
    'This project will move to Active status. Planned dates and history will be preserved.',
  on_hold:
    'Project progress, assignments, payments, and history will be preserved.',
  completed:
    'The project will be marked Completed and progress will be set to 100%. Assignments and financial history will be preserved.',
  cancelled:
    'New Engineer assignments and manual payment records will be blocked. Historical project and payment records will be preserved. This cannot be reversed in V1.',
};
const transitionDescription = (status: OfficeProjectStatus) =>
  transitionDescriptions[status] ?? 'This project status will be updated.';

export const OfficeProjectsPage = () => {
  const [data, setData] = useState<Pagination<OfficeProjectListItem> | null>(
    null,
  );
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<OfficeProjectStatus | 'all'>('all');
  const [page, setPage] = useState(1);
  const [currency, setCurrency] = useState('DZD');
  const load = useCallback(async () => {
    setError(false);
    setData(null);
    try {
      const response = await listOfficeProjects({
            page,
            search: query,
            status: status === 'all' ? undefined : status,
          });
      setCurrency(response.currency);
      setData(response.projects);
    } catch {
      setError(true);
    }
  }, [page, query, status]);
  useEffect(() => {
    void load();
  }, [load]);
  const setSearch = (value: string) => {
    setQuery(value);
    setPage(1);
  };
  const setFilter = (value: OfficeProjectStatus | 'all') => {
    setStatus(value);
    setPage(1);
  };

  if (!data && !error) return <ProjectsLoading />;
  if (!data) return <ProjectsError retry={() => void load()} />;
  const filtered = Boolean(query || status !== 'all');
  return (
    <div className="space-y-6 pb-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
          Office workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-slate-100">
          Projects
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Manage your office projects, teams, progress, contracts, and delivery
          information.
        </p>
      </header>
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-lg font-bold text-[#14213d] dark:text-white">
              Office Projects
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Projects created after a Client accepts your Office quotation.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="relative">
              <span className="sr-only">Search projects or clients</span>
              <Search
                aria-hidden="true"
                size={16}
                className="pointer-events-none absolute left-3 top-3 text-slate-400"
              />
              <input
                value={query}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search projects or clients"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#b4872c] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label>
              <span className="sr-only">Project status</span>
              <select
                aria-label="Project status"
                value={status}
                onChange={(event) =>
                  setFilter(event.target.value as OfficeProjectStatus | 'all')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="all">All Projects</option>
                {statuses.map((item) => (
                  <option key={item} value={item}>
                    {humanize(item)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {error ? <ProjectsError compact retry={() => void load()} /> : null}
        <ProjectList
          projects={data.data}
          currency={currency}
          filtered={filtered}
          onClear={() => {
            setQuery('');
            setFilter('all');
          }}
        />
        <PaginationControls data={data} page={page} setPage={setPage} />
      </section>
    </div>
  );
};

const ProjectList = ({
  projects,
  currency,
  filtered,
  onClear,
}: {
  projects: OfficeProjectListItem[];
  currency: string;
  filtered: boolean;
  onClear: () => void;
}) => {
  if (!projects.length)
    return (
      <div className="mt-6 rounded-xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-700">
        <BriefcaseBusiness
          className="mx-auto text-[#b4872c]"
          aria-hidden="true"
        />
        <h3 className="mt-3 font-bold text-[#14213d] dark:text-white">
          {filtered ? 'No projects match your filters' : 'No projects yet'}
        </h3>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-300">
          {filtered
            ? 'Try a different project name, client, or status.'
            : 'Projects will appear here after a client accepts your office quotation and a contract is created.'}
        </p>
        {filtered ? (
          <Button className="mt-4" variant="outline" onClick={onClear}>
            Clear filters
          </Button>
        ) : (
          <Link
            to="/office/project-requests"
            className="mt-5 inline-flex rounded-xl bg-[#10243e] px-5 py-3 text-sm font-semibold text-white"
          >
            View Project Requests
          </Link>
        )}
      </div>
    );
  return (
    <>
      <div className="mt-5 hidden overflow-x-auto lg:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700">
            <tr>
              <th className="px-3 py-3">Project</th>
              <th className="px-3 py-3">Client</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Progress</th>
              <th className="px-3 py-3">Team</th>
              <th className="px-3 py-3">Planned End</th>
              <th className="px-3 py-3">Contract Value</th>
              <th className="px-3 py-3">Outstanding</th>
              <th className="px-3 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <ProjectTableRow key={project.id} project={project} currency={currency} />
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-5 grid gap-3 lg:hidden">
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} currency={currency} />
        ))}
      </div>
    </>
  );
};
const ProjectTableRow = ({ project, currency }: { project: OfficeProjectListItem; currency: string }) => (
  <tr className="border-b border-slate-100 last:border-0 dark:border-slate-800">
    <td className="px-3 py-4">
      <p className="font-semibold text-[#14213d] dark:text-white">
        {project.title}
      </p>
      <p className="mt-1 text-xs text-slate-500">
        {project.category?.name || 'Uncategorised'}
      </p>
    </td>
    <td className="px-3 py-4 text-slate-700 dark:text-slate-200">
      {project.client?.name || 'Not available'}
    </td>
    <td className="px-3 py-4">
      <StatusBadge value={project.status} />
    </td>
    <td className="min-w-32 px-3 py-4">
      <Progress value={project.progress} />
    </td>
    <td className="px-3 py-4">
      {project.assigned_engineers_count}{' '}
      {project.assigned_engineers_count === 1 ? 'Engineer' : 'Engineers'}
    </td>
    <td className="px-3 py-4">{formatDate(project.ends_at)}</td>
    <td className="px-3 py-4 font-medium text-[#14213d] dark:text-white">
      {project.contract
        ? formatOfficeMoney(
            project.contract.total_amount,
            currency,
          )
        : 'Not available'}
    </td>
    <td className="px-3 py-4 font-semibold">
      {project.financial
        ? formatOfficeMoney(
            project.financial.outstanding_amount,
            currency,
          )
        : 'Not available'}
    </td>
    <td className="px-3 py-4 text-right">
      <Link
        to={`/office/projects/${project.id}`}
        className="inline-flex rounded-lg border border-slate-300 px-3 py-2 font-semibold text-[#14213d] hover:bg-slate-50 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
      >
        View Details
      </Link>
    </td>
  </tr>
);
const ProjectCard = ({ project, currency }: { project: OfficeProjectListItem; currency: string }) => (
  <article className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h3 className="font-bold text-[#14213d] dark:text-white">
          {project.title}
        </h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {project.category?.name || 'Uncategorised'} ·{' '}
          {project.client?.name || 'Client unavailable'}
        </p>
      </div>
      <StatusBadge value={project.status} />
    </div>
    <div className="mt-4">
      <Progress value={project.progress} />
    </div>
    <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
      <DetailValue
        label="Team"
        value={`${project.assigned_engineers_count} ${project.assigned_engineers_count === 1 ? 'Engineer' : 'Engineers'}`}
      />
      <DetailValue label="Planned End" value={formatDate(project.ends_at)} />
      <DetailValue
        label="Contract Value"
        value={
          project.contract
            ? formatOfficeMoney(
                project.contract.total_amount,
                currency,
              )
            : 'Not available'
        }
      />
      <DetailValue
        label="Outstanding"
        value={
          project.financial
            ? formatOfficeMoney(
                project.financial.outstanding_amount,
                currency,
              )
            : 'Not available'
        }
      />
    </dl>
    <Link
      to={`/office/projects/${project.id}`}
      className="mt-4 inline-flex w-full justify-center rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#14213d] dark:border-slate-700 dark:text-white"
    >
      View Details
    </Link>
  </article>
);

export const OfficeProjectDetailPage = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const id = Number(projectId);
  const [project, setProject] = useState<OfficeProjectDetail | null>(null);
  const [currency, setCurrency] = useState('DZD');
  const [error, setError] = useState<'not_found' | 'failed' | null>(null);
  const [notice, setNotice] = useState('');
  const [assignOpen, setAssignOpen] = useState(false);
  const [engineers, setEngineers] = useState<OfficeEngineerOption[] | null>(
    null,
  );
  const [engineerId, setEngineerId] = useState('');
  const [assignmentRole, setAssignmentRole] = useState('');
  const [assignmentError, setAssignmentError] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [unassigning, setUnassigning] =
    useState<OfficeProjectAssignment | null>(null);
  const [removing, setRemoving] = useState(false);
  const [transitioningTo, setTransitioningTo] =
    useState<OfficeProjectStatus | null>(null);
  const [transitionError, setTransitionError] = useState('');
  const [transitionOpen, setTransitionOpen] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const load = useCallback(async () => {
    if (!Number.isInteger(id) || id < 1) {
      setError('not_found');
      return;
    }
    setError(null);
    setProject(null);
    try {
      const response = await getOfficeProject(id);
      setCurrency(response.currency);
      setProject(response.project);
    } catch (caught) {
      setError(
        caught instanceof OfficeApiError && caught.status === 404
          ? 'not_found'
          : 'failed',
      );
    }
  }, [id]);
  useEffect(() => {
    void load();
  }, [load]);
  const openAssign = () => {
    setAssignOpen(true);
    setEngineerId('');
    setAssignmentRole('');
    setAssignmentError('');
    setEngineers(null);
    void officeApi<{ engineers: Pagination<OfficeEngineerOption> }>(
      '/engineers',
    )
      .then((payload) => setEngineers(payload.engineers.data))
      .catch(() =>
        setAssignmentError(
          'We could not load Office Engineers. Please try again.',
        ),
      );
  };
  const submitAssignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!project || !engineerId) {
      setAssignmentError('Choose an Office Engineer before assigning.');
      return;
    }
    setAssigning(true);
    setAssignmentError('');
    try {
      await assignOfficeProjectEngineer(
        project.id,
        Number(engineerId),
        assignmentRole.trim() || undefined,
      );
      setAssignOpen(false);
      setNotice('Engineer assigned to project successfully.');
      await load();
    } catch (caught) {
      setAssignmentError(
        caught instanceof OfficeApiError && caught.status === 409
          ? 'This engineer is already assigned to the project.'
          : caught instanceof OfficeApiError && caught.status === 422
            ? 'This project is no longer available for assignment.'
            : 'We could not assign this engineer. Please try again.',
      );
    } finally {
      setAssigning(false);
    }
  };
  const confirmUnassign = async () => {
    if (!project || !unassigning) return;
    setRemoving(true);
    try {
      await unassignOfficeProjectEngineer(project.id, unassigning.engineer_id);
      setUnassigning(null);
      setNotice('Engineer unassigned from project.');
      await load();
    } catch (caught) {
      setAssignmentError(
        caught instanceof OfficeApiError && caught.status === 422
          ? 'Historical assignments on completed or cancelled projects cannot be removed.'
          : 'We could not remove this assignment. Please try again.',
      );
    } finally {
      setRemoving(false);
    }
  };
  const confirmTransition = async () => {
    if (!project || !transitioningTo) return;
    setTransitionError('');
    setIsTransitioning(true);
    try {
      await transitionOfficeProjectStatus(project.id, transitioningTo);
      setTransitionOpen(false);
      setNotice(
        `Project ${transitionLabel(transitioningTo).toLowerCase()} successfully.`,
      );
      await load();
    } catch {
      setTransitionError(
        'We could not update this project status. Please try again.',
      );
    } finally {
      setIsTransitioning(false);
    }
  };
  if (!project && !error) return <DetailLoading />;
  if (!project)
    return (
      <ProjectDetailError
        notFound={error === 'not_found'}
        back={() => navigate('/office/projects')}
        retry={() => void load()}
      />
    );
  const canManageAssignments = mutableProject(project.status);
  return (
    <div className="space-y-6 pb-8">
      <Link
        to="/office/projects"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#14213d] hover:underline dark:text-white"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to Projects
      </Link>
      <header className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
            Office workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">
            {project.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-sm text-slate-600 dark:text-slate-300">
              {project.category?.name || 'Uncategorised'}
            </span>
            <StatusBadge value={project.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {project.allowed_transitions.map((target) => (
            <Button
              key={target}
              variant={target === 'cancelled' ? 'danger' : 'outline'}
              onClick={() => {
                setTransitioningTo(target);
                setTransitionError('');
                setTransitionOpen(true);
              }}
            >
              {transitionLabel(target)}
            </Button>
          ))}
          {canManageAssignments ? (
            <Button onClick={openAssign}>
              <UsersRound size={16} aria-hidden="true" />
              Assign Engineer
            </Button>
          ) : null}
          <Link
            to="/office/financial"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-[#14213d] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <Landmark size={16} aria-hidden="true" />
            Financial Details
          </Link>
        </div>
      </header>
      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {notice}
        </p>
      ) : null}
      {transitionError ? (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        >
          {transitionError}
        </p>
      ) : null}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Progress"
          value={`${clampProgress(project.progress)}%`}
        />
        <Metric label="Planned Start" value={formatDate(project.starts_at)} />
        <Metric label="Planned End" value={formatDate(project.ends_at)} />
        <Metric label="Last Updated" value={formatDate(project.updated_at)} />
      </section>
      <section className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <Panel
          title="Overview"
          description="Current delivery information. Project status and progress are read-only for Office Admins."
        >
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
            {project.description || 'Not set'}
          </p>
          <div className="mt-5">
            <Progress value={project.progress} />
          </div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-3">
            <DetailValue
              label="Project Status"
              value={humanize(project.status)}
            />
            <DetailValue
              label="Category"
              value={project.category?.name || 'Not set'}
            />
            <DetailValue label="Project ID" value={`#${project.id}`} />
          </dl>
          <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-700">
            <h3 className="font-semibold text-[#14213d] dark:text-white">
              Work Summary
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Metric
                label="Tasks"
                value={`${project.work_summary.tasks_completed} / ${project.work_summary.tasks_total} completed`}
                compact
              />
              <Metric
                label="Milestones"
                value={`${project.work_summary.milestones_completed} / ${project.work_summary.milestones_total} completed`}
                compact
              />
            </div>
          </div>
        </Panel>
        <Panel title="Client" description="Contracted client contact details.">
          <dl className="space-y-4">
            <DetailValue
              label="Name"
              value={project.client?.name || 'Not set'}
            />
            <DetailValue
              label="Email"
              value={project.client?.email || 'Not set'}
            />
            <DetailValue
              label="Phone"
              value={project.client?.phone || 'Not set'}
            />
          </dl>
        </Panel>
      </section>
      <section className="grid gap-6 xl:grid-cols-2">
        <Panel
          title="Original Project Request"
          description="The client request that led to this contracted project."
        >
          {project.project_request ? (
            <div className="space-y-3">
              <DetailValue
                label="Request"
                value={project.project_request.title}
              />
              <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200">
                {project.project_request.description || 'Not set'}
              </p>
              <DetailValue
                label="Target Execution Date"
                value={formatDate(
                  project.project_request.target_execution_date,
                )}
              />
            </div>
          ) : (
            <EmptyInline text="Original request information is not available." />
          )}
        </Panel>
        <Panel
          title="Accepted Quotation"
          description="Only the accepted quotation for this Office is shown."
        >
          {project.accepted_quotation ? (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <DetailValue
                  label="Amount"
                  value={formatOfficeMoney(
                    project.accepted_quotation.amount,
                    currency,
                  )}
                />
                <DetailValue
                  label="Timeline"
                  value={
                    project.accepted_quotation.timeline_days === null
                      ? 'Not set'
                      : `${project.accepted_quotation.timeline_days} days`
                  }
                />
                <DetailValue
                  label="Submitted"
                  value={formatDate(project.accepted_quotation.submitted_at)}
                />
                <DetailValue
                  label="Status"
                  value={humanize(project.accepted_quotation.status)}
                />
              </div>
              <DetailValue
                label="Summary"
                value={project.accepted_quotation.summary || 'Not set'}
              />
              <DetailValue
                label="Methodology"
                value={project.accepted_quotation.methodology || 'Not set'}
              />
            </div>
          ) : (
            <EmptyInline text="Accepted quotation information is not available." />
          )}
        </Panel>
      </section>
      <section className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <Panel
          title="Team"
          description="Project assignments are preserved as historical records."
        >
          <Assignments
            assignments={project.assignments}
            canManage={canManageAssignments}
            onUnassign={setUnassigning}
          />
        </Panel>
        <Panel
          title="Contract & Financial"
          description="Financial values come directly from the contract and recorded-payment summary."
        >
          {project.contract ? (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <DetailValue
                  label="Contract Status"
                  value={humanize(project.contract.status)}
                />
                <DetailValue
                  label="Signed Date"
                  value={formatDate(project.contract.signed_at)}
                />
                <DetailValue
                  label="Contract Value"
                  value={formatOfficeMoney(
                    project.contract.total_amount,
                    currency,
                  )}
                />
                <DetailValue
                  label="Project Status"
                  value={humanize(project.status)}
                />
              </div>
              <div className="grid gap-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800 sm:grid-cols-3">
                <DetailValue
                  label="Contract Value"
                  value={formatOfficeMoney(
                    project.contract.financial?.contract_value ??
                      project.contract.total_amount,
                    currency,
                  )}
                />
                <DetailValue
                  label="Recorded Payments"
                  value={formatOfficeMoney(
                    project.contract.financial?.recorded_payments,
                    currency,
                  )}
                />
                <DetailValue
                  label="Outstanding Amount"
                  value={formatOfficeMoney(
                    project.contract.financial?.outstanding_amount,
                    currency,
                  )}
                />
              </div>
            </div>
          ) : (
            <EmptyInline text="Contract information is not available." />
          )}
        </Panel>
      </section>
      <section className="grid gap-6 xl:grid-cols-2">
        <Panel
          title={`Documents (${project.documents.count})`}
          description="Latest project documents available to this Office."
        >
          <Documents documents={project.documents.latest} />
          <Link
            to={`/office/documents?project_id=${project.id}`}
            className="mt-4 inline-flex text-sm font-semibold text-[#8d681e]"
          >
            View All Project Documents
          </Link>
        </Panel>
        <Panel
          title={`Upcoming Project Events (${project.calendar.count})`}
          description="Project-linked calendar events. Past events are included in the total only."
        >
          <Events events={project.calendar.upcoming} />
        </Panel>
      </section>
      <Modal
        isOpen={transitionOpen}
        onClose={() => !isTransitioning && setTransitionOpen(false)}
        title={
          transitioningTo
            ? `${transitionLabel(transitioningTo)}?`
            : 'Project action'
        }
        description={
          transitioningTo ? transitionDescription(transitioningTo) : undefined
        }
      >
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setTransitionOpen(false)}
            disabled={isTransitioning}
          >
            Cancel
          </Button>
          <Button
            variant={transitioningTo === 'cancelled' ? 'danger' : 'primary'}
            onClick={() => void confirmTransition()}
            disabled={isTransitioning}
          >
            {isTransitioning
              ? 'Updating…'
              : transitioningTo
                ? transitionLabel(transitioningTo)
                : 'Confirm'}
          </Button>
        </div>
      </Modal>
      <Modal
        isOpen={assignOpen}
        onClose={() => !assigning && setAssignOpen(false)}
        title="Assign Engineer"
        description="Assign a current Office Engineer to this project."
      >
        <form noValidate onSubmit={submitAssignment} className="space-y-4">
          <label className="grid gap-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            Office Engineer
            <select
              aria-label="Office Engineer"
              value={engineerId}
              onChange={(event) => setEngineerId(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">Choose an engineer</option>
              {engineers?.map((engineer) => (
                <option key={engineer.id} value={engineer.id}>
                  {engineer.full_name} —{' '}
                  {engineer.specialization || 'General engineering'}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            Assignment Role{' '}
            <span className="font-normal text-slate-500">(optional)</span>
            <input
              value={assignmentRole}
              onChange={(event) => setAssignmentRole(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              placeholder="e.g. Lead Engineer"
            />
          </label>
          {assignmentError ? (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {assignmentError}
            </p>
          ) : null}
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setAssignOpen(false)}
              disabled={assigning}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={assigning || !engineers}>
              {assigning ? 'Assigning…' : 'Assign Engineer'}
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        isOpen={Boolean(unassigning)}
        onClose={() => !removing && setUnassigning(null)}
        title="Remove project assignment?"
        description={
          unassigning
            ? `${unassigning.name} will no longer be assigned to ${project.title}.`
            : undefined
        }
      >
        <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
          This only removes this project assignment. Office membership and other
          roles remain unchanged.
        </p>
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={() => setUnassigning(null)}
            disabled={removing}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => void confirmUnassign()}
            disabled={removing}
          >
            {removing ? 'Unassigning…' : 'Unassign'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};

type OfficeEngineerOption = {
  id: number;
  full_name: string;
  specialization: string | null;
  status: string | null;
  is_available: boolean;
};
const Assignments = ({
  assignments,
  canManage,
  onUnassign,
}: {
  assignments: OfficeProjectAssignment[];
  canManage: boolean;
  onUnassign: (assignment: OfficeProjectAssignment) => void;
}) =>
  assignments.length ? (
    <div className="mt-4 space-y-3">
      {assignments.map((assignment) => (
        <article
          key={assignment.engineer_id}
          className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="font-semibold text-[#14213d] dark:text-white">
                {assignment.name}
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {assignment.specialization || 'General engineering'} ·{' '}
                {assignment.assignment_role || 'No assignment role'}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Assigned {formatDate(assignment.assigned_at)} ·{' '}
                {assignment.is_available ? 'Available' : 'Unavailable'}
              </p>
            </div>
            {canManage ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onUnassign(assignment)}
              >
                Unassign
              </Button>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  ) : (
    <EmptyInline text="No engineers are assigned to this project yet." />
  );
const Documents = ({
  documents,
}: {
  documents: OfficeProjectDetail['documents']['latest'];
}) =>
  documents.length ? (
    <div className="mt-4 space-y-3">
      {documents.map((document) => (
        <div
          key={document.id}
          className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
        >
          <FileText
            className="mt-0.5 text-[#b4872c]"
            size={17}
            aria-hidden="true"
          />
          <div>
            <p className="font-medium text-[#14213d] dark:text-white">
              {document.name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {humanize(document.category)} · Uploaded{' '}
              {formatDate(document.uploaded_at)}
            </p>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <EmptyInline text="No project documents are available." />
  );
const Events = ({
  events,
}: {
  events: OfficeProjectDetail['calendar']['upcoming'];
}) =>
  events.length ? (
    <div className="mt-4 space-y-3">
      {events.map((event) => (
        <div
          key={event.id}
          className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700"
        >
          <CalendarDays
            className="mt-0.5 text-[#b4872c]"
            size={17}
            aria-hidden="true"
          />
          <div>
            <p className="font-medium text-[#14213d] dark:text-white">
              {event.title}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {humanize(event.type)} · {formatDate(event.starts_at)}
              {event.ends_at ? ` – ${formatDate(event.ends_at)}` : ''}
            </p>
          </div>
        </div>
      ))}
    </div>
  ) : (
    <EmptyInline text="No upcoming project events are scheduled." />
  );
const Panel = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <h2 className="text-lg font-bold text-[#14213d] dark:text-white">
      {title}
    </h2>
    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
      {description}
    </p>
    <div className="mt-4">{children}</div>
  </section>
);
const Metric = ({
  label,
  value,
  compact = false,
}: {
  label: string;
  value: string;
  compact?: boolean;
}) => (
  <article
    className={`rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${compact ? 'p-4' : 'p-5'}`}
  >
    <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
    <p
      className={`mt-2 font-bold text-[#14213d] dark:text-white ${compact ? 'text-lg' : 'text-2xl'}`}
    >
      {value}
    </p>
  </article>
);
const DetailValue = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
      {label}
    </dt>
    <dd className="mt-1 text-sm font-medium text-[#14213d] dark:text-white">
      {value}
    </dd>
  </div>
);
const EmptyInline = ({ text }: { text: string }) => (
  <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
    {text}
  </p>
);
const Progress = ({ value }: { value: number }) => {
  const progress = clampProgress(value);
  return (
    <div aria-label={`Progress: ${progress}%`}>
      <div className="flex justify-between text-xs">
        <span className="font-medium text-slate-600 dark:text-slate-300">
          Progress
        </span>
        <span className="font-semibold text-[#14213d] dark:text-white">
          {progress}%
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-[#b4872c]"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
};
const StatusBadge = ({ value }: { value: string }) => (
  <span
    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${value === 'completed' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200' : value === 'cancelled' ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-200' : value === 'active' ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-200' : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-100'}`}
  >
    {humanize(value)}
  </span>
);
const PaginationControls = ({
  data,
  page,
  setPage,
}: {
  data: Pagination<OfficeProjectListItem>;
  page: number;
  setPage: (value: number) => void;
}) =>
  data.last_page > 1 ? (
    <nav
      aria-label="Project pages"
      className="mt-5 flex items-center justify-center gap-3"
    >
      <Button
        size="sm"
        variant="outline"
        disabled={page === 1}
        onClick={() => setPage(page - 1)}
      >
        Previous
      </Button>
      <span className="text-sm text-slate-600 dark:text-slate-300">
        Page {data.current_page} of {data.last_page}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={page === data.last_page}
        onClick={() => setPage(page + 1)}
      >
        Next
      </Button>
    </nav>
  ) : null;
const ProjectsLoading = () => (
  <div className="space-y-6">
    <div className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    <div className="h-96 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
  </div>
);
const DetailLoading = () => (
  <div className="space-y-6">
    <div className="h-8 w-36 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
    <div className="h-44 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    <div className="grid gap-4 md:grid-cols-2">
      <div className="h-80 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
      <div className="h-80 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    </div>
  </div>
);
const ProjectsError = ({
  retry,
  compact = false,
}: {
  retry: () => void;
  compact?: boolean;
}) => (
  <section
    role="alert"
    className={`rounded-xl border border-red-200 bg-red-50 p-5 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200 ${compact ? 'mt-5' : ''}`}
  >
    <h2 className="font-bold">Unable to load projects.</h2>
    <p className="mt-1 text-sm">
      Please try again. Your Office workspace is still available.
    </p>
    <Button className="mt-4" size="sm" variant="outline" onClick={retry}>
      Retry
    </Button>
  </section>
);
const ProjectDetailError = ({
  notFound,
  back,
  retry,
}: {
  notFound: boolean;
  back: () => void;
  retry: () => void;
}) => (
  <section
    role="alert"
    className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
  >
    <h1 className="text-xl font-bold">
      {notFound ? 'Project not found' : 'Unable to load project'}
    </h1>
    <p className="mt-2 text-sm">
      {notFound
        ? 'This project is not available to your office.'
        : 'Please try again. Your Office workspace is still available.'}
    </p>
    <div className="mt-5 flex gap-3">
      <Button variant="outline" onClick={back}>
        Back to Projects
      </Button>
      {!notFound ? <Button onClick={retry}>Retry</Button> : null}
    </div>
  </section>
);
