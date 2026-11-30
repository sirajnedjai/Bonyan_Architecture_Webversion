import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

const api = vi.hoisted(() => ({ list: vi.fn(), read: vi.fn() }));
vi.mock('@/lib/office-notifications-api', () => ({ listOfficeNotifications: api.list, markOfficeNotificationRead: api.read }));
import { OfficeNotificationsPage } from './OfficeNotificationsPage';

const item = (overrides = {}) => ({ id: 1, type: 'project', title: 'Office update', body: 'A safe update.', read_at: null, created_at: '2026-09-10T10:00:00Z', ...overrides });
const response = (items = [item()]) => ({ notifications: { data: items } });

describe('OfficeNotificationsPage', () => {
  beforeEach(() => { api.list.mockReset().mockResolvedValue(response()); api.read.mockReset().mockResolvedValue({ notification: item({ read_at: '2026-09-11T10:00:00Z' }) }); });
  it('shows loading then safe notification fields', async () => { render(<OfficeNotificationsPage />); expect(screen.getByRole('status')).not.toBeNull(); expect(await screen.findByText('Office update')).not.toBeNull(); expect(screen.queryByText(/user_id|payload|data:/i)).toBeNull(); });
  it('shows empty and retryable load failure states', async () => { api.list.mockResolvedValueOnce(response([])); const view = render(<OfficeNotificationsPage />); expect(await screen.findByText('No notifications yet.')).not.toBeNull(); view.unmount(); api.list.mockRejectedValueOnce(new Error('offline')); render(<OfficeNotificationsPage />); expect(await screen.findByRole('alert')).not.toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Retry' })); expect(api.list.mock.calls.length).toBeGreaterThanOrEqual(2); });
  it('shows the invitation response status and team link', async () => { api.list.mockResolvedValueOnce(response([item({ title: 'Engineer Invitation Declined', invitation: { id: 4, status: 'declined' } })])); render(<MemoryRouter><OfficeNotificationsPage /></MemoryRouter>); expect(await screen.findByText(/Status: declined/)).not.toBeNull(); expect(screen.getByRole('link', { name: 'View Team Management' }).getAttribute('href')).toBe('/office/engineers'); });
  it('marks an unread notification once and updates its state', async () => { let resolve!: (value: { notification: ReturnType<typeof item> }) => void; api.read.mockReturnValueOnce(new Promise((done) => { resolve = done; })); render(<OfficeNotificationsPage />); const button = await screen.findByRole('button', { name: 'Mark as read' }); fireEvent.click(button); fireEvent.click(button); expect(api.read).toHaveBeenCalledTimes(1); resolve({ notification: item({ read_at: '2026-09-11T10:00:00Z' }) }); expect(await screen.findByText('Read')).not.toBeNull(); });
});
