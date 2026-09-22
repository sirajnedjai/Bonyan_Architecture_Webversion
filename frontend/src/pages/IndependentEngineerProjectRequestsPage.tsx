import { useCallback, useEffect, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  FileText,
  FolderOpen,
  Loader2,
  Search,
  Send,
  X,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { OfficeApiError } from '@/lib/office-api';
import { ProposalEditorDialog } from '@/components/independent/ProposalEditorDialog';
import { getIndependentProfileOptions } from '@/lib/independent-profile-api';
import {
  getIndependentProjectRequest,
  getIndependentProjectRequests,
  getIndependentProposal,
  saveIndependentProposal,
} from '@/lib/independent-project-requests-api';
import type { IndependentEngineerCategoryOption } from '@/types/independent-profile';
import type {
  IndependentProjectRequestSummary,
  IndependentProposal,
  IndependentProposalInput,
  IndependentProposalStatus,
  IndependentRequestDetailResponse,
  IndependentRequestListResponse,
} from '@/types/independent-project-requests';

const card =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';
const input =
  'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#b4872c] focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-amber-950';
const date = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(value),
      )
    : 'Not specified';
const money = (value: string | null, currency: string) =>
  value === null
    ? 'Not specified'
    : `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;
const humanize = (value: string) =>
  value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter: string) => letter.toUpperCase());
const proposalLabel = (
  proposal: IndependentProjectRequestSummary['your_proposal'],
) =>
  !proposal
    ? 'No proposal submitted'
    : proposal.status === 'draft'
      ? 'Draft proposal'
      : humanize(proposal.status);
const proposalTone = (status?: IndependentProposalStatus) =>
  status === 'accepted'
    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
    : status === 'rejected' || status === 'expired'
      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
      : status === 'submitted'
        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200'
        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200';

const MarketplaceSkeleton = () => (
  <div
    aria-label="Loading project requests"
    aria-busy="true"
    className="space-y-5"
  >
    <div className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
    <div className="grid gap-4 lg:grid-cols-2">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="h-56 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
        />
      ))}
    </div>
  </div>
);
const ErrorState = ({ text, retry }: { text: string; retry: () => void }) => (
  <section className={card}>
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

export const IndependentEngineerProjectRequestsPage = () => {
  const [data, setData] = useState<IndependentRequestListResponse>();
  const [categories, setCategories] =
    useState<IndependentEngineerCategoryOption[]>();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState(false);
  const [optionsError, setOptionsError] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);
  const load = useCallback(() => {
    setError(false);
    void getIndependentProjectRequests({
      page,
      search: debouncedSearch,
      category_id: categoryId ? Number(categoryId) : undefined,
    })
      .then(setData)
      .catch(() => setError(true));
  }, [categoryId, debouncedSearch, page]);
  const loadOptions = useCallback(() => {
    setOptionsError(false);
    void getIndependentProfileOptions()
      .then((response) => setCategories(response.categories))
      .catch(() => setOptionsError(true));
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  if (!data)
    return error ? (
      <ErrorState text="Unable to load project requests." retry={load} />
    ) : (
      <MarketplaceSkeleton />
    );
  const { requests, currency, can_submit_proposal: canSubmit } = data;
  const filtered = Boolean(debouncedSearch || categoryId);
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a87609]">
          Engineer Workspace
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#10243e] dark:text-white">
          Available Project Requests
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Browse project opportunities and prepare proposals for projects that
          match your expertise.
        </p>
      </header>
      <section className={`${card} grid gap-4 lg:grid-cols-[1fr_16rem]`}>
        <label className="relative block">
          <span className="sr-only">Search project requests</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-[2.35rem] size-4 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={`${input} pl-9`}
            placeholder="Search project requests"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
          <span>Category</span>
          {optionsError ? (
            <div className="mt-1 flex items-center gap-2 text-sm text-rose-700 dark:text-rose-300">
              Unable to load categories.
              <button
                type="button"
                onClick={loadOptions}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : (
            <select
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setPage(1);
              }}
              disabled={!categories}
              className={input}
            >
              <option value="">All categories</option>
              {categories?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          )}
        </label>
      </section>
      <p className="text-sm text-slate-500 dark:text-slate-300">
        {requests.total} available project request
        {requests.total === 1 ? '' : 's'}
      </p>
      {requests.data.length ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {requests.data.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              currency={currency}
              canSubmit={canSubmit}
            />
          ))}
        </section>
      ) : (
        <section className={card}>
          <FileText className="size-6 text-[#b4872c]" />
          <h2 className="mt-3 font-bold text-[#10243e] dark:text-white">
            {filtered
              ? 'No project requests match your filters.'
              : 'No available project requests.'}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {filtered
              ? 'Try changing your search or category.'
              : 'New project opportunities will appear here when clients publish them.'}
          </p>
        </section>
      )}
      <Pagination
        page={requests.current_page}
        lastPage={requests.last_page}
        total={requests.total}
        onPage={setPage}
      />
    </div>
  );
};

const RequestCard = ({
  request,
  currency,
  canSubmit,
}: {
  request: IndependentProjectRequestSummary;
  currency: string;
  canSubmit: boolean;
}) => {
  const proposal = request.your_proposal;
  const action = !proposal
    ? canSubmit
      ? 'Prepare Proposal'
      : 'View Request'
    : proposal.status === 'draft'
      ? 'Continue Proposal'
      : proposal.status === 'submitted' && proposal.can_edit
        ? 'View / Edit Proposal'
        : 'View Proposal';
  return (
    <article className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#9b7007]">
            {request.category?.name ?? 'Project request'}
          </p>
          <h2 className="mt-1 text-lg font-bold text-[#10243e] dark:text-white">
            {request.title}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Client: {request.client?.name ?? 'Client'}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${proposalTone(proposal?.status)}`}
        >
          {proposalLabel(proposal)}
        </span>
      </div>
      <p className="mt-4 line-clamp-2 whitespace-pre-line text-sm text-slate-600 dark:text-slate-300">
        {request.description || 'No additional project requirements provided.'}
      </p>
      <dl className="mt-5 grid gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Budget Reference</dt>
          <dd className="mt-1 font-semibold text-[#10243e] dark:text-white">
            {money(request.budget, currency)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Target Execution Date</dt>
          <dd className="mt-1 font-semibold text-[#10243e] dark:text-white">
            {date(request.target_execution_date)}
          </dd>
        </div>
      </dl>
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="inline-flex items-center gap-1 text-xs text-slate-500">
          <Clock3 size={14} />
          Posted {date(request.created_at)}
        </p>
        <Link
          to={`/engineer/independent/requests/${request.id}`}
          className="inline-flex items-center gap-1 rounded-xl bg-[#10243e] px-3 py-2 text-sm font-semibold text-white"
        >
          {action}
          <ArrowRight size={15} />
        </Link>
      </div>
    </article>
  );
};

export const IndependentEngineerProjectRequestDetailPage = () => {
  const { requestId } = useParams();
  const navigate = useNavigate();
  const id = Number(requestId);
  const [data, setData] = useState<IndependentRequestDetailResponse>();
  const [error, setError] = useState(false);
  const [editor, setEditor] = useState(false);
  const [notice, setNotice] = useState('');
  const load = useCallback(() => {
    if (!Number.isInteger(id)) return;
    setError(false);
    void getIndependentProjectRequest(id)
      .then(setData)
      .catch(() => setError(true));
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);
  if (!data)
    return error ? (
      <ErrorState text="Unable to load project request." retry={load} />
    ) : (
      <MarketplaceSkeleton />
    );
  const {
    request,
    currency,
    your_proposal: proposal,
    can_submit_proposal: canSubmit,
  } = data;
  const readOnly = proposal && !proposal.can_edit;
  const primary = !proposal
    ? canSubmit
      ? 'Prepare Proposal'
      : 'View Request'
    : proposal.status === 'draft'
      ? 'Continue Proposal'
      : proposal.status === 'submitted' && proposal.can_edit
        ? 'View / Edit Proposal'
        : 'View Proposal';
  return (
    <div className="space-y-6">
      <Link
        to="/engineer/independent/requests"
        className="inline-flex items-center gap-1 text-sm font-semibold text-[#9b7007]"
      >
        <ArrowLeft size={16} />
        Available Project Requests
      </Link>
      {notice && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100"
        >
          {notice}
        </p>
      )}
      <section className={`${card} border-t-4 border-t-[#d4a63f]`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9b7007]">
              {request.category?.name ?? 'Project request'}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-[#10243e] dark:text-white">
              {request.title}
            </h1>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              Client: {request.client?.name ?? 'Client'} · Posted{' '}
              {date(request.created_at)}
            </p>
          </div>
          <span className="w-fit rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            {humanize(request.request_state)}
          </span>
        </div>
        {request.request_state === 'awarded' && (
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
            This project request has been awarded.
          </p>
        )}
      </section>
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Project Requirements
            </h2>
            <p className="mt-4 whitespace-pre-line leading-7 text-slate-600 dark:text-slate-300">
              {request.description ||
                'No additional project requirements provided.'}
            </p>
          </section>
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Budget & Target Date
            </h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500">Budget Reference</dt>
                <dd className="mt-1 text-lg font-bold text-[#10243e] dark:text-white">
                  {money(request.budget, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">
                  Target Execution Date
                </dt>
                <dd className="mt-1 text-lg font-bold text-[#10243e] dark:text-white">
                  {date(request.target_execution_date)}
                </dd>
              </div>
            </dl>
          </section>
        </div>
        <aside className={card}>
          <h2 className="font-bold text-[#10243e] dark:text-white">
            Your Proposal
          </h2>
          {!proposal ? (
            <>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                No proposal submitted.
              </p>
              {canSubmit ? (
                <button
                  type="button"
                  onClick={() => setEditor(true)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243e] px-4 py-3 text-sm font-semibold text-white"
                >
                  <Send size={16} />
                  Prepare Proposal
                </button>
              ) : (
                <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                  <p>Proposal submission is unavailable until verification requirements are completed.</p>
                  <Link to="/engineer/independent/verification" className="mt-2 inline-block font-semibold underline">Complete verification</Link>
                </div>
              )}
            </>
          ) : (
            <>
              <span
                className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${proposalTone(proposal.status)}`}
              >
                {proposalLabel(proposal)}
              </span>
              {proposal.status === 'rejected' && (
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                  Proposal not selected. Your proposal history remains
                  available.
                </p>
              )}
              {proposal.status === 'expired' && (
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                  Proposal expired. It is read-only.
                </p>
              )}
              {proposal.status === 'submitted' && proposal.can_edit && (
                <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">
                  This proposal has already been submitted. Saving changes will
                  keep it submitted.
                </p>
              )}
              <div className="mt-4 space-y-3">
                {proposal.status === 'accepted' ? (
                  <ProposalProjectLink proposalId={proposal.id} />
                ) : null}
                <button
                  type="button"
                  onClick={() =>
                    readOnly
                      ? navigate(
                          `/engineer/independent/proposals/${proposal.id}`,
                        )
                      : setEditor(true)
                  }
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243e] px-4 py-3 text-sm font-semibold text-white"
                >
                  {primary}
                  <ArrowRight size={16} />
                </button>
              </div>
            </>
          )}
        </aside>
      </div>
      {editor && (
        <ProposalEditorDialog
          request={request}
          proposalId={proposal?.id}
          currency={currency}
          onClose={() => setEditor(false)}
          onSaved={(message) => {
            setEditor(false);
            setNotice(message);
            load();
          }}
        />
      )}
    </div>
  );
};

const ProposalProjectLink = ({ proposalId }: { proposalId: number }) => {
  const [proposal, setProposal] = useState<IndependentProposal>();
  useEffect(() => {
    void getIndependentProposal(proposalId)
      .then((response) => setProposal(response.proposal))
      .catch(() => undefined);
  }, [proposalId]);
  return proposal?.project ? (
    <Link
      to={`/engineer/independent/projects/${proposal.project.id}`}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white"
    >
      <FolderOpen size={16} />
      Open Project
    </Link>
  ) : null;
};

type EditorForm = {
  amount: string;
  timeline_days: string;
  valid_until: string;
  summary: string;
  methodology: string;
};
const emptyForm: EditorForm = {
  amount: '',
  timeline_days: '',
  valid_until: '',
  summary: '',
  methodology: '',
};
const formFor = (proposal?: IndependentProposal): EditorForm =>
  proposal
    ? {
        amount: proposal.amount,
        timeline_days: String(proposal.timeline_days),
        valid_until: proposal.valid_until,
        summary: proposal.summary ?? '',
        methodology: proposal.methodology ?? '',
      }
    : emptyForm;

export const LegacyProposalEditor = ({
  request,
  proposalId,
  currency,
  onClose,
  onSaved,
}: {
  request: IndependentProjectRequestSummary;
  proposalId?: number;
  currency: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) => {
  const [proposal, setProposal] = useState<IndependentProposal>();
  const [form, setForm] = useState<EditorForm>(emptyForm);
  const [loading, setLoading] = useState(Boolean(proposalId));
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof EditorForm, string>>
  >({});
  useEffect(() => {
    if (!proposalId) return;
    void getIndependentProposal(proposalId)
      .then((response) => {
        setProposal(response.proposal);
        setForm(formFor(response.proposal));
      })
      .catch(() => setError('Unable to load proposal.'))
      .finally(() => setLoading(false));
  }, [proposalId]);
  const readOnly = proposal && !proposal.can_edit;
  const validate = () => {
    const next: Partial<Record<keyof EditorForm, string>> = {};
    if (!form.amount.trim() || !/^\d+(\.\d{1,2})?$/.test(form.amount.trim()))
      next.amount = 'Enter a valid proposal amount.';
    if (
      !/^\d+$/.test(form.timeline_days) ||
      Number(form.timeline_days) < 1 ||
      Number(form.timeline_days) > 3650
    )
      next.timeline_days =
        'Estimated Timeline must be between 1 and 3650 days.';
    if (
      !form.valid_until ||
      form.valid_until < new Date().toISOString().slice(0, 10)
    )
      next.valid_until = 'Proposal Valid Until cannot be in the past.';
    if (form.summary.length > 10000)
      next.summary = 'Summary must be 10000 characters or fewer.';
    if (form.methodology.length > 10000)
      next.methodology = 'Methodology must be 10000 characters or fewer.';
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };
  const save = async (submit: boolean) => {
    if (!validate() || saving) return;
    setSaving(true);
    setError('');
    const input: IndependentProposalInput = {
      project_request_id: request.id,
      amount: form.amount.trim(),
      timeline_days: Number.parseInt(form.timeline_days, 10),
      valid_until: form.valid_until,
      summary: form.summary.trim() || null,
      methodology: form.methodology.trim() || null,
      submit,
    };
    try {
      await saveIndependentProposal(input);
      onSaved(
        proposal?.status === 'submitted'
          ? 'Proposal updated successfully.'
          : submit
            ? 'Proposal submitted successfully.'
            : 'Proposal saved as draft.',
      );
    } catch (reason) {
      const apiError = reason instanceof OfficeApiError ? reason : undefined;
      if (apiError?.status === 403)
        setError(
          'Proposal submission is currently unavailable for your account.',
        );
      else if (apiError?.status === 409)
        setError('This proposal can no longer be edited.');
      else {
        const map: Partial<Record<keyof EditorForm, string>> = {};
        const keys: Record<string, keyof EditorForm> = {
          amount: 'amount',
          timeline_days: 'timeline_days',
          valid_until: 'valid_until',
          summary: 'summary',
          methodology: 'methodology',
        };
        Object.entries(apiError?.errors ?? {}).forEach(([key, messages]) => {
          if (keys[key])
            map[keys[key]] = messages[0] ?? 'Please check this field.';
        });
        setFieldErrors(map);
        setError('Unable to save proposal.');
      }
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  };
  const set = <K extends keyof EditorForm>(key: K, value: EditorForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proposal-editor-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 p-4"
    >
      <div className="mx-auto my-4 max-w-2xl rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:my-10 sm:p-6">
        {loading ? (
          <div
            aria-label="Loading proposal editor"
            className="h-80 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800"
          />
        ) : (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="proposal-editor-title"
                  className="text-xl font-bold text-[#10243e] dark:text-white"
                >
                  {proposal ? 'Proposal' : 'Prepare Proposal'}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {request.title}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close proposal editor"
                onClick={onClose}
                className="rounded-lg p-2 text-slate-500"
              >
                <X />
              </button>
            </div>
            {readOnly ? (
              <ReadOnlyProposal proposal={proposal} currency={currency} />
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (proposal?.status === 'submitted') void save(true);
                  else if (validate()) setConfirming(true);
                }}
                className="mt-6 space-y-4"
                noValidate
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label={`Proposal Amount (${currency})`}
                    error={fieldErrors.amount}
                  >
                    <input
                      value={form.amount}
                      onChange={(event) => set('amount', event.target.value)}
                      inputMode="decimal"
                      className={input}
                    />
                  </Field>
                  <Field
                    label="Estimated Timeline (days)"
                    error={fieldErrors.timeline_days}
                  >
                    <input
                      value={form.timeline_days}
                      onChange={(event) =>
                        set('timeline_days', event.target.value)
                      }
                      type="number"
                      min="1"
                      max="3650"
                      className={input}
                    />
                  </Field>
                </div>
                <Field
                  label="Proposal Valid Until"
                  error={fieldErrors.valid_until}
                >
                  <input
                    value={form.valid_until}
                    onChange={(event) => set('valid_until', event.target.value)}
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    className={input}
                  />
                </Field>
                <Field
                  label="Summary"
                  error={fieldErrors.summary}
                  description={`${form.summary.length}/10000 characters`}
                >
                  <textarea
                    value={form.summary}
                    onChange={(event) => set('summary', event.target.value)}
                    maxLength={10000}
                    className={`${input} min-h-28`}
                  />
                </Field>
                <Field
                  label="Methodology"
                  error={fieldErrors.methodology}
                  description={`How you plan to approach the project. ${form.methodology.length}/10000 characters`}
                >
                  <textarea
                    value={form.methodology}
                    onChange={(event) => set('methodology', event.target.value)}
                    maxLength={10000}
                    className={`${input} min-h-32`}
                  />
                </Field>
                {proposal?.status === 'submitted' && (
                  <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900 dark:bg-blue-950/30 dark:text-blue-100">
                    This proposal has already been submitted. Saving changes
                    will keep it submitted.
                  </p>
                )}
                {error && (
                  <p
                    role="alert"
                    className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-200"
                  >
                    {error}
                  </p>
                )}
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border px-4 py-2.5 text-sm font-semibold dark:border-slate-700"
                  >
                    Cancel
                  </button>
                  {proposal?.status !== 'submitted' && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void save(false)}
                      className="rounded-xl border border-[#10243e] px-4 py-2.5 text-sm font-semibold text-[#10243e] dark:border-slate-300 dark:text-white"
                    >
                      Save Draft
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    {saving ? (
                      <Loader2 className="animate-spin" size={16} />
                    ) : (
                      <Send size={16} />
                    )}
                    {proposal?.status === 'submitted'
                      ? 'Save Changes'
                      : 'Submit Proposal'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}
        {confirming && (
          <div
            role="alertdialog"
            aria-label="Submit proposal confirmation"
            className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100"
          >
            <p className="font-semibold">Submit this proposal?</p>
            <p className="mt-1">
              The proposal will be sent to the client for review.
            </p>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-lg border px-3 py-2"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void save(true)}
                className="rounded-lg bg-[#10243e] px-3 py-2 font-semibold text-white"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const ReadOnlyProposal = ({
  proposal,
  currency,
}: {
  proposal: IndependentProposal;
  currency: string;
}) => (
  <section className="mt-6 space-y-4 text-sm">
    <p className="rounded-xl bg-slate-50 p-3 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
      This proposal is {humanize(proposal.status).toLowerCase()} and read-only.
    </p>
    <dl className="grid gap-3 sm:grid-cols-2">
      <div>
        <dt className="text-slate-500">Proposal Amount</dt>
        <dd className="font-semibold">{money(proposal.amount, currency)}</dd>
      </div>
      <div>
        <dt className="text-slate-500">Estimated Timeline</dt>
        <dd className="font-semibold">{proposal.timeline_days} days</dd>
      </div>
    </dl>
    <p className="whitespace-pre-line text-slate-600 dark:text-slate-300">
      {proposal.summary}
    </p>
  </section>
);
const Field = ({
  label,
  error,
  description,
  children,
}: {
  label: string;
  error?: string;
  description?: string;
  children: ReactNode;
}) => (
  <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
    {label}
    {children}
    {description && (
      <p className="mt-1 text-xs text-slate-500">{description}</p>
    )}
    {error && (
      <p
        role="alert"
        className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300"
      >
        {error}
      </p>
    )}
  </label>
);
const Pagination = ({
  page,
  lastPage,
  total,
  onPage,
}: {
  page: number;
  lastPage: number;
  total: number;
  onPage: (page: number) => void;
}) =>
  lastPage > 1 ? (
    <nav
      aria-label="Project request pagination"
      className="flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-sm text-slate-500">{total} total opportunities</p>
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50 dark:border-slate-700"
        >
          Previous
        </button>
        <span className="text-sm text-slate-500">
          Page {page} of {lastPage}
        </span>
        <button
          type="button"
          disabled={page >= lastPage}
          onClick={() => onPage(page + 1)}
          className="rounded-xl border px-3 py-2 text-sm font-semibold disabled:opacity-50 dark:border-slate-700"
        >
          Next
        </button>
      </div>
    </nav>
  ) : null;
