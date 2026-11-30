import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  engineers: vi.fn(),
  invitations: vi.fn(),
  create: vi.fn(),
  eligibility: vi.fn(),
  cancel: vi.fn(),
  detail: vi.fn(),
  assign: vi.fn(),
  unassign: vi.fn(),
  remove: vi.fn(),
}));

vi.mock('@/lib/office-api', async () => {
  class OfficeApiError extends Error {
    constructor(message: string, public readonly status?: number, public readonly errors?: Record<string, string[]>) { super(message); }
  }
  return { officeApi: mocks.engineers, OfficeApiError };
});
vi.mock('@/lib/office-engineer-invitations-api', async () => {
  const { OfficeApiError } = await import('@/lib/office-api');
  return { OfficeApiError, listOfficeEngineerInvitations: (status?: string) => status === 'declined' ? Promise.resolve({ invitations: { data: [], total: 0, current_page: 1, last_page: 1 } }) : mocks.invitations(), createOfficeEngineerInvitation: mocks.create, cancelOfficeEngineerInvitation: mocks.cancel, checkOfficeEngineerInvitationEmail: mocks.eligibility };
});
vi.mock('@/lib/office-engineer-management-api', () => ({
  getOfficeEngineerDetail: mocks.detail,
  assignOfficeEngineer: mocks.assign,
  unassignOfficeEngineer: mocks.unassign,
  removeOfficeEngineerMembership: mocks.remove,
}));

import { OfficeTeamManagementPage } from './OfficeTeamManagementPage';

const engineerResponse = { engineers: { data: [{ id: 1, full_name: 'Amina Civil', specialization: 'Civil Engineering', status: 'active', is_available: true, years_of_experience: 4, city: 'Algiers', active_projects_count: 1 }], total: 1, current_page: 1, last_page: 1 } };
const emptyInvitations = { invitations: { data: [], total: 0, current_page: 1, last_page: 1 } };
const pending = { id: 12, name: 'Meriem Engineer', email: 'meriem@example.test', specialization: 'Structural Engineering', phone: null, status: 'pending', created_at: '2026-09-01T10:00:00Z', expires_at: '2026-09-04T10:00:00Z' };
const projectResponse = { projects: { data: [{ id: 5, title: 'Civic Centre', status: 'active', ends_at: '2026-11-01T00:00:00Z' }], total: 1, current_page: 1, last_page: 1 } };
const detail = { id: 1, name: 'Amina Civil', email: 'amina@example.test', phone: '+213 555 000 000', specialization: 'Civil Engineering', status: 'active', is_available: true, member_since: '2026-08-01T10:00:00Z', active_projects_count: 1, completed_projects_count: 2, current_assignments_count: 1, assigned_projects: [{ id: 5, title: 'Civic Centre', status: 'active', progress: 30, deadline: '2026-11-01T00:00:00Z', assignment_role: 'Lead Engineer', assigned_at: '2026-09-01T00:00:00Z' }] };

describe('OfficeTeamManagementPage', () => {
  beforeEach(() => {
    mocks.engineers.mockReset().mockImplementation((path: string) => Promise.resolve(path.startsWith('/projects') ? projectResponse : engineerResponse));
    mocks.invitations.mockReset().mockResolvedValue(emptyInvitations);
    mocks.create.mockReset();
    mocks.eligibility.mockReset().mockResolvedValue({ status: 'new_email' });
    mocks.cancel.mockReset();
    mocks.detail.mockReset().mockResolvedValue({ engineer: detail });
    mocks.assign.mockReset().mockResolvedValue({ message: 'Engineer assigned to project successfully.' });
    mocks.unassign.mockReset().mockResolvedValue({ message: 'Engineer unassigned from project.' });
    mocks.remove.mockReset().mockResolvedValue({ message: 'Engineer removed from Office successfully.' });
  });

  it('loads existing engineers and the pending invitation empty state', async () => {
    render(<OfficeTeamManagementPage />);
    expect(await screen.findByText('Amina Civil')).not.toBeNull();
    expect(screen.getByText(/No pending invitations/)).not.toBeNull();
  });

  it('validates the invitation form before creation', async () => {
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: /Add Engineer/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Send Invitation' }));
    expect(screen.getByText('Full name is required.')).not.toBeNull();
    expect(screen.getByText('Email is required.')).not.toBeNull();
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'invalid' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send Invitation' }));
    expect(screen.getByText('Enter a valid email address.')).not.toBeNull();
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it('creates an invitation, refreshes the list, and never renders a setup token', async () => {
    mocks.create.mockResolvedValue({ invitation: { ...pending, setup_token: 'secret-token' } });
    mocks.invitations.mockResolvedValueOnce(emptyInvitations).mockResolvedValueOnce({ invitations: { data: [pending], total: 1, current_page: 1, last_page: 1 } });
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: /Add Engineer/i }));
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: pending.name } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: pending.email } });
    await waitFor(() => expect(mocks.eligibility).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Send Invitation' }));
    expect(await screen.findByText('Engineer invitation sent successfully.')).not.toBeNull();
    expect((await screen.findAllByText(pending.email)).length).toBeGreaterThan(0);
    expect(screen.queryByText('secret-token')).toBeNull();
  });

  it('sends an invitation to an existing engineer using the verified account name', async () => {
    mocks.eligibility.mockResolvedValue({ status: 'existing_independent_engineer', engineer: { name: 'Existing Engineer', specialization: 'Civil' } });
    mocks.create.mockResolvedValue({ invitation: pending });
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: /Add Engineer/i }));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'existing@example.test' } });
    await screen.findByText('Existing independent engineer found on BONYAN.');
    expect(screen.queryByLabelText('Full Name')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Send Invitation' }));
    await waitFor(() => expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Existing Engineer', email: 'existing@example.test' })));
  });

  it('maps invitation conflicts and backend field validation safely', async () => {
    const { OfficeApiError } = await import('@/lib/office-engineer-invitations-api');
    mocks.create
      .mockRejectedValueOnce(new OfficeApiError('This email already belongs to a BONYAN account.', 409))
      .mockRejectedValueOnce(new OfficeApiError('A pending invitation already exists.', 409))
      .mockRejectedValueOnce(new OfficeApiError('Validation failed.', 422, { phone: ['The phone number is invalid.'] }));
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: /Add Engineer/i }));
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: pending.name } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: pending.email } });
    await waitFor(() => expect(mocks.eligibility).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Send Invitation' }));
    expect(await screen.findByText('This email is already associated with a BONYAN account.')).not.toBeNull();
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'second@example.test' } });
    await waitFor(() => expect(mocks.eligibility).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button', { name: 'Send Invitation' }));
    expect(await screen.findByText('A pending invitation already exists for this engineer.')).not.toBeNull();
    fireEvent.change(screen.getByLabelText(/^Email/), { target: { value: 'third@example.test' } });
    await waitFor(() => expect(mocks.eligibility).toHaveBeenCalledTimes(3));
    fireEvent.click(screen.getByRole('button', { name: 'Send Invitation' }));
    expect(await screen.findByText('The phone number is invalid.')).not.toBeNull();
  });

  it('shows a safe retryable message when invitation email delivery fails', async () => {
    const { OfficeApiError } = await import('@/lib/office-engineer-invitations-api');
    mocks.create.mockRejectedValueOnce(new OfficeApiError('Service unavailable.', 503));
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: /Add Engineer/i }));
    fireEvent.change(screen.getByLabelText('Full Name'), { target: { value: pending.name } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: pending.email } });
    await waitFor(() => expect(mocks.eligibility).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Send Invitation' }));
    expect(await screen.findByText('We could not send the invitation email. Please try again.')).not.toBeNull();
  });

  it('requires confirmation before cancelling and refreshes pending invitations afterward', async () => {
    mocks.invitations.mockResolvedValueOnce({ invitations: { data: [pending], total: 1, current_page: 1, last_page: 1 } }).mockResolvedValueOnce(emptyInvitations);
    mocks.cancel.mockResolvedValue({ invitation: { ...pending, status: 'cancelled' } });
    render(<OfficeTeamManagementPage />);
    expect((await screen.findAllByText(pending.email)).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel Invitation' })[0]);
    expect(screen.getByRole('dialog', { name: 'Cancel invitation?' })).not.toBeNull();
    expect(mocks.cancel).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel Invitation' }).at(-1)!);
    expect(await screen.findByText('Invitation cancelled.')).not.toBeNull();
    await waitFor(() => expect(screen.getByText(/No pending invitations/)).not.toBeNull());
  });

  it('shows a safe cancellation failure state', async () => {
    mocks.invitations.mockResolvedValue({ invitations: { data: [pending], total: 1, current_page: 1, last_page: 1 } });
    mocks.cancel.mockRejectedValue(new Error('not found'));
    render(<OfficeTeamManagementPage />);
    expect((await screen.findAllByText(pending.email)).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel Invitation' })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Cancel Invitation' }).at(-1)!);
    expect(await screen.findByText('We could not cancel this invitation. Please try again.')).not.toBeNull();
  });

  it('opens engineer details and renders the current assignment workload', async () => {
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: 'View Details' }));
    expect(await screen.findByRole('dialog', { name: 'Engineer Details' })).not.toBeNull();
    expect(screen.getAllByText('Current Assignments').length).toBeGreaterThan(0);
    expect(screen.getByText('Civic Centre')).not.toBeNull();
    expect(screen.getByText('+213 555 000 000')).not.toBeNull();
  });

  it('loads projects, assigns an engineer, and refreshes the visible workload', async () => {
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getAllByRole('button', { name: 'Assign Project' }).at(-1)!);
    expect(await screen.findByRole('dialog', { name: 'Assign Project' })).not.toBeNull();
    fireEvent.change(screen.getByLabelText('Project'), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText('Assignment Role (optional)'), { target: { value: 'Lead Architect' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Assign Project' }).at(-1)!);
    await waitFor(() => expect(mocks.assign).toHaveBeenCalledWith(5, 1, 'Lead Architect'));
    expect(await screen.findByText('Engineer assigned to project successfully.')).not.toBeNull();
  });

  it('requires confirmation before unassigning and refreshes engineer details', async () => {
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: 'View Details' }));
    await screen.findByText('Civic Centre');
    fireEvent.click(screen.getByRole('button', { name: 'Unassign' }));
    expect(screen.getByRole('dialog', { name: 'Remove project assignment?' })).not.toBeNull();
    expect(mocks.unassign).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: /^Unassign$/ }).at(-1)!);
    await waitFor(() => expect(mocks.unassign).toHaveBeenCalledWith(5, 1));
    expect(await screen.findByText('Engineer unassigned from project.')).not.toBeNull();
  });

  it('requires confirmation to remove an engineer and refreshes the team count on success', async () => {
    const emptyEngineers = { engineers: { data: [], total: 0, current_page: 1, last_page: 1 } };
    mocks.engineers.mockImplementation((path: string) => Promise.resolve(path.startsWith('/projects') ? projectResponse : engineerResponse));
    mocks.engineers.mockResolvedValueOnce(engineerResponse).mockResolvedValueOnce(emptyEngineers);
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: 'View Details' }));
    await screen.findByText('Civic Centre');
    fireEvent.click(screen.getByRole('button', { name: 'Remove from Office' }));
    expect(screen.getByRole('dialog', { name: 'Remove Engineer from Office?' })).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Remove from Office' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove from Office' }).at(-1)!);
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith(1));
    expect(await screen.findByText('Engineer removed from Office successfully.')).not.toBeNull();
    expect(screen.getByText('No engineers yet')).not.toBeNull();
  });

  it('keeps the engineer visible and explains an active-assignment removal conflict', async () => {
    const { OfficeApiError } = await import('@/lib/office-api');
    mocks.remove.mockRejectedValue(new OfficeApiError('This engineer cannot be removed while they have active project assignments.', 409));
    render(<OfficeTeamManagementPage />);
    await screen.findByText('Amina Civil');
    fireEvent.click(screen.getByRole('button', { name: 'View Details' }));
    await screen.findByText('Civic Centre');
    fireEvent.click(screen.getByRole('button', { name: 'Remove from Office' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove from Office' }).at(-1)!);
    expect(await screen.findByText(/cannot be removed while they still have active project assignments/i)).not.toBeNull();
    expect(screen.getAllByText('Amina Civil').length).toBeGreaterThan(0);
  });
});
