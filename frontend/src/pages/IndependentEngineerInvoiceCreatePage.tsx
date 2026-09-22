import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui';
import { OfficeApiError } from '@/lib/office-api';
import { createIndependentInvoice, formatIndependentMoney, getIndependentFinancial, type IndependentFinancialContract } from '@/lib/independent-financial-api';

const today = () => new Date().toISOString().slice(0, 10);

export const IndependentEngineerInvoiceCreatePage = () => {
  const navigate = useNavigate();
  const [contracts, setContracts] = useState<IndependentFinancialContract[]>();
  const [error, setError] = useState('');
  const [form, setForm] = useState({ contract_id: '', subtotal: '', tax: '', due_at: today() });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const load = useCallback(async () => { setError(''); try { const response = await getIndependentFinancial({ per_page: 50 }); setContracts(response.contracts.data.filter((contract) => !contract.invoice_created)); } catch { setError('We could not load eligible contracts. Please try again.'); } }, []);
  useEffect(() => { void load(); }, [load]);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!form.contract_id) next.contract_id = 'Select a contract.';
    if (!form.subtotal || Number(form.subtotal) <= 0) next.subtotal = 'Enter an amount greater than 0.';
    if (!form.due_at) next.due_at = 'Select a due date.';
    setErrors(next); if (Object.keys(next).length || inFlight.current) return;
    inFlight.current = true; setSubmitting(true);
    try { await createIndependentInvoice({ contract_id: Number(form.contract_id), subtotal: form.subtotal, ...(form.tax ? { tax: form.tax } : {}), due_at: form.due_at }); navigate('/engineer/independent/financial', { state: { invoiceCreated: true } }); }
    catch (reason) { const api = reason instanceof OfficeApiError ? reason : undefined; const message = api?.errors ? Object.values(api.errors).flat()[0] : api?.status === 409 ? 'An invoice already exists for this contract.' : 'Unable to create the invoice. Please refresh and try again.'; setErrors({ form: message }); }
    finally { inFlight.current = false; setSubmitting(false); }
  };
  if (error) return <section role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800"><p>{error}</p><Button className="mt-3" variant="outline" onClick={() => void load()}>Retry</Button></section>;
  if (!contracts) return <div aria-busy="true" className="h-64 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />;
  if (!contracts.length) return <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center"><h1 className="text-xl font-bold text-[#14213d]">No eligible contracts</h1><p className="mt-2 text-sm text-slate-600">Invoices can be created for your accepted contracts that do not already have an invoice.</p><Button className="mt-5" variant="outline" onClick={() => navigate('/engineer/independent/financial')}>Back to Financial</Button></section>;
  return <div className="mx-auto max-w-2xl space-y-6 pb-8"><header><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Independent engineer workspace</p><h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">Create Invoice</h1><p className="mt-2 text-slate-600 dark:text-slate-300">Create a financial record for an eligible contract. Payments remain offline and manual.</p></header><form noValidate onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><label className="grid gap-2 text-sm font-semibold text-[#14213d] dark:text-white">Contract<select aria-label="Contract" value={form.contract_id} onChange={(event) => setForm({ ...form, contract_id: event.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal dark:border-slate-700 dark:bg-slate-800"><option value="">Select an eligible contract</option>{contracts.map((contract) => <option key={contract.id} value={contract.id}>{contract.project?.title ?? 'Project unavailable'} — {contract.client?.name ?? 'Client unavailable'} ({formatIndependentMoney(contract.total_amount, 'DZD')})</option>)}</select>{errors.contract_id && <span className="text-sm text-red-700">{errors.contract_id}</span>}</label><label className="grid gap-2 text-sm font-semibold text-[#14213d] dark:text-white">Subtotal (DZD)<input aria-label="Subtotal (DZD)" inputMode="decimal" value={form.subtotal} onChange={(event) => setForm({ ...form, subtotal: event.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal dark:border-slate-700 dark:bg-slate-800" />{errors.subtotal && <span className="text-sm text-red-700">{errors.subtotal}</span>}</label><label className="grid gap-2 text-sm font-semibold text-[#14213d] dark:text-white">Tax (DZD) <span className="font-normal text-slate-500">optional</span><input aria-label="Tax (DZD)" inputMode="decimal" value={form.tax} onChange={(event) => setForm({ ...form, tax: event.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal dark:border-slate-700 dark:bg-slate-800" /></label><label className="grid gap-2 text-sm font-semibold text-[#14213d] dark:text-white">Due date<input aria-label="Due date" type="date" min={today()} value={form.due_at} onChange={(event) => setForm({ ...form, due_at: event.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal dark:border-slate-700 dark:bg-slate-800" />{errors.due_at && <span className="text-sm text-red-700">{errors.due_at}</span>}</label>{errors.form && <p role="alert" className="text-sm text-red-700">{errors.form}</p>}<div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={() => navigate('/engineer/independent/financial')} disabled={submitting}>Cancel</Button><Button type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create Invoice'}</Button></div></form></div>;
};
