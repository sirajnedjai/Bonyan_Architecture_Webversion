import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OfficeApiError } from '@/lib/office-api';

const api = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn() }));
vi.mock('@/lib/independent-clients-api', () => ({
  getIndependentClients: api.list,
  getIndependentClient: api.detail,
}));

import {
  IndependentEngineerClientDetailPage,
  IndependentEngineerClientsPage,
} from './IndependentEngineerClientsPage';

const client = (overrides = {}) => ({
  id: 4,
  name: 'Amina Client',
  company_name: 'Atlas Structures',
  location: 'Algiers',
  projects_count: 3,
  active_projects_count: 1,
  completed_projects_count: 1,
  last_project_activity_at: '2026-09-11T10:00:00Z',
  ...overrides,
});
const projects = (overrides = {}) => ({
  id: 12,
  title: 'Villa Structural Design',
  status: 'completed' as const,
  progress: 100,
  starts_at: '2026-09-01T00:00:00Z',
  ends_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-09-11T00:00:00Z',
  client: { id: 4, name: 'Amina Client' },
  category: { id: 2, name: 'Structural Engineering' },
  ...overrides,
});
const listResponse = (items = [client()]) => ({
  clients: { data: items, current_page: 1, last_page: 2, per_page: 20, total: 21 },
});
const detailResponse = (items = [projects(), projects({ id: 13, title: 'Cancelled Survey', status: 'cancelled', progress: 45 })]) => ({
  client: { id: 4, name: 'Amina Client', company_name: 'Atlas Structures', location: 'Algiers' },
  summary: { projects_count: 3, active_projects_count: 1, completed_projects_count: 1, last_project_activity_at: '2026-09-11T10:00:00Z' },
  projects: { data: items, current_page: 1, last_page: 2, per_page: 12, total: 13 },
});

describe('IndependentEngineerClientsPage', () => {
  beforeEach(() => {
    api.list.mockReset().mockResolvedValue(listResponse());
    api.detail.mockReset().mockResolvedValue(detailResponse());
  });

  it('renders dedicated safe client list data, search, and pagination', async () => {
    render(<MemoryRouter><IndependentEngineerClientsPage /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Clients' })).toBeTruthy();
    expect(screen.getAllByText('Amina Client').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Atlas Structures').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Algiers').length).toBeGreaterThan(0);
    expect(screen.getAllByText('3').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Sep 11, 2026/i).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: 'View Client' })[0].getAttribute('href')).toBe('/engineer/independent/clients/4');
    fireEvent.change(screen.getByRole('textbox', { name: 'Search clients or companies' }), { target: { value: 'atlas' } });
    await waitFor(() => expect(api.list).toHaveBeenLastCalledWith({ page: 1, search: 'atlas' }));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(api.list).toHaveBeenLastCalledWith({ page: 2, search: 'atlas' }));
    expect(screen.queryByText(/email|phone|address|invoice|payment/i)).toBeNull();
  });

  it('renders truthful empty, filtered empty, and safe retry states', async () => {
    api.list.mockResolvedValue(listResponse([]));
    const view = render(<MemoryRouter><IndependentEngineerClientsPage /></MemoryRouter>);
    expect(await screen.findByText('No clients yet.')).toBeTruthy();
    expect(screen.getByText(/Clients will appear here after/i)).toBeTruthy();
    view.unmount();
    api.list.mockReset().mockResolvedValue(listResponse([]));
    render(<MemoryRouter><IndependentEngineerClientsPage /></MemoryRouter>);
    await screen.findByRole('heading', { name: 'Clients' });
    fireEvent.change(screen.getByRole('textbox', { name: 'Search clients or companies' }), { target: { value: 'missing' } });
    expect(await screen.findByText('No clients match your search.')).toBeTruthy();
  });

  it('shows a safe retry error', async () => {
    api.list.mockRejectedValueOnce(new Error('private backend failure')).mockResolvedValueOnce(listResponse());
    render(<MemoryRouter><IndependentEngineerClientsPage /></MemoryRouter>);
    expect(await screen.findByText('Unable to load clients.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: 'Clients' })).toBeTruthy();
    expect(screen.queryByText('private backend failure')).toBeNull();
  });

  it('renders safe detail, summary, history, navigation, and history pagination', async () => {
    render(<MemoryRouter initialEntries={['/engineer/independent/clients/4']}><Routes><Route path="/engineer/independent/clients/:clientId" element={<IndependentEngineerClientDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Amina Client' })).toBeTruthy();
    expect(screen.getByText('Relationship Summary')).toBeTruthy();
    expect(screen.getByText('Total Projects')).toBeTruthy();
    expect(screen.getByText('Active Projects')).toBeTruthy();
    expect(screen.getByText('Completed Projects')).toBeTruthy();
    expect(screen.getByText('Last Project Activity:', { exact: false })).toBeTruthy();
    expect(screen.getByText('Project History')).toBeTruthy();
    expect(screen.getByText('Villa Structural Design')).toBeTruthy();
    expect(screen.getByText('Completed')).toBeTruthy();
    expect(screen.getByText('Cancelled Survey')).toBeTruthy();
    expect(screen.getByText('Cancelled')).toBeTruthy();
    expect(screen.getAllByText('Structural Engineering').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Planned End').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Updated').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('progressbar')).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'Open Project' })[0].getAttribute('href')).toBe('/engineer/independent/projects/12');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(api.detail).toHaveBeenLastCalledWith(4, { page: 2 }));
    expect(screen.queryByRole('button', { name: /message client|edit client|delete client|payment|invoice/i })).toBeNull();
    expect(screen.queryByText(/email|phone|address|role|verification/i)).toBeNull();
  });

  it('shows a safe not-found state', async () => {
    api.detail.mockRejectedValueOnce(new OfficeApiError('not found', 404));
    render(<MemoryRouter initialEntries={['/engineer/independent/clients/999']}><Routes><Route path="/engineer/independent/clients/:clientId" element={<IndependentEngineerClientDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByText('Client not found.')).toBeTruthy();
  });
});
