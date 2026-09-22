import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { OfficeApiError } from '@/lib/office-api';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn() }));

vi.mock('@/lib/office-clients-api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/office-clients-api')>('@/lib/office-clients-api');
  return { ...actual, listOfficeClients: mocks.list, getOfficeClient: mocks.detail };
});

import { OfficeClientDetailPage, OfficeClientsPage } from './OfficeClientsPage';

const client = {
  id: 4,
  name: 'Amina Client',
  email: 'amina@example.test',
  phone: null,
  company_name: 'Amina Construction',
  location: 'Algiers',
  projects_count: 3,
  active_projects_count: 1,
  completed_projects_count: 1,
  financial: { contracted_value: '2500000.00', recorded_payments: '1800000.00', outstanding_amount: '700000.00' },
  last_project_activity_at: '2026-09-03T10:00:00Z',
};
const project = {
  id: 9,
  title: 'Villa Residence',
  status: 'cancelled' as const,
  progress: 45,
  starts_at: null,
  ends_at: null,
  updated_at: '2026-09-02T00:00:00Z',
  client: { id: 4, name: 'Amina Client' },
  category: { id: 3, name: 'Structural Design' },
  assigned_engineers_count: 2,
  contract: { id: 5, status: 'cancelled', total_amount: '1500000.00' },
  financial: { recorded_payments: '400000.00', outstanding_amount: '0.00' },
};
const pagination = { data: [client], current_page: 1, last_page: 2, per_page: 12, total: 13 };
const response = { summary: { total_clients: 3, active_clients: 1, repeat_clients: 1, clients_with_outstanding: 2 }, clients: pagination };
const detail = { client: { id: 4, name: client.name, email: client.email, phone: client.phone, company_name: client.company_name, location: client.location }, summary: { projects_count: 3, active_projects_count: 1, completed_projects_count: 1, last_project_activity_at: client.last_project_activity_at }, financial: client.financial, projects: { ...pagination, data: [project] } };

const renderList = () => render(<MemoryRouter><OfficeClientsPage /></MemoryRouter>);
const renderDetail = () => render(<MemoryRouter initialEntries={['/office/clients/4']}><Routes><Route path="/office/clients/:clientId" element={<OfficeClientDetailPage />} /></Routes></MemoryRouter>);

describe('OfficeClientsPage', () => {
  afterEach(cleanup);
  beforeEach(() => {
    mocks.list.mockReset().mockResolvedValue(response);
    mocks.detail.mockReset().mockResolvedValue(detail);
  });

  it('renders server-provided metrics, safe client fields, relationship counts, and outstanding value', async () => {
    renderList();
    expect(await screen.findByText('Total Clients')).toBeTruthy();
    expect(screen.getByText('Active Clients')).toBeTruthy();
    expect(screen.getByText('Repeat Clients')).toBeTruthy();
    expect(screen.getByText('Clients with Outstanding')).toBeTruthy();
    expect(screen.getAllByText('Amina Client').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Amina Construction').length).toBeGreaterThan(0);
    expect(screen.getAllByText('amina@example.test').length).toBeGreaterThan(0);
    expect(screen.getAllByText('3 projects').length).toBeGreaterThan(0);
    expect(screen.getAllByText('700,000.00 DZD').length).toBeGreaterThan(0);
    expect(screen.queryByText(/email_verified_at|administrator|address/i)).toBeNull();
  });

  it('sends backend search queries and changes pages', async () => {
    renderList();
    await screen.findByText('Office clients');
    fireEvent.change(screen.getByLabelText('Search clients'), { target: { value: 'Amina' } });
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'Amina', page: 1 })));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })));
  });

  it('uses distinct global and search empty states and never exposes raw errors', async () => {
    mocks.list.mockResolvedValueOnce({ ...response, clients: { ...pagination, data: [], total: 0 } });
    renderList();
    expect(await screen.findByText('No clients yet')).toBeTruthy();
    cleanup();
    mocks.list.mockReset().mockResolvedValue({ ...response, clients: { ...pagination, data: [], total: 0 } });
    renderList();
    await screen.findByText('Office clients');
    fireEvent.change(screen.getByLabelText('Search clients'), { target: { value: 'Absent' } });
    expect(await screen.findByText('No clients match your search')).toBeTruthy();
    cleanup();
    mocks.list.mockRejectedValueOnce(new Error('SQLSTATE secret database host'));
    renderList();
    expect(await screen.findByText('Unable to load clients.')).toBeTruthy();
    expect(screen.queryByText(/SQLSTATE|database host/i)).toBeNull();
  });

  it('renders a safe client detail, financial summary, cancelled history, and canonical project link', async () => {
    renderDetail();
    expect(await screen.findByRole('heading', { name: 'Amina Client' })).toBeTruthy();
    expect(screen.getByText('Financial Summary')).toBeTruthy();
    expect(screen.getByText('Contracted Value')).toBeTruthy();
    expect(screen.getAllByText('Recorded Payments').length).toBeGreaterThan(0);
    expect(screen.getAllByText('700,000.00 DZD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Villa Residence').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Cancelled').length).toBeGreaterThan(0);
    expect(screen.getAllByLabelText('Project progress 45%').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'Open Project' })[0].getAttribute('href')).toBe('/office/projects/9');
    expect(screen.queryByText(/Message Client|Edit Client/)).toBeNull();
  });

  it('shows a safe not-found state without account relationship details', async () => {
    mocks.detail.mockRejectedValueOnce(new OfficeApiError('raw relationship error', 404));
    renderDetail();
    expect(await screen.findByText('Client not found')).toBeTruthy();
    expect(screen.getByText('This client is not available to your office.')).toBeTruthy();
    expect(screen.queryByText(/raw relationship error/)).toBeNull();
  });
});
