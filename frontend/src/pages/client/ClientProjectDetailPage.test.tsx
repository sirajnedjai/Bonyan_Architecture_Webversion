import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientProjectDetailPage, ClientProjectEditorPage } from './ClientProjectDetailPage';
import { ClientProjectsWorkspacePage } from './ClientProjectsWorkspacePage';

const mocks = vi.hoisted(() => ({ api: vi.fn(), mutation: vi.fn() }));
vi.mock('@/lib/client-api', () => ({
  ClientApiError: class ClientApiError extends Error { constructor(message: string, public status?: number) { super(message); } },
  clientApi: mocks.api,
  clientMutation: mocks.mutation,
}));

const project = (overrides = {}) => ({
  id: 5, title: 'Villa Design', description: 'A complete structural design package.', status: 'draft', progress: 25,
  starts_at: '2026-09-10T00:00:00Z', ends_at: '2026-10-10T00:00:00Z', created_at: '2026-09-01T00:00:00Z', updated_at: '2026-09-11T00:00:00Z', can_edit: true,
  category: { id: 2, name: 'Structural' }, provider: { name: 'Atlas Engineering', type: 'office' },
  contract: { id: 9, status: 'pending', total_amount: '5000.00', signed_at: null }, financial: { recorded_amount: '1000.00', remaining_amount: '4000.00' },
  request: { id: 3, title: 'Villa request', category: 'Structural' }, documents: [{ id: 11, name: 'drawing.pdf', mime_type: 'application/pdf', size: 100, created_at: '2026-09-10T00:00:00Z' }], ...overrides,
});
const listPayload = () => ({ projects: { data: [{ id: 5, reference: 'PRJ-5', title: 'Villa Design', category: 'Structural', status: 'draft', progress: 25, assigned_to: { name: 'Atlas Engineering', type: 'office' }, starts_at: null, deadline: null, next_milestone: null, updated_at: '2026-09-11T00:00:00Z' }] }, summary: { total: 1, active: 0, pending: 0, completed: 0 }, categories: ['Structural'] });
const renderDetail = (entry = '/client/projects/5') => render(<MemoryRouter initialEntries={[entry]}><Routes><Route path="/client/projects/:projectId" element={<ClientProjectDetailPage />} /></Routes></MemoryRouter>);
const renderEditor = (entry: string) => render(<MemoryRouter initialEntries={[entry]}><Routes><Route path="/client/projects/:projectId/edit" element={<ClientProjectEditorPage mode="edit" />} /><Route path="/client/projects/:projectId" element={<p>Project saved</p>} /></Routes></MemoryRouter>);

describe('Client project detail and editor', () => {
  beforeEach(() => { mocks.api.mockReset(); mocks.mutation.mockReset(); });
  afterEach(cleanup);

  it('links the project list to a dedicated project detail route', async () => {
    mocks.api.mockResolvedValue(listPayload());
    render(<MemoryRouter><ClientProjectsWorkspacePage /></MemoryRouter>);
    expect((await screen.findByRole('link', { name: 'View Project' })).getAttribute('href')).toBe('/client/projects/5');
  });

  it('renders typed project information and safe document metadata without a JSON dump', async () => {
    mocks.api.mockResolvedValue({ project: project() });
    renderDetail();
    expect(screen.getByLabelText('Loading project')).toBeTruthy();
    expect(await screen.findByText('Villa Design')).toBeTruthy();
    expect(screen.getByText('Atlas Engineering')).toBeTruthy();
    expect(screen.getByText('Recorded payments')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open secure document' }).getAttribute('href')).toBe('/client/documents/11');
    expect(screen.queryByText(/storage_path|private\/attachment|"documents"|"path"/i)).toBeNull();
  });

  it('handles inaccessible project details safely and retries', async () => {
    mocks.api.mockRejectedValueOnce(new (await import('@/lib/client-api')).ClientApiError('private/path', 404)).mockResolvedValueOnce({ project: project() });
    renderDetail();
    expect(await screen.findByText('This project is unavailable.')).toBeTruthy();
    expect(screen.queryByText(/private\/path/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Villa Design')).toBeTruthy();
  });

  it('edits only the supported draft fields through the Client API', async () => {
    mocks.api.mockImplementation((path: string) => path === '/categories' ? Promise.resolve({ categories: [{ id: 2, name: 'Structural' }] }) : Promise.resolve({ project: project() }));
    mocks.mutation.mockResolvedValue({ project: project({ title: 'Revised villa' }) });
    renderEditor('/client/projects/5/edit');
    expect(await screen.findByLabelText('Project title')).toBeTruthy();
    expect(screen.queryByLabelText(/provider|contract|financial/i)).toBeNull();
    fireEvent.change(screen.getByLabelText('Project title'), { target: { value: 'Revised villa' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Project Changes' }));
    await waitFor(() => expect(mocks.mutation).toHaveBeenCalledTimes(1));
    expect(mocks.mutation.mock.calls[0][0]).toBe('/projects/5');
    expect(mocks.mutation.mock.calls[0][1].method).toBe('PUT');
  });
});
