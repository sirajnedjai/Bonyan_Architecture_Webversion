import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), mutate: vi.fn() }));
vi.mock('@/lib/client-api', () => ({ ClientApiError: class ClientApiError extends Error {}, clientApi: api.get, clientMutation: api.mutate }));
import { ClientProfileWorkspacePage } from './ClientProfileWorkspacePage';

const profile = { profile: { account: { name: 'Client Name', email: 'client@test.dev', phone: '123', location: 'Algiers', member_since: '2026-01-01T00:00:00Z' }, organization: { company_name: 'BONYAN Client', address: 'Safe address' } } };
describe('ClientProfileWorkspacePage', () => { beforeEach(() => { api.get.mockReset().mockResolvedValue(profile); api.mutate.mockReset().mockResolvedValue(profile); }); it('loads the safe profile DTO and preserves editing', async () => { render(<MemoryRouter><ClientProfileWorkspacePage /></MemoryRouter>); expect(await screen.findByText('Client Name')).not.toBeNull(); expect(screen.queryByText(/account id/i)).toBeNull(); expect(screen.queryByText(/avatar_path/i)).toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Edit Profile' })); fireEvent.change(screen.getByLabelText('Company'), { target: { value: 'Updated company' } }); fireEvent.click(screen.getByRole('button', { name: 'Save Changes' })); await waitFor(() => expect(api.mutate).toHaveBeenCalled()); }); });
