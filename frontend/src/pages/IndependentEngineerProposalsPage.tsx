import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  FolderOpen,
  Pencil,
  FileText,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ProposalEditorDialog } from '@/components/independent/ProposalEditorDialog';
import {
  getIndependentProposal,
  getIndependentProposals,
  withdrawIndependentProposal,
} from '@/lib/independent-proposals-api';
import type {
  IndependentProposal,
  IndependentProposalDetailResponse,
  IndependentProposalListResponse,
  IndependentProposalStatus,
} from '@/types/independent-project-requests';

const card =
  'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';
const date = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(value),
      )
    : '—';
const money = (value: string, currency: string) =>
  `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(Number(value))} ${currency}`;
const label = (status: IndependentProposalStatus) =>
  ({
    draft: 'Draft',
    submitted: 'Submitted',
    accepted: 'Accepted',
    rejected: 'Rejected',
    expired: 'Expired',
    withdrawn: 'Withdrawn',
  })[status];
const tone = (status: IndependentProposalStatus) =>
  status === 'accepted'
    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
    : status === 'rejected' || status === 'expired'
      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
      : status === 'submitted'
        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200'
        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200';
const Status = ({ status }: { status: IndependentProposalStatus }) => (
  <span
    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tone(status)}`}
  >
    {label(status)}
  </span>
);
const Skeleton = () => (
  <div aria-label="Loading proposals" aria-busy="true" className="space-y-5">
    <div className="h-28 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
    {Array.from({ length: 5 }, (_, index) => (
      <div
        key={index}
        className="h-24 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
      />
    ))}
  </div>
);
const ErrorState = ({ text, retry }: { text: string; retry: () => void }) => (
  <section className={card} role="alert">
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
const Action = ({ proposal }: { proposal: IndependentProposal }) => {
  if (proposal.status === 'accepted' && proposal.project)
    return (
      <Link
        to={`/engineer/independent/projects/${proposal.project.id}`}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
      >
        <FolderOpen size={16} />
        Open Project
      </Link>
    );
  const text =
    proposal.status === 'draft'
      ? 'Continue Editing'
      : proposal.status === 'submitted' && proposal.can_edit
        ? 'Edit Proposal'
        : 'View Proposal';
  return (
    <Link
      to={`/engineer/independent/proposals/${proposal.id}`}
      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-[#10243e] dark:border-slate-700 dark:text-white"
    >
      {proposal.can_edit ? <Pencil size={15} /> : null}
      {text}
    </Link>
  );
};

export const IndependentEngineerProposalsPage = () => {
  const [data, setData] = useState<IndependentProposalListResponse>();
  const [page, setPage] = useState(1);
  const [error, setError] = useState(false);
  const load = useCallback(() => {
    setError(false);
    void getIndependentProposals({ page })
      .then(setData)
      .catch(() => setError(true));
  }, [page]);
  useEffect(() => {
    load();
  }, [load]);
  if (!data)
    return error ? (
      <ErrorState text="Unable to load proposals." retry={load} />
    ) : (
      <Skeleton />
    );
  const { proposals, currency } = data;
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a87609]">
          Engineer Workspace
        </p>
        <h1 className="mt-1 text-3xl font-bold text-[#10243e] dark:text-white">
          Proposals
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Track the proposals you have prepared and submitted for project
          opportunities.
        </p>
      </header>
      {proposals.data.length ? (
        <section
          className={`${card} overflow-hidden p-0`}
          aria-label="Proposals list"
        >
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800">
                <tr>
                  <th className="px-5 py-4">Request</th>
                  <th className="px-5 py-4">Proposal Amount</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Timeline</th>
                  <th className="px-5 py-4">Valid Until</th>
                  <th className="px-5 py-4">Updated</th>
                  <th className="px-5 py-4">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {proposals.data.map((proposal) => (
                  <tr
                    key={proposal.id}
                    className="text-slate-700 dark:text-slate-200"
                  >
                    <td className="px-5 py-4 font-semibold">
                      <Link
                        to={`/engineer/independent/requests/${proposal.request?.id}`}
                        className="hover:text-[#9b7007]"
                      >
                        {proposal.request?.title ?? 'Project request'}
                      </Link>
                    </td>
                    <td className="px-5 py-4">
                      {money(proposal.amount, currency)}
                    </td>
                    <td className="px-5 py-4">
                      <Status status={proposal.status} />
                    </td>
                    <td className="px-5 py-4">{proposal.timeline_days} days</td>
                    <td className="px-5 py-4">{date(proposal.valid_until)}</td>
                    <td className="px-5 py-4">{date(proposal.updated_at)}</td>
                    <td className="px-5 py-4 text-right">
                      <Action proposal={proposal} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="space-y-3 p-4 md:hidden">
            {proposals.data.map((proposal) => (
              <article
                key={proposal.id}
                className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/engineer/independent/requests/${proposal.request?.id}`}
                    className="font-semibold text-[#10243e] dark:text-white"
                  >
                    {proposal.request?.title ?? 'Project request'}
                  </Link>
                  <Status status={proposal.status} />
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-slate-500">Proposal Amount</dt>
                    <dd className="mt-1 font-semibold">
                      {money(proposal.amount, currency)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Estimated Timeline</dt>
                    <dd className="mt-1 font-semibold">
                      {proposal.timeline_days} days
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Valid Until</dt>
                    <dd className="mt-1">{date(proposal.valid_until)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Updated</dt>
                    <dd className="mt-1">{date(proposal.updated_at)}</dd>
                  </div>
                </dl>
                <div className="mt-4">
                  <Action proposal={proposal} />
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className={`${card} border-dashed py-12 text-center`}>
          <FileText
            aria-hidden="true"
            className="mx-auto size-10 text-[#a87609]"
          />
          <h2 className="mt-4 text-lg font-bold text-[#10243e] dark:text-white">
            No proposals yet.
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
            Browse available project requests to prepare your first proposal.
          </p>
          <Link
            to="/engineer/independent/requests"
            className="mt-5 inline-flex rounded-xl bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Browse Project Requests
          </Link>
        </section>
      )}
      {proposals.last_page > 1 && (
        <nav
          aria-label="Proposals pagination"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-slate-500">
            {proposals.total} total proposals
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
              Page {proposals.current_page} of {proposals.last_page}
            </span>
            <button
              type="button"
              disabled={page >= proposals.last_page}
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

export const IndependentEngineerProposalDetailPage = () => {
  const { proposalId } = useParams();
  const [data, setData] = useState<IndependentProposalDetailResponse>();
  const [error, setError] = useState<'load' | 'not-found' | null>(null);
  const [editor, setEditor] = useState(false);
  const [notice, setNotice] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const load = useCallback(() => {
    if (!proposalId) return;
    setError(null);
    void getIndependentProposal(Number(proposalId))
      .then(setData)
      .catch((reason: { status?: number }) =>
        setError(reason?.status === 404 ? 'not-found' : 'load'),
      );
  }, [proposalId]);
  useEffect(() => {
    load();
  }, [load]);
  if (!data)
    return error === 'not-found' ? (
      <ErrorState text="Proposal not found." retry={load} />
    ) : error ? (
      <ErrorState text="Unable to load proposal." retry={load} />
    ) : (
      <Skeleton />
    );
  const { proposal, currency } = data;
  const editable =
    proposal.can_edit &&
    (proposal.status === 'draft' || proposal.status === 'submitted');
  return (
    <div className="space-y-6">
      <Link
        to="/engineer/independent/proposals"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#9b7007]"
      >
        <ArrowLeft size={16} />
        Back to Proposals
      </Link>
      <header className={card}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a87609]">
              Proposal
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[#10243e] dark:text-white">
              {proposal.request?.title ?? 'Project request'}
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Updated {date(proposal.updated_at)}
            </p>
          </div>
          <Status status={proposal.status} />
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
      {proposal.status === 'accepted' && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 dark:border-emerald-900 dark:bg-emerald-950/30">
          <h2 className="font-bold text-emerald-900 dark:text-emerald-100">
            Proposal Accepted
          </h2>
          <p className="mt-1 text-sm text-emerald-800 dark:text-emerald-200">
            Your proposal was accepted for this project.
          </p>
          {proposal.project && (
            <Link
              to={`/engineer/independent/projects/${proposal.project.id}`}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <FolderOpen size={16} />
              Open Project
            </Link>
          )}
        </section>
      )}
      {proposal.status === 'rejected' && (
        <section className={card}>
          <h2 className="font-bold text-[#10243e] dark:text-white">
            Proposal not selected
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            This proposal is read-only.
          </p>
        </section>
      )}
      {proposal.status === 'expired' && (
        <section className={card}>
          <h2 className="font-bold text-[#10243e] dark:text-white">
            Proposal expired
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            This proposal is no longer editable.
          </p>
        </section>
      )}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,.8fr)]">
        <div className="space-y-6">
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Commercial Proposal
            </h2>
            <dl className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-500">Proposal Amount</dt>
                <dd className="mt-1 text-lg font-bold text-[#10243e] dark:text-white">
                  {money(proposal.amount, currency)}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Estimated Timeline</dt>
                <dd className="mt-1 font-semibold">
                  {proposal.timeline_days} days
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Valid Until</dt>
                <dd className="mt-1">{date(proposal.valid_until)}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Created</dt>
                <dd className="mt-1">{date(proposal.created_at)}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-500">Updated</dt>
                <dd className="mt-1">{date(proposal.updated_at)}</dd>
              </div>
            </dl>
          </section>
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Proposal Summary
            </h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">
              {proposal.summary || 'No proposal summary provided.'}
            </p>
          </section>
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Methodology
            </h2>
            <p className="mt-4 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">
              {proposal.methodology || 'No methodology provided.'}
            </p>
          </section>
        </div>
        <aside className="space-y-6">
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Request Summary
            </h2>
            <p className="mt-3 font-semibold">
              {proposal.request?.title ?? 'Project request'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Request state:{' '}
              {proposal.request?.request_state?.replace(/_/g, ' ') ??
                'Not available'}
            </p>
            {proposal.request && (
              <Link
                to={`/engineer/independent/requests/${proposal.request.id}`}
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#9b7007]"
              >
                Open Project Request <ArrowRight size={15} />
              </Link>
            )}
          </section>
          <section className={card}>
            <h2 className="font-bold text-[#10243e] dark:text-white">
              Actions
            </h2>
            {editable ? (
              <button
                type="button"
                onClick={() => setEditor(true)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white"
              >
                <Pencil size={16} />
                {proposal.status === 'draft'
                  ? 'Continue Editing'
                  : 'Edit Proposal'}
              </button>
            ) : (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
                This proposal is read-only.
              </p>
            )}
            {proposal.status === 'submitted' && <button type="button" disabled={withdrawing} className="mt-4 w-full rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-700" onClick={() => {
              if (!window.confirm('Withdraw this submitted proposal? The client will no longer be able to accept it.')) return;
              setWithdrawing(true);
              void withdrawIndependentProposal(proposal.id).then(() => { setNotice('Proposal withdrawn.'); load(); }).catch(() => setNotice('Unable to withdraw this proposal. Please try again.')).finally(() => setWithdrawing(false));
            }}>{withdrawing ? 'Withdrawing…' : 'Withdraw Proposal'}</button>}
          </section>
        </aside>
      </div>
      {editor && proposal.request && (
        <ProposalEditorDialog
          request={proposal.request}
          proposalId={proposal.id}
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
