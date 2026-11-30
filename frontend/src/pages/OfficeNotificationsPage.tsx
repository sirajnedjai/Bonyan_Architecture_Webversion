import { useCallback, useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { listOfficeNotifications, markOfficeNotificationRead, type OfficeNotification } from '@/lib/office-notifications-api';

const dateTime = (value: string | null) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '';

export const OfficeNotificationsPage = () => {
  const [notifications, setNotifications] = useState<OfficeNotification[] | null>(null);
  const [error, setError] = useState('');
  const [reading, setReading] = useState<number | null>(null);
  const load = useCallback(async () => {
    setError('');
    try { setNotifications((current) => current === null ? null : current); setNotifications((await listOfficeNotifications()).notifications.data); }
    catch { setError('Unable to load notifications.'); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const markRead = async (notification: OfficeNotification) => {
    if (notification.read_at || reading !== null) return;
    setReading(notification.id); setError('');
    try {
      const result = await markOfficeNotificationRead(notification.id);
      setNotifications((current) => current?.map((item) => item.id === notification.id ? result.notification : item) ?? null);
    } catch { setError('Unable to mark this notification as read.'); }
    finally { setReading(null); }
  };
  if (notifications === null && !error) return <div role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-slate-600">Loading notifications…</div>;
  if (error && notifications === null) return <section role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-800"><p>{error}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-lg border border-rose-300 px-3 py-2 text-sm font-semibold">Retry</button></section>;
  return <div className="mx-auto max-w-4xl space-y-6"><header><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Office workspace</p><h1 className="mt-2 text-3xl font-bold text-[#14213d]">Notifications</h1><p className="mt-2 text-slate-600">Updates relevant to your Office account.</p></header>{error ? <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</p> : null}{notifications?.length ? <section className="divide-y overflow-hidden rounded-xl border border-slate-200 bg-white">{notifications.map((notification) => <article key={notification.id} className={`p-5 ${notification.read_at ? '' : 'bg-amber-50/70'}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold text-[#14213d]">{notification.title}</p>{notification.body ? <p className="mt-1 text-sm text-slate-600">{notification.body}</p> : null}<p className="mt-2 text-xs text-slate-500">{dateTime(notification.created_at)}</p>{notification.project_request_id ? <Link className="mt-2 block text-sm font-semibold underline" to={`/office/project-requests/${notification.project_request_id}`}>View project request</Link> : null}{notification.invitation ? <p className="mt-2 text-sm">Status: {notification.invitation.status} · <Link className="font-semibold underline" to="/office/engineers">View Team Management</Link></p> : null}</div>{notification.read_at ? <span className="text-xs font-semibold text-slate-500">Read</span> : <button type="button" disabled={reading === notification.id} onClick={() => void markRead(notification)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-[#14213d] disabled:opacity-60">{reading === notification.id ? 'Marking read…' : 'Mark as read'}</button>}</div></article>)}</section> : <section className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center"><Bell className="mx-auto text-[#b4872c]"/><h2 className="mt-3 text-lg font-bold text-[#14213d]">No notifications yet.</h2><p className="mt-2 text-sm text-slate-600">Office updates will appear here.</p></section>}</div>;
};
