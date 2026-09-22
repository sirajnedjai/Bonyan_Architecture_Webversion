import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { OfficeApiError } from '@/lib/office-api';
import { formatOfficeMoney } from '@/lib/office-financial-api';
import {
  getOfficeProjectRequestProposal,
  saveOfficeProjectRequestProposal,
  type OfficeProposalEditorData,
  type OfficeProposalInput,
} from '@/lib/office-project-requests-api';

const emptyForm = (): OfficeProposalInput => ({ amount: '', timeline_days: '', summary: '', methodology: '', valid_until: '', engineer_ids: [], submit: true });

export const OfficeProposalEditorPage = () => {
  const { id } = useParams();
  const requestId = Number(id);
  const navigate = useNavigate();
  const [data, setData] = useState<OfficeProposalEditorData | null>(null);
  const [form, setForm] = useState<OfficeProposalInput>(emptyForm);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!Number.isInteger(requestId)) { setError('This project request is unavailable.'); return; }
    setError('');
    try {
      const response = await getOfficeProjectRequestProposal(requestId);
      setData(response);
      const proposal = response.proposal;
      setForm(proposal ? {
        amount: proposal.amount,
        timeline_days: String(proposal.timeline_days ?? ''),
        summary: proposal.summary ?? '',
        methodology: proposal.methodology ?? '',
        valid_until: proposal.valid_until ?? '',
        engineer_ids: proposal.engineers.map((engineer) => engineer.engineer_id),
        submit: proposal.status !== 'draft',
      } : emptyForm());
    } catch { setError('Unable to load this project request.'); }
  }, [requestId]);

  useEffect(() => { void load(); }, [load]);

  const toggleEngineer = (engineerId: number) => setForm((current) => ({
    ...current,
    engineer_ids: current.engineer_ids.includes(engineerId)
      ? current.engineer_ids.filter((value) => value !== engineerId)
      : [...current.engineer_ids, engineerId],
  }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting || !data) return;
    const errors: Record<string, string> = {};
    if (!form.amount.trim()) errors.amount = 'Proposed amount is required.';
    if (!form.timeline_days.trim()) errors.timeline_days = 'Estimated duration is required.';
    if (Object.keys(errors).length) { setFieldErrors(errors); return; }
    setSubmitting(true); setError(''); setFieldErrors({});
    try {
      await saveOfficeProjectRequestProposal(requestId, form);
      navigate(`/office/project-requests/${requestId}`, { replace: true });
    } catch (cause) {
      if (cause instanceof OfficeApiError) {
        setFieldErrors(Object.fromEntries(Object.entries(cause.errors ?? {}).map(([key, messages]) => [key, messages[0] ?? 'Invalid value.'])));
        setError(cause.status === 409 ? 'This request is no longer available for proposals.' : 'Unable to save the proposal.');
      } else setError('Unable to save the proposal.');
    } finally { setSubmitting(false); }
  };

  if (error && !data) return <div className="space-y-5"><Link to="/office/project-requests" className="inline-flex items-center gap-2 text-sm font-semibold text-[#14213d]"><ArrowLeft size={16} />Back to Project Requests</Link><section role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-800"><p>{error}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold">Retry</button></section></div>;
  if (!data) return <div role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-slate-600">Loading proposal form…</div>;
  if (!data.can_edit) return <div className="space-y-5"><Link to={`/office/project-requests/${requestId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#14213d]"><ArrowLeft size={16} />Back to Request</Link><section className="rounded-xl border border-slate-200 bg-white p-6"><h1 className="text-2xl font-bold text-[#14213d]">Proposal is read-only</h1><p className="mt-2 text-sm text-slate-600">This request or proposal can no longer be changed.</p></section></div>;

  const request = data.request;
  return <div className="mx-auto max-w-3xl space-y-6 pb-8"><Link to={`/office/project-requests/${requestId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#14213d]"><ArrowLeft size={16} />Back to Request</Link><header><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Office workspace</p><h1 className="mt-2 text-3xl font-bold text-[#14213d]">{data.proposal ? 'Edit Proposal' : 'Create Proposal'}</h1><p className="mt-2 text-slate-600">{request.title} · {request.client?.name ?? 'Client unavailable'}</p></header><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><dl className="grid gap-4 text-sm sm:grid-cols-2"><div><dt className="text-slate-500">Budget reference</dt><dd className="mt-1 font-semibold text-[#14213d]">{request.budget ? formatOfficeMoney(request.budget, data.currency) : 'Not specified'}</dd></div><div><dt className="text-slate-500">Target date</dt><dd className="mt-1 font-semibold text-[#14213d]">{request.target_execution_date ?? 'Not specified'}</dd></div></dl><p className="mt-4 whitespace-pre-wrap text-sm text-slate-600">{request.description ?? 'No description provided.'}</p></section><form noValidate onSubmit={submit} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="grid gap-5 sm:grid-cols-2"><Field label="Proposed Amount" value={form.amount} inputMode="decimal" error={fieldErrors.amount} onChange={(amount) => setForm({ ...form, amount })}/><Field label="Estimated Delivery Duration (days)" value={form.timeline_days} inputMode="numeric" error={fieldErrors.timeline_days} onChange={(timeline_days) => setForm({ ...form, timeline_days })}/></div><Field label="Proposal Valid Until" type="date" value={form.valid_until} error={fieldErrors.valid_until} onChange={(valid_until) => setForm({ ...form, valid_until })}/><TextArea label="Summary" value={form.summary} onChange={(summary) => setForm({ ...form, summary })}/><TextArea label="Methodology" value={form.methodology} onChange={(methodology) => setForm({ ...form, methodology })}/><fieldset><legend className="text-sm font-semibold text-[#14213d]">Office Engineers</legend><div className="mt-2 space-y-2 rounded-lg border border-slate-200 p-3">{data.engineers.length ? data.engineers.map((engineer) => <label key={engineer.engineer_id} className="flex items-center justify-between gap-3 text-sm"><span><input type="checkbox" className="mr-2" checked={form.engineer_ids.includes(engineer.engineer_id)} onChange={() => toggleEngineer(engineer.engineer_id)}/>{engineer.name}<span className="ml-1 text-slate-500">· {engineer.specialization ?? 'Engineer'}</span></span><span className="text-xs text-slate-500">{engineer.availability ? 'Available' : 'Unavailable'}</span></label>) : <p className="text-sm text-slate-500">No available Office Engineers.</p>}</div></fieldset>{error ? <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}<div className="flex justify-end gap-3"><Link to={`/office/project-requests/${requestId}`} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#14213d]">Cancel</Link><button disabled={submitting} className="rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Submitting…' : data.proposal?.status === 'submitted' ? 'Save Proposal' : 'Submit Proposal'}</button></div></form></div>;
};

const Field = ({ label, value, onChange, error, type = 'text', inputMode }: { label: string; value: string; onChange: (value: string) => void; error?: string; type?: string; inputMode?: 'decimal' | 'numeric' }) => <label className="grid gap-1 text-sm font-semibold text-[#14213d]"><span>{label}</span><input aria-label={label} type={type} inputMode={inputMode} value={value} onChange={(event) => onChange(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"/>{error ? <span className="text-xs text-rose-700">{error}</span> : null}</label>;
const TextArea = ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => <label className="grid gap-1 text-sm font-semibold text-[#14213d]"><span>{label}</span><textarea aria-label={label} rows={4} value={value} onChange={(event) => onChange(event.target.value)} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"/></label>;
