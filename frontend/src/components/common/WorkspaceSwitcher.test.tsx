import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ user: { role: 'engineer', engineer_workspace: 'office', has_personal_workspace: true } }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => auth }));
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

describe('WorkspaceSwitcher', () => {
  it('links affiliated engineers to their personal workspace', () => {
    render(<MemoryRouter><WorkspaceSwitcher current="office" /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Personal Workspace' }).getAttribute('href')).toBe('/engineer/independent/dashboard');
  });
  it('explains restrictions in the personal workspace', () => {
    render(<MemoryRouter><WorkspaceSwitcher current="personal" noticeOnly /></MemoryRouter>);
    expect(screen.getByRole('status').textContent).toContain('New independent opportunities and proposals are unavailable');
  });
});
