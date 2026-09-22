import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button, Modal } from '@/components/ui';
import { ClientApiError, clientApi, clientMutation } from '@/lib/client-api';

type ProposalStatus = 'draft' | 'submitted' | 'accepted' | 'rejected' | 'expired';
type Proposal = {
  id: number;
  status: ProposalStatus;
  amount: string;
  timeline_days: number | null;
  summary: string | null;
  methodology: string | null;
  valid_until: string | null;
  submitted_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  provider: { name: string; type: 'office' | 'independent_engineer' };
  request: { id: number; title: string; category: string | null; project_id: number | null } | null;
  can_accept: boolean;
};

type ProposalPage = { proposals: { data: Proposal[]; current_page: number; last_page: number } };
type ProposalDetail = { proposal: Proposal };
type Acceptance = { contract: { id: number; project: { id: number; title: string } | null }; message: string };

const humanize = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
const date = (value: string | null) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : '—';
const money = (value: string) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(Number(value));
const providerLabel = (proposal: Proposal) => proposal.provider.type === 'office' ? 'Engineering Office' : 'Independent Engineer';
const tone = (status: ProposalStatus) => ({ submitted: 'bg-blue-100 text-blue-800', accepted: 'bg-emerald-100 text-emerald-800', rejected: 'bg-rose-100 text-rose-800', expired: 'bg-slate-200 text-slate-700', draft: 'bg-amber-100 text-amber-800' })[status];

export const ClientProposalsWorkspacePage = () => {
  const [data, setData] = useState<ProposalPage>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setError('');
    clientApi<ProposalPage>('/proposals')
      .then((payload) => { if (active) setData(payload); })
      .catch(() => { if (active) setError('We could not load your proposals. Please try again.'); });
    return () => { active = false; };
  }, [retry]);

  if (!data && !error) return <div aria-label="Loading proposals" className="space-y-4 animate-pulse"><div className="h-24 rounded-2xl bg-slate-200" />{[1, 2, 3].map((item) => <div key={item} className="h-36 rounded-2xl bg-slate-200" />)}</div>;
  if (error) return <section role="alert" className="rounded-2xl border border-red-200 bg-white p-6"><h1 className="text-xl font-bold text-[#10243e]">Unable to load proposals</h1><p className="mt-2 text-sm text-slate-600">{error}</p><Button className="mt-4" onClick={() => setRetry((value) => value + 1)}>Retry</Button></section>;

  const proposals = data!.proposals.data;
  return <div className="space-y-6 pb-8"><header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-sm font-semibold uppercase tracking-[.16em] text-[#a87609]">Client workspace</p><h1 className="mt-2 text-3xl font-bold text-[#10243e]">Proposals</h1><p className="mt-2 text-sm text-slate-600">Review proposals received for your project requests and select the best fit.</p></header>
    {proposals.length ? <section className="grid gap-4 lg:grid-cols-2">{proposals.map((proposal) => <article key={proposal.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-wide text-[#a87609]">{providerLabel(proposal)}</p><h2 className="mt-1 text-lg font-bold text-[#10243e]">{proposal.provider.name}</h2><p className="mt-1 text-sm text-slate-600">{proposal.request?.title ?? 'Project request unavailable'}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone(proposal.status)}`}>{humanize(proposal.status)}</span></div><dl className="mt-5 grid grid-cols-2 gap-4 border-y border-slate-100 py-4 text-sm"><div><dt className="text-xs uppercase text-slate-500">Proposed amount</dt><dd className="mt-1 font-semibold text-[#10243e]">{money(proposal.amount)}</dd></div><div><dt className="text-xs uppercase text-slate-500">Estimated timeline</dt><dd className="mt-1 font-semibold text-[#10243e]">{proposal.timeline_days ? `${proposal.timeline_days} days` : 'Not specified'}</dd></div><div><dt className="text-xs uppercase text-slate-500">Submitted</dt><dd className="mt-1 text-slate-700">{date(proposal.submitted_at ?? proposal.created_at)}</dd></div><div><dt className="text-xs uppercase text-slate-500">Valid until</dt><dd className="mt-1 text-slate-700">{date(proposal.valid_until)}</dd></div></dl><Link to={`/client/proposals/${proposal.id}`} className="mt-4 inline-flex rounded-lg bg-[#10243e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#19385e]">View Proposal</Link></article>)}</section> : <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><h2 className="text-lg font-bold text-[#10243e]">No proposals received yet</h2><p className="mt-2 text-sm text-slate-600">Proposals will appear here when offices or independent engineers respond to your project requests.</p><Link to="/client/project-requests" className="mt-5 inline-flex rounded-lg bg-[#10243e] px-4 py-2 text-sm font-semibold text-white">View Project Requests</Link></section>}
  </div>;
};

export const ClientProposalDetailPage = () => {
  const { proposalId } = useParams();
  const [proposal, setProposal] = useState<Proposal>();
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [result, setResult] = useState<Acceptance>();
  const acceptanceStarted = useRef(false);

  const load = useCallback(async () => {
    if (!proposalId) return;
    setError('');
    try { setProposal((await clientApi<ProposalDetail>(`/proposals/${proposalId}`)).proposal); }
    catch (requestError) { setError(requestError instanceof ClientApiError && requestError.status === 404 ? 'This proposal is unavailable.' : 'We could not load this proposal. Please try again.'); }
  }, [proposalId]);

  useEffect(() => { void load(); }, [load]);

  const accept = async () => {
    if (!proposalId || accepting || acceptanceStarted.current) return;
    acceptanceStarted.current = true;
    setAccepting(true);
    setError('');
    try {
      const accepted = await clientMutation<Acceptance>(`/proposals/${proposalId}/accept`, { method: 'POST' });
      setResult(accepted);
      setConfirming(false);
      await load();
    } catch (requestError) {
      const status = requestError instanceof ClientApiError
        ? requestError.status
        : (typeof requestError === 'object' && requestError !== null && 'status' in requestError
          ? Number((requestError as { status: unknown }).status)
          : undefined);
      setError(status === 409 ? 'This request has already been awarded to another proposal.' : status === 422 ? 'This proposal is no longer eligible for acceptance.' : status === 404 ? 'This proposal is unavailable.' : 'We could not accept this proposal. Please try again.');
      setConfirming(false);
    } finally { acceptanceStarted.current = false; setAccepting(false); }
  };

  if (!proposal && !error) return <div aria-label="Loading proposal" className="h-80 animate-pulse rounded-2xl bg-slate-200" />;
  if (!proposal) return <section role="alert" className="rounded-2xl border border-red-200 bg-white p-6"><h1 className="text-xl font-bold text-[#10243e]">Proposal unavailable</h1><p className="mt-2 text-sm text-slate-600">{error}</p><Button className="mt-4" onClick={() => void load()}>Retry</Button></section>;

  return <div className="space-y-6 pb-8"><Link to="/client/proposals" className="text-sm font-semibold text-[#a87609]">Back to proposals</Link><header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-semibold uppercase tracking-[.16em] text-[#a87609]">{providerLabel(proposal)}</p><h1 className="mt-2 text-3xl font-bold text-[#10243e]">Proposal from {proposal.provider.name}</h1><p className="mt-2 text-sm text-slate-600">For {proposal.request?.title ?? 'your project request'}</p></div><span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${tone(proposal.status)}`}>{humanize(proposal.status)}</span></div></header>
    {error ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p> : null}
    {result ? <section role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900"><h2 className="font-bold">Proposal accepted</h2><p className="mt-1 text-sm">{result.message || 'Your project and contract have been created.'}</p><div className="mt-4 flex flex-wrap gap-3">{result.contract.project ? <Link className="rounded-lg bg-[#10243e] px-4 py-2 text-sm font-semibold text-white" to={`/client/projects/${result.contract.project.id}`}>View Project</Link> : null}<Link className="rounded-lg border border-[#10243e] px-4 py-2 text-sm font-semibold text-[#10243e]" to={`/client/contracts/${result.contract.id}`}>View Contract</Link></div></section> : null}
    <section className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2"><Info label="Project request" value={proposal.request?.title ?? 'Unavailable'} /><Info label="Provider" value={`${proposal.provider.name} · ${providerLabel(proposal)}`} /><Info label="Proposed amount" value={money(proposal.amount)} /><Info label="Estimated timeline" value={proposal.timeline_days ? `${proposal.timeline_days} days` : 'Not specified'} /><Info label="Submitted" value={date(proposal.submitted_at ?? proposal.created_at)} /><Info label="Valid until" value={date(proposal.valid_until)} /><Info label="Proposal notes" value={proposal.summary ?? 'No proposal notes provided.'} wide /><Info label="Methodology" value={proposal.methodology ?? 'No methodology provided.'} wide /></section>
    {proposal.can_accept ? <Button onClick={() => setConfirming(true)} disabled={accepting}>Accept Proposal</Button> : <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">This proposal is not currently eligible for acceptance.</p>}
    <Modal isOpen={confirming} onClose={() => !accepting && setConfirming(false)} title="Accept this proposal?" description="This selects the proposal for the request and may reject competing proposals." footer={<div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setConfirming(false)} disabled={accepting}>Cancel</Button><Button onClick={() => void accept()} disabled={accepting}>{accepting ? 'Accepting…' : 'Accept Proposal'}</Button></div>}><p className="text-sm text-slate-600">A project and contract will be created or reused by BONYAN.</p></Modal>
  </div>;
};

const Info = ({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) => <div className={wide ? 'md:col-span-2' : ''}><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{value}</dd></div>;
