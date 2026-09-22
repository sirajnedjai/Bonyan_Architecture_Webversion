import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ api: vi.fn(), mutation: vi.fn() }));

vi.mock('@/lib/office-api', () => {
  class OfficeApiError extends Error {
    constructor(message: string, public readonly status?: number, public readonly errors?: Record<string, string[]>) { super(message); }
  }
  return { officeApi: mocks.api, officeMutation: mocks.mutation, OfficeApiError };
});

import { OfficeRolesPermissionsPage } from './OfficeRolesPermissionsPage';

const catalog = { permissions: [
  { group: 'Projects', permissions: [{ key: 'projects.progress', label: 'Update project progress', description: 'Keep delivery progress current.' }] },
  { group: 'Documents', permissions: [{ key: 'documents.upload', label: 'Upload documents' }] },
] };
const lead = { id: 1, name: 'Lead Engineer', permissions: ['projects.progress', 'documents.upload'], is_active: true, users: [{ id: 10, name: 'Amina Civil', email: 'amina@example.test' }] };
const roles = { roles: [lead] };
const engineers = { engineers: { data: [{ id: 7, full_name: 'Amina Civil', specialization: 'Civil Engineering', user: { id: 10, name: 'Amina Civil', email: 'amina@example.test' } }, { id: 8, full_name: 'Karim Structural', specialization: 'Structural Engineering', user: { id: 11, name: 'Karim Structural', email: 'karim@example.test' } }], total: 2 } };

describe('OfficeRolesPermissionsPage', () => {
  beforeEach(() => {
    mocks.api.mockReset().mockImplementation((path: string) => {
      if (path === '/team-roles') return Promise.resolve(roles);
      if (path === '/team-permissions') return Promise.resolve(catalog);
      if (path === '/engineers') return Promise.resolve(engineers);
      return Promise.reject(new Error('unknown endpoint'));
    });
    mocks.mutation.mockReset().mockResolvedValue({ message: 'ok' });
  });

  it('loads roles and renders permission labels from the backend catalog', async () => {
    render(<OfficeRolesPermissionsPage />);
    expect(await screen.findByText('Lead Engineer')).not.toBeNull();
    expect(screen.getByText('Update project progress')).not.toBeNull();
    expect(screen.getByText('Upload documents')).not.toBeNull();
    expect(screen.getByText('Assigned Engineers')).not.toBeNull();
  });

  it('shows a useful empty state when no roles exist', async () => {
    mocks.api.mockImplementation((path: string) => Promise.resolve(path === '/team-permissions' ? catalog : path === '/engineers' ? engineers : { roles: [] }));
    render(<OfficeRolesPermissionsPage />);
    expect(await screen.findByText('No internal roles yet')).not.toBeNull();
  });

  it('opens the create dialog, validates a blank name, and sends catalog permission keys', async () => {
    render(<OfficeRolesPermissionsPage />);
    await screen.findByText('Lead Engineer');
    fireEvent.click(screen.getByRole('button', { name: 'Create Role' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Create Role' }).at(-1)!);
    expect(screen.getByText('Role name is required.')).not.toBeNull();
    fireEvent.change(screen.getAllByRole('textbox').at(-1)!, { target: { value: 'Document Controller' } });
    fireEvent.click(screen.getByLabelText('Upload documents'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Create Role' }).at(-1)!);
    await waitFor(() => expect(mocks.mutation).toHaveBeenCalledWith('/team-roles', expect.objectContaining({ method: 'POST', body: JSON.stringify({ name: 'Document Controller', permissions: ['documents.upload'] }) })));
    expect(await screen.findByText('Role created successfully.')).not.toBeNull();
  });

  it('edits a role and requires confirmation before deactivation', async () => {
    render(<OfficeRolesPermissionsPage />);
    await screen.findByText('Lead Engineer');
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getAllByRole('textbox').length).toBeGreaterThan(1);
    fireEvent.change(screen.getAllByRole('textbox').at(-1)!, { target: { value: 'Principal Engineer' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(mocks.mutation).toHaveBeenCalledWith('/team-roles/1', expect.objectContaining({ method: 'PUT' })));
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate' }));
    expect(screen.getByRole('dialog', { name: 'Deactivate role?' })).not.toBeNull();
    expect(mocks.mutation).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Deactivate Role' }));
    await waitFor(() => expect(mocks.mutation).toHaveBeenCalledWith('/team-roles/1', expect.objectContaining({ method: 'PUT' })));
  });

  it('manages engineers, marks existing assignments, assigns another engineer, and detaches only after confirmation', async () => {
    render(<OfficeRolesPermissionsPage />);
    await screen.findByText('Lead Engineer');
    fireEvent.click(screen.getByRole('button', { name: 'Manage' }));
    expect(await screen.findByText('Amina Civil')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Assign Engineers' }));
    expect(screen.getByText('Assigned')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Assign' }));
    await waitFor(() => expect(mocks.mutation).toHaveBeenCalledWith('/team-roles/1/users', expect.objectContaining({ method: 'POST', body: JSON.stringify({ user_id: 11 }) })));
    fireEvent.click(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);
    fireEvent.click(screen.getByRole('button', { name: 'Remove Role' }));
    expect(screen.getByRole('dialog', { name: 'Remove role from Engineer?' })).not.toBeNull();
    expect(mocks.mutation).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove Role' }).at(-1)!);
    await waitFor(() => expect(mocks.mutation).toHaveBeenCalledWith('/team-roles/1/users/10', expect.objectContaining({ method: 'DELETE' })));
    expect(await screen.findByText(/Other roles and Office membership remain unchanged/)).not.toBeNull();
  });
});
