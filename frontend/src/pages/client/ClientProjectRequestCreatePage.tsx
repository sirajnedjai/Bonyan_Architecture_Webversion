import { type FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Building2 } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { ClientApiError, clientApi, clientMutation } from '@/lib/client-api';

type Category = { id: number; name: string };
type Selection = { officeId?: number; officeName?: string; engineerId?: number; engineerName?: string };

export const ClientProjectRequestCreatePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const selection = (location.state ?? {}) as Selection;
  const selectedProfessional = selection.officeName ?? selection.engineerName;
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState({ title: '', description: '', category_id: '', budget: '', target_execution_date: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { clientApi<{ categories: Category[] }>('/categories').then(({ categories: items }) => setCategories(items)).catch(() => setError("We couldn't load project services. Please try again.")); }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(''); setSubmitting(true);
    try {
      await clientMutation('/project-requests', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, category_id: Number(form.category_id), budget: form.budget === '' ? null : Number(form.budget), target_execution_date: form.target_execution_date || null }),
      });
      navigate(ROUTES.clientRequests, { replace: true });
    } catch (caught) {
      setError(caught instanceof ClientApiError && caught.status === 422 ? 'Please review the required request details.' : "We couldn't create your project request. Please try again.");
    } finally { setSubmitting(false); }
  };

  return <div className="mx-auto max-w-3xl space-y-6 pb-8"><header className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#a87609]">Client workspace</p><h1 className="mt-2 text-2xl font-bold text-[#10243e]">New Project Request</h1><p className="mt-2 text-sm text-slate-600">Tell BONYAN professionals about the work you need.</p></div><Link to={ROUTES.clientRequests} aria-label="Back to project requests" className="inline-flex size-10 items-center justify-center rounded-lg border border-slate-200 text-[#10243e] hover:border-[#d6af42] hover:bg-[#fff7dc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58b18]"><ArrowLeft aria-hidden="true" size={19} /></Link></header>{selectedProfessional && <aside className="flex items-center gap-3 rounded-xl border border-[#ecd58d] bg-[#fff9e8] p-4 text-sm text-[#5f4910]"><Building2 aria-hidden="true" size={19} /><span>Preparing a request with <strong>{selectedProfessional}</strong> in context.</span></aside>}<form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Request title</span><input required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#b58b18] focus:ring-2 focus:ring-[#fff1c7]" placeholder="e.g. Villa structural design" /></label><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Service</span><select required value={form.category_id} onChange={(event) => setForm({ ...form, category_id: event.target.value })} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#b58b18] focus:ring-2 focus:ring-[#fff1c7]"><option value="">Select a service</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label></div><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Project details</span><textarea required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} className="min-h-36 rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#b58b18] focus:ring-2 focus:ring-[#fff1c7]" placeholder="Describe the scope, location, and requirements." /></label><div className="grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Budget (optional)</span><input min="0" step="0.01" inputMode="decimal" value={form.budget} onChange={(event) => setForm({ ...form, budget: event.target.value })} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#b58b18] focus:ring-2 focus:ring-[#fff1c7]" placeholder="Your budget" /></label><label className="grid gap-2 text-sm font-semibold text-[#10243e]"><span>Target date (optional)</span><input type="date" value={form.target_execution_date} onChange={(event) => setForm({ ...form, target_execution_date: event.target.value })} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#b58b18] focus:ring-2 focus:ring-[#fff1c7]" /></label></div>{error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}<div className="flex justify-end gap-3"><Link to={ROUTES.clientRequests} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-[#10243e] hover:bg-slate-50">Cancel</Link><button disabled={submitting || !categories.length} className="rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#19385e] disabled:cursor-not-allowed disabled:opacity-60">{submitting ? 'Creating…' : 'Create Project Request'}</button></div></form></div>;
};
