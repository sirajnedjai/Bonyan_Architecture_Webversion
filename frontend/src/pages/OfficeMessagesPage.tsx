import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { OfficeApiError, officeApi, officeMutation } from '@/lib/office-api';

type Conversation = { id: number; title: string; participants: Array<{ id: number; name: string }>; last_message: { body_preview: string; sent_at: string } | null };
type Thread = { conversation: { id: number; title: string; participants: Array<{ id: number; name: string }> }; messages: { data: Array<{ id: number; body: string; sent_at: string; mine: boolean; sender: { id: number; name: string } }> } };

export const OfficeMessagesPage = () => {
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [listError, setListError] = useState('');
  const [selected, setSelected] = useState<number | null>(null);
  const [thread, setThread] = useState<Thread | null>(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const loadConversations = useCallback(async () => {
    setListError('');
    try { setConversations((await officeApi<{ conversations: { data: Conversation[] } }>('/messages')).conversations.data); }
    catch { setListError('Unable to load conversations.'); }
  }, []);
  const loadThread = useCallback(async (conversationId: number) => {
    setSelected(conversationId); setThread(null); setThreadError(''); setThreadLoading(true);
    try { setThread(await officeApi<Thread>(`/messages/${conversationId}`)); }
    catch (error) { setThreadError(error instanceof OfficeApiError && error.status === 404 ? 'This conversation is unavailable.' : 'Unable to load this conversation.'); }
    finally { setThreadLoading(false); }
  }, []);
  useEffect(() => { void loadConversations(); }, [loadConversations]);
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected || !body.trim() || sending) return;
    setSending(true); setThreadError('');
    try {
      await officeMutation(`/messages/${selected}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: body.trim() }) });
      setBody(''); await Promise.all([loadThread(selected), loadConversations()]);
    } catch { setThreadError('Unable to send message.'); }
    finally { setSending(false); }
  };
  return <div className="space-y-6"><header><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Office workspace</p><h1 className="mt-2 text-3xl font-bold text-[#14213d]">Messages</h1><p className="mt-2 text-slate-600">Continue conversations already associated with your Office work.</p></header><div className="grid min-h-[520px] overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-[320px_1fr]"><aside className="border-b p-4 lg:border-b-0 lg:border-r"><h2 className="font-bold text-[#14213d]">Conversations</h2>{conversations === null && !listError ? <p role="status" className="mt-4 text-sm text-slate-500">Loading conversations…</p> : listError ? <div role="alert" className="mt-4 text-sm text-rose-700"><p>{listError}</p><button type="button" onClick={() => void loadConversations()} className="mt-2 rounded border border-rose-300 px-2 py-1 font-semibold">Retry</button></div> : conversations?.length ? conversations.map((conversation) => <button key={conversation.id} type="button" onClick={() => void loadThread(conversation.id)} className={`mt-3 block w-full rounded-lg p-3 text-left text-sm ${selected === conversation.id ? 'bg-amber-50 text-[#14213d]' : 'hover:bg-slate-50'}`}><p className="font-semibold">{conversation.title}</p><p className="mt-1 truncate text-slate-500">{conversation.last_message?.body_preview ?? 'No messages yet'}</p></button>) : <p className="mt-4 text-sm text-slate-500">No conversations are available.</p>}</aside><section className="flex min-h-[420px] flex-col p-5">{threadLoading ? <p role="status" className="text-sm text-slate-500">Loading conversation…</p> : threadError ? <div role="alert" className="text-sm text-rose-700"><p>{threadError}</p>{selected ? <button type="button" onClick={() => void loadThread(selected)} className="mt-2 rounded border border-rose-300 px-2 py-1 font-semibold">Retry</button> : null}</div> : thread ? <><div className="border-b pb-3 font-bold text-[#14213d]">{thread.conversation.title}</div><div className="flex-1 space-y-3 py-5">{thread.messages.data.length ? thread.messages.data.map((message) => <article key={message.id} className={`max-w-xl rounded-lg p-3 ${message.mine ? 'ml-auto bg-amber-50' : 'bg-slate-100'}`}><p className="text-xs font-semibold text-slate-500">{message.sender.name}</p><p className="mt-1 text-sm">{message.body}</p></article>) : <p className="text-sm text-slate-500">No messages yet.</p>}</div><form onSubmit={send} className="flex gap-2"><label className="sr-only" htmlFor="office-message-body">Message</label><input id="office-message-body" value={body} onChange={(event) => setBody(event.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2" placeholder="Write a message"/><button disabled={sending || !body.trim()} className="rounded-lg bg-[#10243e] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{sending ? 'Sending…' : 'Send'}</button></form></> : <p className="text-sm text-slate-500">Select a conversation to view messages.</p>}</section></div></div>;
};
