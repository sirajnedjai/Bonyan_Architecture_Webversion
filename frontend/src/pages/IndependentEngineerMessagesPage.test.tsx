import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OfficeApiError } from '@/lib/office-api';

const api = vi.hoisted(() => ({
  list: vi.fn(),
  thread: vi.fn(),
  send: vi.fn(),
}));
vi.mock('@/lib/independent-messages-api', () => ({
  getIndependentConversations: api.list,
  getIndependentConversation: api.thread,
  sendIndependentMessage: api.send,
}));

import { IndependentEngineerMessagesPage } from './IndependentEngineerMessagesPage';

const participant = { id: 4, name: 'Client Name' };
const conversation = {
  id: 5,
  title: 'Project discussion',
  participants: [participant],
  last_message: {
    body_preview: 'Latest message preview',
    sent_at: '2026-09-11T10:00:00+00:00',
  },
  last_activity_at: '2026-09-11T10:00:00+00:00',
  created_at: '2026-09-01T10:00:00+00:00',
};
const listResponse = (page = 1, items = [conversation]) => ({
  conversations: {
    data: items,
    current_page: page,
    last_page: 2,
    per_page: 30,
    total: 31,
  },
});
const newest = {
  id: 3,
  body: 'Newest <b>text</b>',
  sent_at: '2026-09-11T10:00:00+00:00',
  mine: true,
  sender: { id: 1, name: 'Engineer' },
};
const older = {
  id: 2,
  body: 'Older message',
  sent_at: '2026-09-10T10:00:00+00:00',
  mine: false,
  sender: participant,
};
const oldest = {
  id: 1,
  body: 'Oldest message',
  sent_at: '2026-09-09T10:00:00+00:00',
  mine: false,
  sender: participant,
};
const threadResponse = (page = 1) => ({
  conversation: {
    id: 5,
    title: 'Project discussion',
    participants: [participant],
  },
  messages: {
    data: page === 1 ? [newest, older] : [older, oldest],
    current_page: page,
    last_page: 2,
    per_page: 50,
    total: 3,
  },
});

const renderPage = (path = '/engineer/independent/messages') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/engineer/independent/messages"
          element={<IndependentEngineerMessagesPage />}
        />
        <Route
          path="/engineer/independent/messages/:conversationId"
          element={<IndependentEngineerMessagesPage />}
        />
      </Routes>
    </MemoryRouter>,
  );

describe('Independent Engineer Messages', () => {
  beforeEach(() => {
    api.list.mockReset().mockResolvedValue(listResponse());
    api.thread
      .mockReset()
      .mockImplementation((_id: number, params: { page?: number }) =>
        Promise.resolve(threadResponse(params.page)),
      );
    api.send
      .mockReset()
      .mockResolvedValue({
        message: {
          id: 4,
          body: 'Sent safely',
          sent_at: '2026-09-11T11:00:00+00:00',
          mine: true,
          sender: { id: 1, name: 'Engineer' },
        },
      });
  });
  afterEach(cleanup);

  it('renders safe conversation metadata, pagination, and no unsupported creation actions', async () => {
    renderPage();
    expect(
      await screen.findByRole('heading', { name: 'Messages' }),
    ).not.toBeNull();
    expect(screen.getByText('Project discussion')).not.toBeNull();
    expect(screen.getByText('Latest message preview')).not.toBeNull();
    expect(screen.getByText(/Sep/)).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(api.list).toHaveBeenLastCalledWith({ page: 2 }));
    expect(
      screen.queryByText(/New Message|Create Conversation|Message Client/),
    ).toBeNull();
    expect(screen.queryByText(/unread/i)).toBeNull();
  });

  it('renders a thread chronologically, loads and prepends older messages, and keeps HTML-looking content as text', async () => {
    renderPage('/engineer/independent/messages/5');
    expect(await screen.findByText('Older message')).not.toBeNull();
    const bodies = screen
      .getAllByText(/message|Newest/)
      .map((node) => node.textContent);
    expect(bodies.indexOf('Older message')).toBeLessThan(
      bodies.indexOf('Newest <b>text</b>'),
    );
    expect(screen.queryByRole('strong')).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Load older messages' }),
    );
    await waitFor(() =>
      expect(api.thread).toHaveBeenLastCalledWith(5, { page: 2 }),
    );
    expect(await screen.findByText('Oldest message')).not.toBeNull();
    expect(screen.getAllByText('Older message')).toHaveLength(1);
  });

  it('sends only a trimmed body after validation and refreshes conversation metadata', async () => {
    renderPage('/engineer/independent/messages/5');
    await screen.findByLabelText('Message');
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: '   ' },
    });
    expect(
      screen.getByRole('button', { name: 'Send' }).hasAttribute('disabled'),
    ).toBe(true);
    fireEvent.change(screen.getByLabelText('Message'), {
      target: { value: '  Sent safely  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() =>
      expect(api.send).toHaveBeenCalledWith(5, { body: 'Sent safely' }),
    );
    expect(await screen.findByText('Sent safely')).not.toBeNull();
    expect(
      (screen.getByLabelText('Message') as HTMLTextAreaElement).value,
    ).toBe('');
    await waitFor(() => expect(api.list).toHaveBeenCalled());
  });

  it('shows safe empty, error, and stale-conversation states', async () => {
    api.list.mockResolvedValueOnce(listResponse(1, []));
    renderPage();
    expect(await screen.findByText('No conversations yet.')).not.toBeNull();
    cleanup();
    api.thread.mockRejectedValueOnce(new OfficeApiError('not found', 404));
    renderPage('/engineer/independent/messages/5');
    expect(await screen.findByText('Conversation not found.')).not.toBeNull();
    expect(
      screen.getByRole('button', { name: 'Back to conversations' }),
    ).not.toBeNull();
  });
});
