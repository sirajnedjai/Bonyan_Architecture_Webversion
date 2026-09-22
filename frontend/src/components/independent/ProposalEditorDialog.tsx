import { useEffect, useState, type ReactNode } from 'react';
import { Loader2, Send, X } from 'lucide-react';
import { OfficeApiError } from '@/lib/office-api';
import {
  getIndependentProposal,
  saveIndependentProposal,
} from '@/lib/independent-project-requests-api';
import type {
  IndependentProposal,
  IndependentProposalInput,
} from '@/types/independent-project-requests';

type ProposalRequestContext = { id: number; title: string };
type EditorForm = {
  amount: string;
  timeline_days: string;
  valid_until: string;
  summary: string;
  methodology: string;
};

const input =
  'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#b4872c] focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-amber-950';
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

export const ProposalEditorDialog = ({
  request,
  proposalId,
  currency,
  onClose,
  onSaved,
}: {
  request: ProposalRequestContext;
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
    const payload: IndependentProposalInput = {
      project_request_id: request.id,
      amount: form.amount.trim(),
      timeline_days: Number.parseInt(form.timeline_days, 10),
      valid_until: form.valid_until,
      summary: form.summary.trim() || null,
      methodology: form.methodology.trim() || null,
      submit,
    };
    try {
      await saveIndependentProposal(payload);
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
        const fields: Partial<Record<keyof EditorForm, string>> = {};
        const keys: Record<string, keyof EditorForm> = {
          amount: 'amount',
          timeline_days: 'timeline_days',
          valid_until: 'valid_until',
          summary: 'summary',
          methodology: 'methodology',
        };
        Object.entries(apiError?.errors ?? {}).forEach(([key, messages]) => {
          if (keys[key])
            fields[keys[key]] = messages[0] ?? 'Please check this field.';
        });
        setFieldErrors(fields);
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
  const readOnly = proposal && !proposal.can_edit;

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
      This proposal is {proposal.status.replace(/_/g, ' ')} and read-only.
    </p>
    <dl className="grid gap-3 sm:grid-cols-2">
      <div>
        <dt className="text-slate-500">Proposal Amount</dt>
        <dd className="font-semibold">
          {new Intl.NumberFormat(undefined, {
            maximumFractionDigits: 2,
          }).format(Number(proposal.amount))}{' '}
          {currency}
        </dd>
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
