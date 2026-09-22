import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => vi.fn());
vi.mock('@/lib/client-api', () => ({ clientApi: api }));

import { ClientEngineersWorkspacePage } from './ClientEngineersWorkspacePage';

describe('ClientEngineersWorkspacePage', () => {
  it('uses the safe specialization and rating resource without an avatar path', async () => {
    api.mockResolvedValueOnce({
      engineers: { data: [{ id: 4, name: 'Amina Engineer', headline: 'Structural Engineer', bio: 'Safe biography', location: 'Algiers', specialization: { id: 2, name: 'Structural' }, is_verified: true, rating: { average: 4.5, count: 2 }, completed_projects_count: 3, years_of_experience: 5 }], current_page: 1, last_page: 1 },
      categories: ['Structural'],
    });
    render(<MemoryRouter><ClientEngineersWorkspacePage /></MemoryRouter>);

    expect(await screen.findByText('Amina Engineer')).not.toBeNull();
    expect(screen.getAllByText('Structural')).toHaveLength(2);
    expect(screen.getByText('(2 ratings)')).not.toBeNull();
    expect(screen.queryByText(/reviews/i)).toBeNull();
    expect(screen.queryByAltText('Amina Engineer profile')).toBeNull();
  });
});
