import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui';
import { OfficeApiError } from '@/lib/office-api';
import { formatIndependentMoney, getIndependentInvoice, type IndependentInvoiceDetail } from '@/lib/independent-financial-api';

const date = (value: string | null) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value)) : '—';
const label = (value: string) => value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export const IndependentEngineerInvoiceDetailPage = () => {
  const { id } = useParams();
  const invoiceId = Number(id);
  const [data, setData] = useState<IndependentInvoiceDetail>();
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!Number.isInteger(invoiceId) || invoiceId <= 0) { setError('This invoice is unavailable.'); return; }
    setError('');
    try { setData(await getIndependentInvoice(invoiceId)); }
    catch (reason) {
      const status = reason instanceof OfficeApiError ? reason.status : 0;
      setError(status === 403 || status === 404 ? 'This invoice is unavailable.' : 'We could not load this invoice. Please try again.');
    }
  }, [invoiceId]);
  useEffect(() => { void load(); }, [load]);

  if (!data && !error) return <section role="status" aria-label="Loading invoice" className="rounded-2xl border p-6">Loading invoice…</section>;
  if (!data) return <section role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800"><h1 className="text-xl font-bold">Invoice unavailable</h1><p className="mt-2">{error}</p><div className="mt-5 flex gap-3"><Button variant="outline" onClick={() => void load()}>Retry</Button><Link to="/engineer/independent/financial" className="rounded-lg border border-current px-4 py-2 text-sm font-semibold">Back to Financial</Link></div></section>;

  const { invoice, payments, currency } = data;
  return <div className="mx-auto max-w-4xl space-y-6 pb-8"><Link to="/engineer/independent/financial" className="text-sm font-semibold text-[#a87609]">Back to Financial</Link><header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Manual invoice record</p><div className="mt-3 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-3xl font-bold text-[#14213d] dark:text-white">Invoice {invoice.number}</h1><p className="mt-2 text-slate-600 dark:text-slate-300">Issued {date(invoice.issued_at)} · Due {date(invoice.due_at)}</p></div><p className="rounded-full bg-slate-100 px-3 py-1.5 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-100">{label(invoice.contract.status)}</p></div></header>
    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Amount label="Subtotal" value={formatIndependentMoney(invoice.subtotal, currency)} /><Amount label="Tax" value={formatIndependentMoney(invoice.tax, currency)} /><Amount label="Paid manually" value={formatIndependentMoney(invoice.paid_amount, currency)} /><Amount label="Outstanding" value={formatIndependentMoney(invoice.outstanding_amount, currency)} /></section>
    <section className="grid gap-5 lg:grid-cols-2"><article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><h2 className="font-bold text-[#14213d] dark:text-white">Invoice total</h2><p className="mt-3 text-2xl font-bold text-[#14213d] dark:text-white">{formatIndependentMoney(invoice.total, currency)}</p><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Payments are recorded offline and manually. BONYAN does not process online payments.</p></article><article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><h2 className="font-bold text-[#14213d] dark:text-white">Related work</h2><p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{invoice.project?.title ?? 'Project unavailable'}</p>{invoice.client && <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Client: {invoice.client.name}</p>}<div className="mt-4 flex flex-wrap gap-4"><Link to={`/engineer/independent/contracts/${invoice.contract.id}`} className="text-sm font-semibold text-[#a87609]">Open contract</Link>{invoice.project && <Link to={`/engineer/independent/projects/${invoice.project.id}`} className="text-sm font-semibold text-[#a87609]">Open project</Link>}</div></article></section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><h2 className="font-bold text-[#14213d] dark:text-white">Manual payment history</h2>{payments.data.length ? <div className="mt-4 space-y-3">{payments.data.map((payment) => <article key={payment.id} className="flex justify-between gap-4 rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700"><div><p className="font-semibold text-[#14213d] dark:text-white">Manual payment</p><p className="text-slate-500">{date(payment.paid_at ?? payment.recorded_at)}</p>{payment.note && <p className="mt-1 text-slate-600 dark:text-slate-300">{payment.note}</p>}</div><p className="font-bold text-[#14213d] dark:text-white">{formatIndependentMoney(payment.amount, currency)}</p></article>)}</div> : <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">No paid manual payments have been recorded for this invoice.</p>}</section>
  </div>;
};

const Amount = ({ label: title, value }: { label: string; value: string }) => <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs uppercase tracking-wide text-slate-500">{title}</p><p className="mt-2 text-xl font-bold text-[#14213d] dark:text-white">{value}</p></article>;
