import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ api: vi.fn() }));
vi.mock('@/lib/client-api', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client-api')>('@/lib/client-api')),
  clientApi: mocks.api,
}));

import { ClientProjectRequestDetailPage } from './ClientProjectRequestDetailPage';
import { ClientEngineerDetailPage, ClientOfficeDetailPage } from './ClientMarketplaceDetailPages';

const renderRoute = (path: string, element: React.ReactNode) => render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/client/project-requests/:id" element={element} /><Route path="/client/find-offices/:id" element={element} /><Route path="/client/find-engineers/:id" element={element} /></Routes></MemoryRouter>);

describe('Client final detail pages', () => {
  beforeEach(() => mocks.api.mockReset());
  afterEach(cleanup);

  it('renders a typed project request with proposal navigation instead of a JSON dump', async () => {
    mocks.api.mockResolvedValue({ request: { id: 7, reference: 'REQ-7', title: 'Villa structural design', description: 'Detailed structural design scope.', category: 'Structural', status: 'receiving_proposals', budget: '15000.00', target_execution_date: '2026-10-01T00:00:00Z', requested_for_future: true, created_at: '2026-09-01T00:00:00Z', updated_at: '2026-09-02T00:00:00Z', proposal_summary: { total: 2, submitted: 2, accepted: null }, client_id: 99, quotations: [{ private: true }] } });
    renderRoute('/client/project-requests/7', <ClientProjectRequestDetailPage />);
    expect(screen.getByLabelText('Loading project request')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Villa structural design' })).toBeTruthy();
    expect(screen.getByText('Detailed structural design scope.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View Proposals' }).getAttribute('href')).toBe('/client/proposals');
    expect(screen.queryByText(/client_id|quotations|private/i)).toBeNull();
  });

  it('renders only safe office marketplace fields', async () => {
    mocks.api.mockResolvedValue({ office: { id: 3, name: 'Atlas Engineering', headline: 'Structural specialists', description: 'Public office profile.', city: 'Algiers', category: 'Structural', specializations: ['Concrete'], is_verified: true, rating: 4.8, reviews_count: 12, engineers_count: 4, years_active: 8, owner_id: 12, private_email: 'hidden@example.test' } });
    renderRoute('/client/find-offices/3', <ClientOfficeDetailPage />);
    expect(await screen.findByRole('heading', { name: 'Atlas Engineering' })).toBeTruthy();
    expect(screen.getByText('Public office profile.')).toBeTruthy();
    expect(screen.getByText('Concrete')).toBeTruthy();
    expect(screen.queryByText(/owner_id|hidden@example/i)).toBeNull();
  });

  it('renders only safe independent engineer marketplace fields', async () => {
    mocks.api.mockResolvedValue({ engineer: { id: 5, name: 'Amina Karim', headline: 'Civil Engineer', bio: 'Independent engineering profile.', location: 'Oran', specialization: { id: 2, name: 'Civil Engineering' }, is_verified: true, rating: { average: 4.5, count: 8 }, completed_projects_count: 6, years_of_experience: 9, engineering_office_id: 20, user: { email: 'private@example.test' } } });
    renderRoute('/client/find-engineers/5', <ClientEngineerDetailPage />);
    expect(await screen.findByRole('heading', { name: 'Amina Karim' })).toBeTruthy();
    expect(screen.getByText('Independent engineering profile.')).toBeTruthy();
    expect(screen.getByText('Civil Engineering')).toBeTruthy();
    expect(screen.queryByText(/engineering_office_id|private@example/i)).toBeNull();
  });

  it('uses safe unavailable states for each detail route', async () => {
    mocks.api.mockResolvedValue({ office: null });
    renderRoute('/client/find-offices/404', <ClientOfficeDetailPage />);
    expect(await screen.findByText('Unable to load this engineering office. Please try again.')).toBeTruthy();
    expect(screen.queryByText(/SQL trace/i)).toBeNull();
  });
});
