import {
  type ButtonHTMLAttributes,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
  useCallback,
  useEffect,
  useState,
} from 'react';
import { useParams } from 'react-router-dom';
import { officeApi, officeMutation } from '@/lib/office-api';
export { OfficeAnalyticsPage } from './OfficeAnalyticsPage';

const Heading = ({ title, text }: { title: string; text: string }) => (
  <header>
    <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
      Office workspace
    </p>
    <h1 className="mt-2 text-3xl font-bold text-[#14213d]">{title}</h1>
    <p className="mt-2 text-slate-600">{text}</p>
  </header>
);
const Notice = ({
  children,
  error,
}: {
  children: ReactNode;
  error?: boolean;
}) => (
  <p
    role={error ? 'alert' : undefined}
    className={`rounded-lg border p-4 text-sm ${error ? 'border-red-200 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-600'}`}
  >
    {children}
  </p>
);
const Button = ({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    {...props}
    className="rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
  >
    {children}
  </button>
);
const Input = (props: InputHTMLAttributes<HTMLInputElement>) => (
  <input
    {...props}
    className="rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-[#b4872c]"
  />
);

export { OfficeCalendarPage } from './OfficeCalendarPage';

export { OfficeDocumentsPage } from './OfficeDocumentsPage';

export const OfficeProposalPage = () => {
  const { id } = useParams();
  const [data, setData] = useState<{
    request: { title: string; description: string; budget: string | null };
    proposal: {
      amount: string;
      timeline_days: number;
      summary: string;
      methodology: string;
    } | null;
    engineers: Array<{ id: number; full_name: string; specialization: string }>;
  }>();
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    amount: '',
    timeline_days: '',
    summary: '',
    methodology: '',
    engineer_ids: [] as number[],
  });
  useEffect(() => {
    if (!id) return;
    officeApi<typeof data>(`/requests/${id}/proposal`)
      .then((result) => {
        if (result) {
          setData(result);
          if (result.proposal)
            setForm({
              amount: result.proposal.amount,
              timeline_days: String(result.proposal.timeline_days),
              summary: result.proposal.summary || '',
              methodology: result.proposal.methodology || '',
              engineer_ids: [],
            });
        }
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);
  const save = async (submit: boolean) => {
    try {
      await officeMutation(`/requests/${id}/proposal`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          timeline_days: Number(form.timeline_days),
          amount: Number(form.amount),
          submit,
        }),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to save proposal.');
    }
  };
  if (error && !data) return <Notice error>{error}</Notice>;
  if (!data) return <Notice>Loading proposal workspace…</Notice>;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save(false);
      }}
      className="space-y-6"
    >
      <Heading
        title="Submit Proposal"
        text={`Responding to ${data.request.title}.`}
      />
      {error && <Notice error>{error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-[.8fr_1.2fr]">
        <aside className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-[#14213d]">Request details</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            {data.request.description}
          </p>
          <p className="mt-5 text-sm font-semibold">
            Budget reference: {data.request.budget || 'Not disclosed'}
          </p>
        </aside>
        <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <label className="grid gap-1 text-sm font-medium">
            Estimated amount
            <Input
              required
              type="number"
              min="0"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Timeline (days)
            <Input
              required
              type="number"
              min="1"
              value={form.timeline_days}
              onChange={(e) =>
                setForm({ ...form, timeline_days: e.target.value })
              }
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Engineering approach
            <textarea
              value={form.methodology}
              onChange={(e) =>
                setForm({ ...form, methodology: e.target.value })
              }
              rows={5}
              className="rounded-lg border border-slate-300 p-3"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Executive summary
            <textarea
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              rows={4}
              className="rounded-lg border border-slate-300 p-3"
            />
          </label>
          <fieldset>
            <legend className="text-sm font-medium">Team allocation</legend>
            <div className="mt-2 grid gap-2">
              {data.engineers.map((engineer) => (
                <label
                  key={engineer.id}
                  className="flex items-center gap-2 text-sm"
                >
                  <input
                    type="checkbox"
                    checked={form.engineer_ids.includes(engineer.id)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        engineer_ids: e.target.checked
                          ? [...form.engineer_ids, engineer.id]
                          : form.engineer_ids.filter(
                              (value) => value !== engineer.id,
                            ),
                      })
                    }
                  />
                  {engineer.full_name} — {engineer.specialization}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex gap-3">
            <Button>Save draft</Button>
            <Button type="button" onClick={() => void save(true)}>
              Submit proposal
            </Button>
          </div>
        </section>
      </div>
    </form>
  );
};

export { OfficeRolesPermissionsPage as OfficeTeamRolesPage } from './OfficeRolesPermissionsPage';

/* export const OfficeSecurityPage = () => {
  const [data, setData] = useState<{
    sessions: Array<{
      id: string;
      ip_address: string;
      user_agent: string;
      last_activity: number;
    }>;
    security_events: {
      data: Array<{ id: number; type: string; occurred_at: string }>;
    };
  }>();
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const load = () =>
    officeApi<typeof data>('/security')
      .then(setData)
      .catch((e: Error) => setError(e.message));
  useEffect(() => {
    void load();
  }, []);
  const change = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await officeMutation('/security/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      setForm({
        current_password: '',
        password: '',
        password_confirmation: '',
      });
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to change password.');
    }
  };
  if (!data) return <Notice>{error || 'Loading security controls…'}</Notice>;
  return (
    <div className="space-y-6">
      <Heading
        title="Security & Access"
        text="Password controls, active sessions, and recorded Office security events."
      />
      {error && <Notice error>{error}</Notice>}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={change}
          className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="font-bold text-[#14213d]">
            <LockKeyhole className="mr-2 inline h-4 w-4" />
            Change password
          </h2>
          <Input
            required
            type="password"
            placeholder="Current password"
            value={form.current_password}
            onChange={(e) =>
              setForm({ ...form, current_password: e.target.value })
            }
          />
          <Input
            required
            type="password"
            placeholder="New password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <Input
            required
            type="password"
            placeholder="Confirm new password"
            value={form.password_confirmation}
            onChange={(e) =>
              setForm({ ...form, password_confirmation: e.target.value })
            }
          />
          <Button>Update password</Button>
        </form>
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold text-[#14213d]">Active sessions</h2>
          {data.sessions.map((session) => (
            <div
              key={session.id}
              className="mt-4 flex justify-between gap-4 text-sm"
            >
              <span>
                {session.user_agent || 'Unknown device'} ·{' '}
                {session.ip_address || 'Unknown IP'}
              </span>
              <button
                onClick={() =>
                  void officeMutation(`/security/sessions/${session.id}`, {
                    method: 'DELETE',
                  })
                    .then(load)
                    .catch((e: Error) => setError(e.message))
                }
                className="text-red-700"
              >
                Revoke
              </button>
            </div>
          ))}
        </section>
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold text-[#14213d]">Security audit log</h2>
        {data.security_events.data.length ? (
          data.security_events.data.map((item) => (
            <p key={item.id} className="mt-3 text-sm text-slate-600">
              {item.type.replace(/_/g, ' ')} ·{' '}
              {new Date(item.occurred_at).toLocaleString()}
            </p>
          ))
        ) : (
          <p className="mt-3 text-sm text-slate-500">
            No Office security events recorded yet.
          </p>
        )}
      </section>
    </div>
  );
}; */

export { OfficeSecurityPage } from './OfficeSecurityPage';

export { OfficeSettingsPage } from './OfficeSettingsPage';

export const OfficeMessagesPage = () => {
  const [conversations, setConversations] = useState<
    Array<{
      id: number;
      title: string;
      participants: Array<{ id: number; name: string }>;
      last_message: { body_preview: string; sent_at: string } | null;
    }>
  >([]);
  const [selected, setSelected] = useState<number>();
  const [thread, setThread] = useState<{
    conversation: { id: number; title: string; participants: Array<{ id: number; name: string }> };
    messages: { data: Array<{
      id: number;
      body: string;
      sent_at: string;
      mine: boolean;
      sender: { id: number; name: string };
    }> };
  }>();
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(() =>
    officeApi<{ conversations: { data: typeof conversations } }>('/messages')
      .then((data) => setConversations(data.conversations.data))
      .catch(() => setError('Unable to load conversations.')), []);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    if (selected)
      officeApi<typeof thread>(`/messages/${selected}`)
        .then((data) => setThread(data))
        .catch(() => setError('Unable to load this conversation.'));
  }, [selected]);
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected || !body.trim()) return;
    try {
      await officeMutation(`/messages/${selected}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      });
      setBody('');
      const data = await officeApi<typeof thread>(`/messages/${selected}`);
      setThread(data);
      load();
    } catch {
      setError('Unable to send message.');
    }
  };
  return (
    <div className="space-y-6">
      <Heading
        title="Messages"
        text="Office conversations are loaded from BONYAN’s existing conversation records."
      />
      {error && <Notice error>{error}</Notice>}
      <div className="grid min-h-[520px] overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-[320px_1fr]">
        <aside className="border-b p-4 lg:border-b-0 lg:border-r">
          <h2 className="font-bold text-[#14213d]">Conversations</h2>
          {conversations.length ? (
            conversations.map((conversation) => (
              <button
                key={conversation.id}
                onClick={() => setSelected(conversation.id)}
                className={`mt-3 block w-full rounded-lg p-3 text-left text-sm ${selected === conversation.id ? 'bg-amber-50 text-[#14213d]' : 'hover:bg-slate-50'}`}
              >
                <p className="font-semibold">{conversation.title}</p>
                <p className="mt-1 truncate text-slate-500">
                  {conversation.last_message?.body_preview || 'No messages yet'}
                </p>
              </button>
            ))
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              No conversations are available.
            </p>
          )}
        </aside>
        <section className="flex min-h-[420px] flex-col p-5">
          {thread ? (
            <>
              <div className="border-b pb-3 font-bold text-[#14213d]">
                {thread.conversation.title}
              </div>
              <div className="flex-1 space-y-3 py-5">
                {thread.messages.data.map((message) => (
                  <article
                    key={message.id}
                    className="max-w-xl rounded-lg bg-slate-100 p-3"
                  >
                    <p className="text-xs font-semibold text-slate-500">
                      {message.sender.name}
                    </p>
                    <p className="mt-1 text-sm">{message.body}</p>
                  </article>
                ))}
              </div>
              <form onSubmit={send} className="flex gap-2">
                <Input
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write a message"
                />
                <Button>Send</Button>
              </form>
            </>
          ) : (
            <div className="grid flex-1 place-items-center text-sm text-slate-500">
              Select a conversation to view its messages.
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
