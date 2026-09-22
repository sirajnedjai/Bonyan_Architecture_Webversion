import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientLayout } from '@/layouts/ClientLayout';
import { ClientNotificationsPage } from './ClientNotificationsPage';

const mocks = vi.hoisted(() => ({ list: vi.fn(), read: vi.fn() }));
vi.mock('@/lib/client-notifications-api', () => ({ listClientNotifications: mocks.list, readClientNotification: mocks.read }));
vi.mock('@/lib/client-api', () => ({ ClientApiError: class ClientApiError extends Error { constructor(message: string, public status?: number) { super(message); } } }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

const notification = (overrides = {}) => ({ id: 9, type: 'project_update', title: 'Project update', body: 'Your structural review is ready.', read_at: null, created_at: '2026-09-10T10:00:00Z', ...overrides });
const list = (data = [notification(), notification({ id: 10, title: 'Contract ready', read_at: '2026-09-10T11:00:00Z' })]) => ({ notifications: { data } });

describe('Client notifications workspace', () => {
  beforeEach(() => { mocks.list.mockReset(); mocks.read.mockReset(); });
  afterEach(cleanup);

  it('renders a dedicated loading collection with read and unread notification states', async () => {
    mocks.list.mockResolvedValue(list());
    render(<MemoryRouter><ClientNotificationsPage /></MemoryRouter>);
    expect(screen.getByLabelText('Loading notifications')).toBeTruthy();
    expect(await screen.findByText('Project update')).toBeTruthy();
    expect(screen.getByText('Unread')).toBeTruthy();
    expect(screen.getByText('Read')).toBeTruthy();
    expect(screen.queryByLabelText('Loading Notifications')).toBeNull();
  });

  it('renders the empty state and safe retryable list failure', async () => {
    mocks.list.mockResolvedValueOnce(list([]));
    const { unmount } = render(<MemoryRouter><ClientNotificationsPage /></MemoryRouter>);
    expect(await screen.findByText('No notifications yet.')).toBeTruthy();
    unmount(); mocks.list.mockRejectedValueOnce(new Error('SQL trace')).mockResolvedValueOnce(list());
    render(<MemoryRouter><ClientNotificationsPage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText(/SQL trace/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Project update')).toBeTruthy();
  });

  it('marks an unread notification once and updates its local read state', async () => {
    mocks.list.mockResolvedValue(list([notification()]));
    let resolveRead!: (value: { notification: ReturnType<typeof notification> }) => void;
    mocks.read.mockReturnValue(new Promise((resolve) => { resolveRead = resolve; }));
    render(<MemoryRouter><ClientNotificationsPage /></MemoryRouter>);
    const action = await screen.findByRole('button', { name: 'Mark as read' });
    fireEvent.click(action); fireEvent.click(action);
    expect(mocks.read).toHaveBeenCalledTimes(1);
    expect(action.hasAttribute('disabled')).toBe(true);
    resolveRead({ notification: notification({ read_at: '2026-09-10T12:00:00Z' }) });
    expect(await screen.findByText('Read')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mark as read' })).toBeNull();
  });

  it('shows a safe mark-read failure without exposing server details', async () => {
    mocks.list.mockResolvedValue(list([notification()])); mocks.read.mockRejectedValue(new Error('database constraint'));
    render(<MemoryRouter><ClientNotificationsPage /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Mark as read' }));
    expect(await screen.findByText('Unable to mark this notification as read. Please try again.')).toBeTruthy();
    expect(screen.queryByText(/database constraint/i)).toBeNull();
  });

  it('exposes Notifications through Client navigation', () => {
    render(<MemoryRouter initialEntries={['/client/notifications']}><Routes><Route element={<ClientLayout />}><Route path="/client/notifications" element={<p>Notification content</p>} /></Route></Routes></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Notifications' }).getAttribute('href')).toBe('/client/notifications');
  });
});
