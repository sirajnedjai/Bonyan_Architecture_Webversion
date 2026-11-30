import { type FormEvent, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Building2 } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { ClientApiError, clientApi, clientMutation } from '@/lib/client-api';

type Category = { id: number; name: string };
type Selection = { engineerId?: number; engineerName?: string };

export const ClientProjectRequestCreatePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const selection = (location.state ?? {}) as Selection;
  const officeId = new URLSearchParams(location.search).get('office');
  const [office, setOffice] = useState<{ id: number; name: string } | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({ title: '', description: '', category_id: '', budget: '', target_execution_date: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);
  const submissionKey = useRef(crypto.randomUUID());
  const back = officeId && office ? `/client/find-offices/${office.id}` : selection.engineerId ? `/client/find-engineers/${selection.engineerId}` : ROUTES.clientOffices;

  useEffect(() => {
    let active = true;
    if (!officeId && !selection.engineerId) { navigate(ROUTES.clientOffices, { replace: true, state: { message: 'Select an engineering office to request a project.' } }); return; }
    if (officeId) {
      if (!/^\d+$/.test(officeId) || Number(officeId) < 1) { navigate(ROUTES.clientOffices, { replace: true, state: { message: 'Select an available engineering office.' } }); return; }
      clientApi<{ office: { id: number; name: string } }>(`/offices/${officeId}`).then((result) => { if (active) setOffice(result.office); }).catch((caught) => { if (!active) return; if (caught instanceof ClientApiError && caught.status === 404) navigate(ROUTES.clientOffices, { replace: true, state: { message: 'This office is unavailable. Please select another.' } }); else setError("We couldn't load this office. Please try again."); });
    }
    clientApi<{ categories: Category[] }>('/categories').then(({ categories: items }) => { if (active) setCategories(items); }).catch(() => { if (active) setError("We couldn't load project services. Please try again."); });
    return () => { active = false; };
  }, [officeId, selection.engineerId, navigate]);

  const valid = Boolean(form.title.trim() && form.description.trim() && categories.some((category) => String(category.id) === form.category_id) && (officeId ? office : selection.engineerId));
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid || inFlight.current) return;
    inFlight.current = true; setError(''); setFieldErrors({}); setSubmitting(true);
    try {
      const result = await clientMutation<{ request: { id: number } }>('/project-requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, title: form.title.trim(), description: form.description.trim(), category_id: Number(form.category_id), target_office_id: office?.id ?? null, submission_key: submissionKey.current, budget: form.budget === '' ? null : Number(form.budget), target_execution_date: form.target_execution_date || null }) });
      navigate(`/client/project-requests/${result.request.id}`, { replace: true, state: { message: 'Project request created successfully.' } });
    } catch (caught) {
      if (caught instanceof ClientApiError && caught.status === 422) { setFieldErrors(caught.errors ?? {}); setError('Please review the highlighted request details.'); }
      else setError("We couldn't create your project request. Please try again.");
    } finally { inFlight.current = false; setSubmitting(false); }
  };
  const inputClass = 'rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#b58b18] focus:ring-2 focus:ring-[#fff1c7]';
  const fieldError = (field: string) => fieldErrors[field]?.[0] ? <span role="alert" className="text-xs text-red-700">{fieldErrors[field][0]}</span> : null;
  return <div className="mx-auto max-w-3xl space-y-6 pb-8"><header className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a87609]">Client workspace</p><h1 className="mt-2 text-2xl font-bold text-[#10243e]">New Project Request</h1><p className="mt-2 text-sm text-slate-600">Tell BONYAN professionals about the work you need.</p></div><Link to={back} aria-label="Back" className="inline-flex size-10 items-center justify-center rounded-lg border border-slate-200 text-[#10243e]"><ArrowLeft aria-hidden="true" size={19} /></Link></header>{office || selection.engineerName ? <aside className="flex items-center gap-3 rounded-xl border border-[#ecd58d] bg-[#fff9e8] p-4 text-sm text-[#5f4910]"><Building2 aria-hidden="true" size={19} /><span>Preparing a request with <strong>{office?.name ?? selection.engineerName}</strong> in context.</span></aside> : officeId ? <p role="status">Loading office…</p> : null}<form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Request title</span><input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className={inputClass} />{fieldError('title')}</label><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Service</span><select required value={form.category_id} onChange={(event) => setForm({ ...form, category_id: event.target.value })} className={inputClass}><option value="">Select a service</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>{fieldError('category_id')}</label></div><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Project details</span><textarea required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className={`${inputClass} min-h-36`} />{fieldError('description')}</label><div className="grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Budget (optional)</span><input type="number" min="0" step="0.01" value={form.budget} onChange={(event) => setForm({ ...form, budget: event.target.value })} className={inputClass} />{fieldError('budget')}</label><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Target date (optional)</span><input type="date" value={form.target_execution_date} onChange={(event) => setForm({ ...form, target_execution_date: event.target.value })} className={inputClass} />{fieldError('target_execution_date')}</label></div>{fieldError('target_office_id')}{!valid && <p className="text-sm text-slate-600">Enter a title and project details, and select a service to continue.</p>}{error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}<div className="flex justify-end gap-3"><Link to={back} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#10243e]">Cancel</Link><button disabled={submitting || !valid} className="rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Creating…' : 'Create Project Request'}</button></div></form></div>;
};
