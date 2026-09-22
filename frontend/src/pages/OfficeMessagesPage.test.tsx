import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), mutation: vi.fn() }));
vi.mock('@/lib/office-api', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/office-api')>()), officeApi: api.get, officeMutation: api.mutation }));
import { OfficeMessagesPage } from './OfficeMessagesPage';

const list = { conversations: { data: [{ id: 1, title: 'Project thread', participants: [], last_message: { body_preview: 'Hello', sent_at: '2026-09-10T10:00:00Z' } }] } };
const thread = { conversation: { id: 1, title: 'Project thread', participants: [] }, messages: { data: [{ id: 2, body: 'Hello', sent_at: '2026-09-10T10:00:00Z', mine: false, sender: { id: 3, name: 'Client' } }] } };
describe('OfficeMessagesPage', () => {
  beforeEach(() => { api.get.mockReset().mockImplementation((path: string) => Promise.resolve(path === '/messages' ? list : thread)); api.mutation.mockReset().mockResolvedValue({ message: {} }); });
  it('renders loading and a conversation list', async () => { render(<OfficeMessagesPage />); expect(screen.getByRole('status')).not.toBeNull(); expect(await screen.findByText('Project thread')).not.toBeNull(); });
  it('shows empty and retryable list failure states', async () => { api.get.mockRejectedValueOnce(new Error('offline')); render(<OfficeMessagesPage />); expect(await screen.findByRole('alert')).not.toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Retry' })); expect(api.get).toHaveBeenCalledTimes(2); });
  it('loads a thread and prevents duplicate sends', async () => { let resolve!: (value: unknown) => void; api.mutation.mockReturnValueOnce(new Promise((done) => { resolve = done; })); render(<OfficeMessagesPage />); fireEvent.click((await screen.findByText('Project thread')).closest('button')!); expect((await screen.findAllByText('Hello')).length).toBeGreaterThan(0); fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Reply' } }); const send = screen.getByRole('button', { name: 'Send' }); fireEvent.click(send); fireEvent.click(send); expect(api.mutation).toHaveBeenCalledTimes(1); resolve({}); });
  it('shows a safe send failure', async () => { api.mutation.mockRejectedValueOnce(new Error('SQLSTATE leak')); render(<OfficeMessagesPage />); fireEvent.click((await screen.findByText('Project thread')).closest('button')!); await screen.findAllByText('Hello'); fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Reply' } }); fireEvent.click(screen.getByRole('button', { name: 'Send' })); expect(await screen.findByText('Unable to send message.')).not.toBeNull(); expect(screen.queryByText(/SQLSTATE/i)).toBeNull(); });
});
