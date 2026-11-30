import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui';
import { getAdminSupportTicket, getAdminSupportTickets, replyAdminSupportTicket, updateAdminSupportStatus, type AdminSupportTicket } from '@/lib/admin-api';

const card = 'rounded-xl border border-slate-200 bg-white p-6';
const label = (value: string) => value.replace(/_/g, ' ');

export function AdminSupportListPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Awaited<ReturnType<typeof getAdminSupportTickets>>>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true; setData(undefined); setError(false);
    getAdminSupportTickets(page).then((result) => { if (active) setData(result); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [page, retry]);
  return <div className="space-y-6"><header><h1 className="text-3xl font-bold text-[#14213d]">Support tickets</h1><p className="mt-2 text-slate-600">Review and respond to client support requests.</p></header>
    {error ? <section role="alert" className={card}>Unable to load tickets. <Button variant="outline" onClick={() => setRetry((value) => value + 1)}>Retry</Button></section> : !data ? <p role="status">Loading tickets…</p> : <>
      {data.tickets.data.length ? <section className="space-y-3">{data.tickets.data.map((ticket) => <article key={ticket.id} className={card}><div className="flex flex-wrap justify-between gap-3"><div><p className="text-sm text-amber-700">{ticket.reference}</p><h2 className="font-bold text-[#14213d]">{ticket.subject}</h2><p className="text-sm text-slate-600">{ticket.client.name} · {label(ticket.priority)} priority · {label(ticket.status)}</p></div><Link className="font-semibold text-amber-700" to={`/admin/support/${ticket.id}`}>View ticket</Link></div></article>)}</section> : <section className={card}>No support tickets yet.</section>}
      <nav aria-label="Support ticket pages" className="flex items-center gap-3"><Button variant="outline" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><span>Page {data.tickets.current_page} of {data.tickets.last_page}</span><Button variant="outline" disabled={page >= data.tickets.last_page} onClick={() => setPage((value) => value + 1)}>Next</Button></nav>
    </>}
  </div>;
}

export function AdminSupportDetailPage() {
  const { ticketId = '' } = useParams();
  const [ticket, setTicket] = useState<AdminSupportTicket>();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [body, setBody] = useState('');
  const [pending, setPending] = useState(false);
  const sending = useRef(false);
  const load = useCallback(async () => { setError(''); try { setTicket((await getAdminSupportTicket(ticketId)).ticket); } catch { setError('Unable to load this support ticket.'); } }, [ticketId]);
  useEffect(() => { void load(); }, [load]);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); const trimmed = body.trim();
    if (!trimmed || sending.current) return;
    sending.current = true; setPending(true); setError(''); setMessage('');
    try { setTicket((await replyAdminSupportTicket(ticketId, trimmed)).ticket); setBody(''); setMessage('Reply sent.'); }
    catch { setError('Unable to send your reply. The ticket may be closed.'); }
    finally { sending.current = false; setPending(false); }
  };
  const changeStatus = async (status: string) => {
    if (sending.current) return;
    sending.current = true; setPending(true); setError(''); setMessage('');
    try { setTicket((await updateAdminSupportStatus(ticketId, status)).ticket); setMessage('Status updated.'); }
    catch { setError('Unable to update the ticket status.'); }
    finally { sending.current = false; setPending(false); }
  };
  if (!ticket) return <div className={card}>{error ? <div role="alert">{error} <Button variant="outline" onClick={() => void load()}>Retry</Button></div> : <p role="status">Loading ticket…</p>}</div>;
  const closed = ['closed', 'resolved'].includes(ticket.status);
  return <div className="space-y-6"><Link className="font-semibold text-amber-700" to="/admin/support">Back to support tickets</Link><header className={card}><p className="text-sm text-amber-700">{ticket.reference}</p><h1 className="text-3xl font-bold text-[#14213d]">{ticket.subject}</h1><p className="mt-2 text-slate-600">{ticket.client.name} · {label(ticket.priority)} priority</p><p className="mt-5 whitespace-pre-wrap">{ticket.body}</p></header>
    {error && <p role="alert" className="text-red-700">{error}</p>}{message && <p role="status" className="text-emerald-700">{message}</p>}
    <section className={card}><label className="grid max-w-xs gap-2 font-semibold">Ticket status<select value={ticket.status} disabled={pending} onChange={(event) => void changeStatus(event.target.value)} className="rounded-lg border p-2 font-normal">{['open', 'in_progress', 'awaiting_reply', 'resolved', 'closed'].map((status) => <option key={status} value={status}>{label(status)}</option>)}</select></label></section>
    <section className={card}><h2 className="text-xl font-bold">Conversation</h2>{ticket.replies?.length ? <div className="mt-4 space-y-3">{ticket.replies.map((reply) => <article key={reply.id} className="rounded-lg bg-slate-50 p-4"><p className="font-semibold">{reply.sender.name} · {reply.sender.type === 'client' ? 'Client' : 'Support'}</p><p className="mt-2 whitespace-pre-wrap">{reply.body}</p></article>)}</div> : <p className="mt-3 text-slate-600">No replies yet.</p>}</section>
    {closed ? <p className={card}>This ticket is closed.</p> : <form className={card} onSubmit={submit}><label className="grid gap-2 font-semibold">Reply<textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={10000} required disabled={pending} className="min-h-32 rounded-lg border p-3 font-normal" /></label><Button className="mt-4" type="submit" disabled={pending || !body.trim()}>{pending ? 'Sending…' : 'Send reply'}</Button></form>}
  </div>;
}
