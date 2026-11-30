import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/common/WorkspaceSwitcher', () => ({ WorkspaceSwitcher: () => null }));
vi.mock('@/components/common/LogoutAction', () => ({ LogoutAction: () => <button type="button">Logout</button> }));

import { IndependentEngineerLayout } from './IndependentEngineerLayout';

describe('IndependentEngineerLayout', () => {
  it('removes unsupported Quick Create shortcuts and uses normalized navigation labels', () => {
    render(<MemoryRouter><IndependentEngineerLayout /></MemoryRouter>);

    expect(screen.queryByText('Quick Create')).toBeNull();
    expect(screen.queryByText('Create Offer')).toBeNull();
    expect(screen.queryByText('Add Calendar Event')).toBeNull();
    expect(screen.getByText('Proposals')).not.toBeNull();
    expect(screen.getByText('Ratings')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Ratings' }).getAttribute('href')).toBe('/engineer/independent/ratings');
  });

  it('exposes Portfolio exactly once in primary navigation', () => {
    render(<MemoryRouter><IndependentEngineerLayout /></MemoryRouter>);
    const links = screen.getAllByRole('link', { name: 'Portfolio' });
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('/engineer/independent/portfolio');
  });
});
