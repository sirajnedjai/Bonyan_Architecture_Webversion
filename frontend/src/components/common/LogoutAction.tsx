import { useEffect, useState } from 'react';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/auth-context';

export const LogoutAction = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape' && !submitting) setOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [submitting]);

  const confirm = async () => {
    if (submitting) return;
    setSubmitting(true); setError('');
    try { await logout(); navigate('/', { replace: true }); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to log out. Please try again.'); setSubmitting(false); }
  };

  return <><button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-[#ffd36a]"><LogOut className="h-5 w-5 text-[#ffd36a]"/>Logout</button>{open && <div role="presentation" onMouseDown={() => !submitting && setOpen(false)} className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4"><section role="dialog" aria-modal="true" aria-labelledby="logout-title" onMouseDown={(event) => event.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 id="logout-title" className="text-xl font-bold text-[#10243e]">Log out?</h2><p className="mt-3 text-sm leading-6 text-slate-600">Are you sure you want to log out of your BONYAN account?</p>{error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}<div className="mt-7 flex justify-end gap-3"><button type="button" disabled={submitting} onClick={() => setOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-[#10243e] disabled:opacity-50">Cancel</button><button type="button" disabled={submitting} onClick={() => void confirm()} className="rounded-lg bg-[#10243e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1a3558] disabled:opacity-60">{submitting ? 'Logging out...' : 'Log out'}</button></div></section></div>}</>;
};
