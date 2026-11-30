import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), mutate: vi.fn() }));
vi.mock('@/lib/client-api', () => ({ clientApi: api.get, clientMutation: api.mutate, ClientApiError: class extends Error { status?: number; errors?: Record<string, string[]> } }));
import { ClientProjectRequestCreatePage } from './ClientProjectRequestCreatePage';

const renderPage = (url = '/client/project-requests/create?office=7') => render(<MemoryRouter initialEntries={[url]}><Routes><Route path="/client/project-requests/create" element={<ClientProjectRequestCreatePage />} /><Route path="/client/find-offices" element={<div>Find an Office</div>} /><Route path="/client/project-requests/:id" element={<div>Request details</div>} /></Routes></MemoryRouter>);

describe('office project request', () => {
  beforeEach(() => { api.get.mockReset().mockImplementation((path: string) => Promise.resolve(path.startsWith('/offices/') ? { office: { id: 7, name: 'Atlas Office' } } : { categories: [{ id: 1, name: 'House Design' }, { id: 2, name: 'Construction Project' }] })); api.mutate.mockReset().mockResolvedValue({ request: { id: 42 } }); });
  it.each(['House Design', 'Construction Project'])('submits %s with office context and optional fields empty', async (service) => {
    renderPage();
    expect(await screen.findByText('Atlas Office')).toBeTruthy();
    const button = screen.getByRole('button', { name: 'Create Project Request' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Request title'), { target: { value: 'A home' } });
    fireEvent.change(screen.getByLabelText('Project details'), { target: { value: 'Residential design' } });
    fireEvent.change(screen.getByLabelText('Service'), { target: { value: service === 'House Design' ? '1' : '2' } });
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    await screen.findByText('Request details');
    const body = JSON.parse(api.mutate.mock.calls[0][1].body);
    expect(body).toMatchObject({ target_office_id: 7, category_id: service === 'House Design' ? 1 : 2, budget: null, target_execution_date: null });
    expect(body.submission_key).toBeTruthy();
  });
  it('redirects direct access without an office to the marketplace', async () => {
    renderPage('/client/project-requests/create');
    await waitFor(() => expect(screen.getByText('Find an Office')).toBeTruthy());
    expect(api.mutate).not.toHaveBeenCalled();
  });
});
