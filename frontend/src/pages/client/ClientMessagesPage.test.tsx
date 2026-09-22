import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ClientMessagesPage } from './ClientMessagesPage';

const mocks = vi.hoisted(() => ({ api: vi.fn(), mutation: vi.fn() }));
vi.mock('@/lib/client-api', () => ({
  ClientApiError: class ClientApiError extends Error { constructor(message: string, public status?: number) { super(message); } },
  clientApi: mocks.api,
  clientMutation: mocks.mutation,
}));

const conversations = { conversations: { data: [{ id: 5, title: 'Villa discussion', participants: [{ id: 1, name: 'Client Amina' }, { id: 2, name: 'Atlas Office' }], last_message: { body_preview: 'Latest project update', sent_at: '2026-09-12T10:00:00Z' }, last_activity_at: '2026-09-12T10:00:00Z' }] } };
const thread = (body = 'Initial update') => ({ conversation: { id: 5, title: 'Villa discussion', participants: [{ id: 1, name: 'Client Amina' }, { id: 2, name: 'Atlas Office' }] }, messages: { data: [{ id: 9, body, sent_at: '2026-09-12T10:00:00Z', mine: false, sender: { id: 2, name: 'Atlas Office' } }] } });
const renderPage = (path = '/client/messages') => render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/client/messages" element={<ClientMessagesPage />} /><Route path="/client/messages/:conversationId" element={<ClientMessagesPage />} /></Routes></MemoryRouter>);

describe('Client messages workspace', () => {
  beforeEach(() => { mocks.api.mockReset(); mocks.mutation.mockReset(); }); afterEach(cleanup);

  it('uses Client API paths, renders list loading, and shows conversation metadata', async () => {
    mocks.api.mockResolvedValue(conversations);
    renderPage();
    expect(screen.getByLabelText('Loading conversations')).toBeTruthy();
    expect(await screen.findByText('Villa discussion')).toBeTruthy();
    expect(screen.getByText('Latest project update')).toBeTruthy();
    expect(mocks.api).toHaveBeenCalledWith('/messages');
    expect(JSON.stringify(mocks.api.mock.calls)).not.toContain('/office/client/messages');
  });

  it('renders safe empty and retryable list errors', async () => {
    mocks.api.mockResolvedValueOnce({ conversations: { data: [] } });
    const first = renderPage();
    expect(await screen.findByText('No conversations yet.')).toBeTruthy();
    first.unmount();
    mocks.api.mockRejectedValueOnce(new Error('server trace')).mockResolvedValueOnce(conversations);
    renderPage();
    expect(await screen.findByText('Unable to load conversations. Please try again.')).toBeTruthy();
    expect(screen.queryByText(/server trace/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Villa discussion')).toBeTruthy();
  });

  it('loads a selected conversation and rejects whitespace-only messages locally', async () => {
    mocks.api.mockImplementation((path: string) => Promise.resolve(path === '/messages' ? conversations : thread()));
    renderPage('/client/messages/5');
    expect(await screen.findByText('Initial update')).toBeTruthy();
    expect(screen.getByText('Atlas Office')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Write a message'), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('Write a message before sending.')).toBeTruthy();
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('sends exactly once, clears the composer, and refreshes the thread', async () => {
    let sent = false;
    mocks.api.mockImplementation((path: string) => Promise.resolve(path === '/messages' ? conversations : thread(sent ? 'Sent update' : 'Initial update')));
    mocks.mutation.mockImplementation(() => { sent = true; return Promise.resolve({ message: { id: 10 } }); });
    renderPage('/client/messages/5');
    const input = await screen.findByLabelText('Write a message');
    fireEvent.change(input, { target: { value: '  Sent update  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    fireEvent.click(screen.getByRole('button', { name: /sending/i }));
    await waitFor(() => expect(mocks.mutation).toHaveBeenCalledTimes(1));
    expect(mocks.mutation).toHaveBeenCalledWith('/messages/5', expect.objectContaining({ method: 'POST', body: JSON.stringify({ body: 'Sent update' }) }));
    expect(await screen.findByText('Sent update')).toBeTruthy();
    expect((input as HTMLInputElement).value).toBe('');
  });

  it('handles missing conversations and send failures without exposing raw errors', async () => {
    mocks.api.mockImplementation((path: string) => path === '/messages' ? Promise.resolve(conversations) : Promise.reject(new Error('database trace')));
    renderPage('/client/messages/99');
    expect(await screen.findByText('Unable to load this conversation. Please try again.')).toBeTruthy();
    expect(screen.queryByText(/database trace/i)).toBeNull();
  });

  it('shows a safe send failure without clearing the draft', async () => {
    mocks.api.mockImplementation((path: string) => Promise.resolve(path === '/messages' ? conversations : thread()));
    mocks.mutation.mockRejectedValue(new Error('sql trace'));
    renderPage('/client/messages/5');
    const input = await screen.findByLabelText('Write a message');
    fireEvent.change(input, { target: { value: 'Need an update' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('Unable to send message. Please try again.')).toBeTruthy();
    expect((input as HTMLInputElement).value).toBe('Need an update');
    expect(screen.queryByText(/sql trace/i)).toBeNull();
  });
});
