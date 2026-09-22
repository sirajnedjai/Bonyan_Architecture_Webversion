import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ArrowLeft, RefreshCw, Send } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui';
import { formatCalendarDate, formatCalendarTime } from '@/lib/calendar-dates';
import {
  getIndependentConversation,
  getIndependentConversations,
  sendIndependentMessage,
} from '@/lib/independent-messages-api';
import { OfficeApiError } from '@/lib/office-api';
import type {
  IndependentConversationDetail,
  IndependentConversationListItem,
  IndependentMessage,
} from '@/types/independent-messages';

const timezone = 'UTC';
const conversationTitle = (
  conversation: Pick<IndependentConversationListItem, 'title' | 'participants'>,
) =>
  conversation.title?.trim() ||
  conversation.participants
    .map((participant) => participant.name)
    .filter(Boolean)
    .join(', ') ||
  'Conversation';
const timestamp = (value: string | null) =>
  value
    ? `${formatCalendarDate(value, timezone)} · ${formatCalendarTime(value, timezone)}`
    : 'Date unavailable';
const uniqueChronological = (messages: IndependentMessage[]) =>
  [...new Map(messages.map((message) => [message.id, message])).values()].sort(
    (left, right) =>
      new Date(left.sent_at ?? 0).getTime() -
      new Date(right.sent_at ?? 0).getTime(),
  );

export const IndependentEngineerMessagesPage = () => {
  const { conversationId: rawConversationId } = useParams();
  const navigate = useNavigate();
  const conversationId = rawConversationId ? Number(rawConversationId) : null;
  const [conversations, setConversations] = useState<
    IndependentConversationListItem[]
  >([]);
  const [conversationPage, setConversationPage] = useState(1);
  const [conversationLastPage, setConversationLastPage] = useState(1);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState(false);
  const [thread, setThread] = useState<IndependentConversationDetail | null>(
    null,
  );
  const [messages, setMessages] = useState<IndependentMessage[]>([]);
  const [messagePage, setMessagePage] = useState(1);
  const [messageLastPage, setMessageLastPage] = useState(1);
  const [threadLoading, setThreadLoading] = useState(false);
  const [threadError, setThreadError] = useState<'error' | 'not_found' | null>(
    null,
  );
  const [olderLoading, setOlderLoading] = useState(false);
  const [body, setBody] = useState('');
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);
  const latestRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(
    async (page = conversationPage) => {
      setListLoading(true);
      setListError(false);
      try {
        const response = await getIndependentConversations({ page });
        setConversations(response.conversations.data);
        setConversationPage(response.conversations.current_page);
        setConversationLastPage(response.conversations.last_page);
      } catch {
        setListError(true);
      } finally {
        setListLoading(false);
      }
    },
    [conversationPage],
  );

  useEffect(() => {
    void loadConversations(conversationPage);
  }, [conversationPage, loadConversations]);

  const loadThread = useCallback(
    async (id: number, page = 1, older = false) => {
      if (older) setOlderLoading(true);
      else {
        setThreadLoading(true);
        setThreadError(null);
      }
      try {
        const response = await getIndependentConversation(id, { page });
        const pageMessages = [...response.messages.data].reverse();
        setThread(response.conversation);
        setMessages((current) =>
          uniqueChronological(
            older ? [...pageMessages, ...current] : pageMessages,
          ),
        );
        setMessagePage(response.messages.current_page);
        setMessageLastPage(response.messages.last_page);
      } catch (error) {
        if (!older)
          setThreadError(
            error instanceof OfficeApiError && error.status === 404
              ? 'not_found'
              : 'error',
          );
      } finally {
        setThreadLoading(false);
        setOlderLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    setThread(null);
    setMessages([]);
    setMessagePage(1);
    setMessageLastPage(1);
    setSendError('');
    if (
      conversationId &&
      Number.isInteger(conversationId) &&
      conversationId > 0
    )
      void loadThread(conversationId);
  }, [conversationId, loadThread]);

  useEffect(() => {
    if (messagePage === 1 && messages.length)
      latestRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messagePage, messages.length]);

  const loadOlder = () => {
    if (!conversationId || olderLoading || messagePage >= messageLastPage)
      return;
    void loadThread(conversationId, messagePage + 1, true);
  };
  const send = async (event: FormEvent) => {
    event.preventDefault();
    const value = body.trim();
    if (!value) {
      setSendError('Message is required.');
      return;
    }
    if (value.length > 10000) {
      setSendError('Message must be 10,000 characters or fewer.');
      return;
    }
    if (!conversationId) return;
    setSending(true);
    setSendError('');
    try {
      const response = await sendIndependentMessage(conversationId, {
        body: value,
      });
      setMessages((current) =>
        uniqueChronological([...current, response.message]),
      );
      setBody('');
      void loadConversations(conversationPage);
    } catch (error) {
      const backendMessage =
        error instanceof OfficeApiError && error.status === 422
          ? error.errors?.body?.[0]
          : null;
      setSendError(backendMessage ?? 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const onConversationPage = (page: number) => setConversationPage(page);
  const mobileThread = Boolean(conversationId);
  return (
    <div className="space-y-6 pb-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
          Engineer workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">
          Messages
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Continue conversations available through your BONYAN collaborations.
        </p>
      </header>
      <div className="grid min-h-[620px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:grid-cols-[340px_minmax(0,1fr)]">
        <aside
          className={`${mobileThread ? 'hidden lg:block' : 'block'} border-b border-slate-200 dark:border-slate-800 lg:border-b-0 lg:border-r`}
        >
          <div className="border-b border-slate-200 p-4 dark:border-slate-800">
            <h2 className="font-bold text-[#14213d] dark:text-white">
              Conversations
            </h2>
          </div>
          <ConversationList
            loading={listLoading}
            error={listError}
            conversations={conversations}
            activeId={conversationId}
            onRetry={() => void loadConversations(conversationPage)}
          />
          {!listLoading && !listError && conversationLastPage > 1 ? (
            <Pagination
              page={conversationPage}
              lastPage={conversationLastPage}
              label="Conversation"
              onPage={onConversationPage}
            />
          ) : null}
        </aside>
        <main
          className={`${mobileThread ? 'flex' : 'hidden lg:flex'} min-h-[520px] flex-col`}
        >
          {!conversationId ? (
            <EmptyThread />
          ) : threadLoading ? (
            <ThreadSkeleton />
          ) : threadError === 'not_found' ? (
            <ThreadNotice
              title="Conversation not found."
              retryLabel="Back to conversations"
              onRetry={() => navigate('/engineer/independent/messages')}
            />
          ) : threadError ? (
            <ThreadNotice
              title="Unable to load conversation."
              retryLabel="Retry"
              onRetry={() => void loadThread(conversationId)}
            />
          ) : thread ? (
            <>
              <ThreadHeader
                conversation={thread}
                onRefresh={() => void loadThread(conversationId)}
              />
              <section
                aria-label="Message thread"
                className="flex-1 overflow-y-auto px-4 py-5 sm:px-6"
              >
                {messagePage < messageLastPage ? (
                  <div className="mb-5 text-center">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={olderLoading}
                      onClick={loadOlder}
                    >
                      {olderLoading ? 'Loading…' : 'Load older messages'}
                    </Button>
                  </div>
                ) : null}
                {messages.length ? (
                  <div className="space-y-3">
                    {messages.map((message) => (
                      <MessageBubble key={message.id} message={message} />
                    ))}
                    <div ref={latestRef} />
                  </div>
                ) : (
                  <p className="grid min-h-48 place-items-center text-sm text-slate-500 dark:text-slate-400">
                    No messages in this conversation yet.
                  </p>
                )}
              </section>
              <MessageComposer
                body={body}
                sending={sending}
                error={sendError}
                onBody={setBody}
                onSend={send}
              />
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
};

const ConversationList = ({
  loading,
  error,
  conversations,
  activeId,
  onRetry,
}: {
  loading: boolean;
  error: boolean;
  conversations: IndependentConversationListItem[];
  activeId: number | null;
  onRetry: () => void;
}) => {
  if (loading)
    return (
      <div
        aria-busy="true"
        aria-label="Loading conversations"
        className="space-y-3 p-4"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <div
            key={index}
            className="h-20 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  if (error)
    return (
      <div role="alert" className="p-4">
        <p className="text-sm text-red-700 dark:text-red-300">
          Unable to load conversations.
        </p>
        <Button size="sm" variant="outline" className="mt-3" onClick={onRetry}>
          Retry
        </Button>
      </div>
    );
  if (!conversations.length)
    return (
      <div className="p-5 text-sm text-slate-500 dark:text-slate-400">
        <p className="font-semibold">No conversations yet.</p>
        <p className="mt-1 leading-6">
          Conversations will appear here when messaging becomes available
          through your collaborations.
        </p>
      </div>
    );
  return (
    <nav aria-label="Conversations" className="p-2">
      {conversations.map((conversation) => (
        <Link
          key={conversation.id}
          to={`/engineer/independent/messages/${conversation.id}`}
          aria-current={activeId === conversation.id ? 'page' : undefined}
          className={`block rounded-lg p-3 text-left transition focus:outline-none focus:ring-2 focus:ring-[#b4872c] ${activeId === conversation.id ? 'bg-amber-50 dark:bg-amber-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800'}`}
        >
          <p className="truncate font-semibold text-[#14213d] dark:text-white">
            {conversationTitle(conversation)}
          </p>
          <p className="mt-1 truncate text-sm text-slate-500 dark:text-slate-400">
            {conversation.last_message?.body_preview || 'No messages yet.'}
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {timestamp(conversation.last_activity_at)}
          </p>
        </Link>
      ))}
    </nav>
  );
};
const Pagination = ({
  page,
  lastPage,
  label,
  onPage,
}: {
  page: number;
  lastPage: number;
  label: string;
  onPage: (page: number) => void;
}) => (
  <nav
    aria-label={`${label} pagination`}
    className="flex items-center justify-between gap-2 border-t border-slate-200 p-3 text-sm dark:border-slate-800"
  >
    <Button
      size="sm"
      variant="outline"
      disabled={page <= 1}
      onClick={() => onPage(page - 1)}
    >
      Previous
    </Button>
    <span className="text-slate-500 dark:text-slate-400">
      Page {page} of {lastPage}
    </span>
    <Button
      size="sm"
      variant="outline"
      disabled={page >= lastPage}
      onClick={() => onPage(page + 1)}
    >
      Next
    </Button>
  </nav>
);
const ThreadHeader = ({
  conversation,
  onRefresh,
}: {
  conversation: IndependentConversationDetail;
  onRefresh: () => void;
}) => (
  <header className="border-b border-slate-200 p-4 dark:border-slate-800 sm:px-6">
    <Link
      to="/engineer/independent/messages"
      className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-[#9b7007] lg:hidden"
    >
      <ArrowLeft size={16} />
      Back to conversations
    </Link>
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="font-bold text-[#14213d] dark:text-white">
          {conversationTitle(conversation)}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {conversation.participants
            .map((participant) => participant.name)
            .filter(Boolean)
            .join(', ') || 'Conversation participants'}
        </p>
      </div>
      <Button
        size="icon"
        variant="outline"
        aria-label="Refresh conversation"
        onClick={onRefresh}
      >
        <RefreshCw size={16} />
      </Button>
    </div>
  </header>
);
const MessageBubble = ({ message }: { message: IndependentMessage }) => (
  <article className={`flex ${message.mine ? 'justify-end' : 'justify-start'}`}>
    <div
      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:max-w-[72%] ${message.mine ? 'bg-[#10243e] text-white dark:bg-amber-500 dark:text-slate-950' : 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100'}`}
    >
      <p className="sr-only">
        {message.mine ? 'You' : message.sender?.name || 'Participant'}
      </p>
      {!message.mine && message.sender ? (
        <p className="mb-1 text-xs font-semibold opacity-75">
          {message.sender.name}
        </p>
      ) : null}
      <p className="whitespace-pre-wrap break-words">{message.body}</p>
      <time className="mt-2 block text-right text-xs opacity-75">
        {timestamp(message.sent_at)}
      </time>
    </div>
  </article>
);
const MessageComposer = ({
  body,
  sending,
  error,
  onBody,
  onSend,
}: {
  body: string;
  sending: boolean;
  error: string;
  onBody: (body: string) => void;
  onSend: (event: FormEvent) => void;
}) => (
  <form
    onSubmit={onSend}
    className="border-t border-slate-200 p-4 dark:border-slate-800 sm:px-6"
  >
    <label className="sr-only" htmlFor="independent-message-body">
      Message
    </label>
    <textarea
      id="independent-message-body"
      aria-label="Message"
      value={body}
      maxLength={10001}
      onChange={(event) => onBody(event.target.value)}
      placeholder="Write a message..."
      rows={3}
      className="w-full resize-y rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#b4872c] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
    />
    {error ? (
      <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
        {error}
      </p>
    ) : null}
    <div className="mt-3 flex justify-end">
      <Button type="submit" disabled={sending || !body.trim()}>
        {sending ? (
          'Sending…'
        ) : (
          <>
            <Send size={16} />
            Send
          </>
        )}
      </Button>
    </div>
  </form>
);
const EmptyThread = () => (
  <div className="grid flex-1 place-items-center p-8 text-center text-sm text-slate-500 dark:text-slate-400">
    Select a conversation to view messages.
  </div>
);
const ThreadSkeleton = () => (
  <div
    aria-busy="true"
    aria-label="Loading conversation"
    className="space-y-4 p-6"
  >
    <div className="h-12 animate-pulse rounded bg-slate-100 dark:bg-slate-800" />
    {Array.from({ length: 5 }, (_, index) => (
      <div
        key={index}
        className={`h-20 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800 ${index % 2 ? 'ml-auto max-w-sm' : 'max-w-sm'}`}
      />
    ))}
  </div>
);
const ThreadNotice = ({
  title,
  retryLabel,
  onRetry,
}: {
  title: string;
  retryLabel: string;
  onRetry: () => void;
}) => (
  <div role="alert" className="grid flex-1 place-items-center p-8 text-center">
    <div>
      <p className="font-semibold text-slate-800 dark:text-white">{title}</p>
      <Button variant="outline" className="mt-3" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  </div>
);
