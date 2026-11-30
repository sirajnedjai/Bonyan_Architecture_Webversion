import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), reply: vi.fn(), status: vi.fn() }));
vi.mock('@/lib/admin-api', () => ({ getAdminSupportTickets: api.list, getAdminSupportTicket: api.detail, replyAdminSupportTicket: api.reply, updateAdminSupportStatus: api.status }));
import { AdminSupportDetailPage, AdminSupportListPage } from './AdminSupportPages';

const ticket = { id: 7, reference: 'SUP-7', subject: 'Need assistance', status: 'open', priority: 'normal', client: { name: 'Client' }, replies_count: 0, created_at: null, updated_at: null, body: 'Please help', replies: [] };
afterEach(cleanup);
beforeEach(() => { vi.clearAllMocks(); api.list.mockResolvedValue({ tickets: { data: [ticket], current_page: 1, last_page: 1 } }); api.detail.mockResolvedValue({ ticket }); });

describe('administrator support', () => {
  it('lists tickets with a detail link', async () => {
    render(<MemoryRouter><AdminSupportListPage /></MemoryRouter>);
    expect(await screen.findByText('Need assistance')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View ticket' }).getAttribute('href')).toBe('/admin/support/7');
  });
  it('sends a reply and closes a ticket', async () => {
    api.reply.mockResolvedValue({ ticket: { ...ticket, replies: [{ id: 1, body: 'We will help', sender: { name: 'Admin', type: 'support' }, created_at: null }] } });
    api.status.mockResolvedValue({ ticket: { ...ticket, status: 'closed' } });
    render(<MemoryRouter initialEntries={['/admin/support/7']}><Routes><Route path="/admin/support/:ticketId" element={<AdminSupportDetailPage />} /></Routes></MemoryRouter>);
    fireEvent.change(await screen.findByLabelText('Reply'), { target: { value: 'We will help' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send reply' }));
    expect(await screen.findByText('We will help')).toBeTruthy();
    expect(api.reply).toHaveBeenCalledWith('7', 'We will help');
    fireEvent.change(screen.getByLabelText('Ticket status'), { target: { value: 'closed' } });
    await waitFor(() => expect(api.status).toHaveBeenCalledWith('7', 'closed'));
    expect(await screen.findByText('This ticket is closed.')).toBeTruthy();
  });
  it('shows an unavailable state when detail loading fails', async () => {
    api.detail.mockRejectedValue(new Error('unavailable'));
    render(<MemoryRouter initialEntries={['/admin/support/7']}><Routes><Route path="/admin/support/:ticketId" element={<AdminSupportDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByRole('alert')).toBeTruthy();
  });
});
