import { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { OfficeApiError } from '@/lib/office-api';
import {
  getIndependentVerification,
  submitIndependentVerification,
} from '@/lib/independent-verification-api';
import type { IndependentVerificationResponse } from '@/types/independent-verification';

const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';

export const IndependentEngineerVerificationPage = () => {
  const [verification, setVerification] = useState<IndependentVerificationResponse>();
  const [loadError, setLoadError] = useState('');
  const [note, setNote] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submitInFlight = useRef(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      setVerification(await getIndependentVerification());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Unable to load verification status.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const canSubmit = verification?.status === 'not_submitted' || verification?.status === 'rejected';
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = note.trim();
    setFieldError('');
    setSubmitError('');
    setSuccess('');
    if (!trimmed) { setFieldError('Please provide verification details.'); return; }
    if (trimmed.length > 3000) { setFieldError('Verification details must be 3000 characters or fewer.'); return; }
    if (submitInFlight.current) return;
    submitInFlight.current = true;
    setSubmitting(true);
    try {
      await submitIndependentVerification({ note: trimmed });
      setNote('');
      setSuccess('Your verification request has been submitted.');
      await load();
    } catch (error) {
      const apiError = error instanceof OfficeApiError ? error : undefined;
      setSubmitError(apiError?.errors?.note?.[0] ?? (error instanceof Error ? error.message : 'Unable to submit verification.'));
    } finally { submitInFlight.current = false; setSubmitting(false); }
  };

  if (!verification) return <section className={card}>{loadError ? <><p role="alert">Unable to load verification status.</p><button type="button" onClick={() => void load()} className="mt-3 rounded-lg bg-[#10243e] px-3 py-2 text-sm font-semibold text-white">Retry</button></> : <p aria-busy="true">Loading verification status…</p>}</section>;

  const status = verification.approved || verification.status === 'approved' ? 'approved' : verification.status;
  return <div className="mx-auto max-w-3xl space-y-6 pb-8">
    <header><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a87609]">Engineer Workspace</p><h1 className="mt-1 text-2xl font-bold text-[#10243e] dark:text-white">Verification</h1><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Complete verification to submit proposals to client project requests.</p></header>
    {success && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
    {status === 'approved' ? <section className={card}><ShieldCheck className="text-emerald-700" /><h2 className="mt-3 text-lg font-bold text-[#10243e] dark:text-white">Your professional profile is verified.</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">You can submit proposals to client project requests.</p></section> : status === 'submitted' || status === 'under_review' ? <section className={card}><h2 className="text-lg font-bold text-[#10243e] dark:text-white">Your verification request is under review.</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Proposal submission remains unavailable until your profile is approved.</p>{verification.note && <p className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200">{verification.note}</p>}</section> : <section className={card}><h2 className="text-lg font-bold text-[#10243e] dark:text-white">{status === 'rejected' ? 'Your verification request needs to be submitted again.' : 'Submit your verification request'}</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Provide the professional details you want reviewed. Documents are not collected through this request.</p><form onSubmit={submit} className="mt-5 grid gap-3"><label className="grid gap-2 text-sm font-semibold text-[#10243e] dark:text-white">Verification details<textarea aria-describedby={fieldError ? 'verification-note-error' : undefined} value={note} onChange={(event) => setNote(event.target.value)} maxLength={3000} rows={7} className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white" /></label>{fieldError && <p id="verification-note-error" role="alert" className="text-sm text-rose-700">{fieldError}</p>}{submitError && <p role="alert" className="text-sm text-rose-700">{submitError}</p>}<button disabled={submitting || !canSubmit} className="w-fit rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{submitting ? 'Submitting…' : status === 'rejected' ? 'Resubmit verification' : 'Submit verification'}</button></form></section>}
  </div>;
};
