import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ list: vi.fn(), read: vi.fn(), decline: vi.fn() }));
vi.mock('@/lib/independent-notifications-api', () => ({ listIndependentNotifications: api.list, readIndependentNotification: api.read, declineIndependentInvitation: api.decline }));
import { IndependentEngineerNotificationsPage } from './IndependentEngineerNotificationsPage';
const notification = (overrides = {}) => ({ id: 3, type: 'project', title: 'Project update', body: 'Your review is ready.', read_at: null, created_at: '2026-09-10T10:00:00Z', ...overrides });
const list = (items = [notification(), notification({ id: 4, title: 'Read update', read_at: '2026-09-11T10:00:00Z' })]) => ({ notifications: { data: items } });
describe('IndependentEngineerNotificationsPage', () => {
  beforeEach(() => { api.list.mockReset().mockResolvedValue(list()); api.read.mockReset(); });
  it('renders a dedicated loading list with read and unread notifications', async () => { render(<MemoryRouter><IndependentEngineerNotificationsPage /></MemoryRouter>); expect(screen.getByLabelText('Loading notifications')).not.toBeNull(); expect(await screen.findByText('Project update')).not.toBeNull(); expect(screen.getByText('Unread')).not.toBeNull(); expect(screen.getByText('Read')).not.toBeNull(); expect(screen.queryByText(/user_id|payload|data:/i)).toBeNull(); });
  it('renders empty and retryable load-failure states', async () => { api.list.mockResolvedValueOnce(list([])); const view = render(<MemoryRouter><IndependentEngineerNotificationsPage /></MemoryRouter>); expect(await screen.findByText('No notifications yet.')).not.toBeNull(); view.unmount(); api.list.mockRejectedValueOnce(new Error('offline')); render(<MemoryRouter><IndependentEngineerNotificationsPage /></MemoryRouter>); expect(await screen.findByRole('alert')).not.toBeNull(); });
  it('marks an unread notification once and updates local state', async () => { let resolve!: (value: { notification: ReturnType<typeof notification> }) => void; api.read.mockReturnValueOnce(new Promise((done) => { resolve = done; })); render(<MemoryRouter><IndependentEngineerNotificationsPage /></MemoryRouter>); const button = await screen.findByRole('button', { name: 'Mark as read' }); fireEvent.click(button); fireEvent.click(button); expect(api.read).toHaveBeenCalledTimes(1); resolve({ notification: notification({ read_at: '2026-09-12T10:00:00Z' }) }); expect(await screen.findByText('Read')).not.toBeNull(); });
  it('keeps a read invitation actionable and confirms decline', async () => {
    const invitation = { id: 8, office_name: 'Atlas Office', office_verified: true, status: 'pending', created_at: '2026-09-10T10:00:00Z', expires_at: '2026-12-01T10:00:00Z' };
    api.list.mockResolvedValueOnce(list([notification({ type: 'engineer_invitation_received', read_at: '2026-09-11T10:00:00Z', invitation })])).mockResolvedValueOnce(list([notification({ type: 'engineer_invitation_received', read_at: '2026-09-11T10:00:00Z', invitation: { ...invitation, status: 'declined' } })]));
    api.decline.mockResolvedValueOnce({ message: 'Invitation declined.' });
    render(<MemoryRouter><IndependentEngineerNotificationsPage /></MemoryRouter>);
    expect((await screen.findByRole('link', { name: 'Review & Accept' })).getAttribute('href')).toBe('/engineer-invitations/received/8');
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));
    expect(screen.getByRole('dialog', { name: 'Decline invitation?' })).not.toBeNull();
    expect(api.decline).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Decline invitation' }));
    expect(await screen.findByText(/Invitation: declined/)).not.toBeNull();
    expect(screen.queryByRole('link', { name: 'Review & Accept' })).toBeNull();
  });
  it('shows a safe mark-read failure', async () => { api.read.mockRejectedValueOnce(new Error('SQLSTATE failure')); render(<MemoryRouter><IndependentEngineerNotificationsPage /></MemoryRouter>); fireEvent.click(await screen.findByRole('button', { name: 'Mark as read' })); expect(await screen.findByText('Unable to mark this notification as read. Please try again.')).not.toBeNull(); expect(screen.queryByText(/SQLSTATE/i)).toBeNull(); });
});
