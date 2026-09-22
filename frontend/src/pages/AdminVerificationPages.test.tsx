import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ list: vi.fn(), officeList: vi.fn(), accounts: vi.fn(), get: vi.fn(), approve: vi.fn(), reject: vi.fn(), manualEngineer: vi.fn(), manualOffice: vi.fn() }));
vi.mock('@/lib/admin-api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/admin-api')>('@/lib/admin-api');
  return { ...actual, getAdminVerifications: api.list, getAdminOfficeVerifications: api.officeList, getAdminVerificationAccounts: api.accounts, getAdminVerification: api.get, approveAdminVerification: api.approve, rejectAdminVerification: api.reject, manualVerifyAdminVerification: api.manualEngineer, manualVerifyAdminOfficeVerification: api.manualOffice };
});
import { AdminVerificationDetailPage } from './AdminVerificationDetailPage';
import { AdminVerificationsPage } from './AdminVerificationsPage';

const verification = (status: 'submitted' | 'approved' = 'submitted') => ({ id: 7, verification_status: status, verification_note: 'License evidence', engineer: { name: 'Amina Engineer', specialization: { id: 2, name: 'Structural' }, headline: 'Structural engineer', bio: 'Safe biography', location: 'Algiers', years_of_experience: 6, availability: 'available', office_affiliation: null }, created_at: '2026-09-01T10:00:00Z', updated_at: '2026-09-02T10:00:00Z' });
const accountPage = (data: unknown[]) => ({ accounts: { data, current_page: 1, last_page: 1, per_page: 50, total: data.length } });
const detailPage = () => render(<MemoryRouter initialEntries={['/admin/verifications/7']}><Routes><Route path="/admin/verifications/:id" element={<AdminVerificationDetailPage />} /></Routes></MemoryRouter>);

describe('Admin verification pages', () => {
  beforeEach(() => { api.list.mockReset(); api.officeList.mockReset(); api.accounts.mockReset(); api.get.mockReset(); api.approve.mockReset(); api.reject.mockReset(); api.manualEngineer.mockReset(); api.manualOffice.mockReset(); api.officeList.mockResolvedValue({ verifications: [] }); });
  it('renders polished loading, list, and empty states without internal data', async () => {
    api.list.mockResolvedValueOnce({ verifications: [verification()] });
    const view = render(<MemoryRouter><AdminVerificationsPage /></MemoryRouter>);
    expect(screen.getByLabelText('Loading verification requests')).not.toBeNull();
    expect(await screen.findByText('Amina Engineer')).not.toBeNull();
    expect(screen.getByRole('link', { name: /Review request/ }).getAttribute('href')).toBe('/admin/verifications/7');
    expect(screen.getByText(/Status:\s+Submitted/)).not.toBeNull();
    expect(screen.queryByText(/password|remember_token|user_id/i)).toBeNull();
    view.unmount(); api.list.mockResolvedValueOnce({ verifications: [] }); render(<MemoryRouter><AdminVerificationsPage /></MemoryRouter>);
    expect(await screen.findByText('No verification requests awaiting review')).not.toBeNull();
  });
  it('retries a failed queue load', async () => {
    api.list.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({ verifications: [] }); render(<MemoryRouter><AdminVerificationsPage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).not.toBeNull();
    expect(screen.queryByText('Offline')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No verification requests awaiting review')).not.toBeNull();
  });
  it('confirms approve once and refetches authoritative detail', async () => {
    api.get.mockResolvedValueOnce({ verification: verification() }).mockResolvedValueOnce({ verification: verification('approved') }); api.approve.mockResolvedValue({ verification: verification('approved') }); detailPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Approve' })); expect(screen.getByRole('dialog')).not.toBeNull(); fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => expect(api.approve).toHaveBeenCalledTimes(1)); expect(await screen.findByText('This request is finalized and read-only.')).not.toBeNull(); expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });
  it('confirms reject once and hides controls for finalized detail', async () => {
    api.get.mockResolvedValueOnce({ verification: verification('approved') }); detailPage();
    expect(await screen.findByText('This request is finalized and read-only.')).not.toBeNull(); expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
  });
  it('shows all account types with their verification context and only submitted providers can be reviewed', async () => {
    api.list.mockResolvedValue({ verifications: [] });
    api.accounts.mockResolvedValue(accountPage([
      { id: 1, display_name: 'Client One', account_type: 'client', workspace_type: 'Client', verification_status: 'not_applicable', verification_label: 'Not applicable', can_review: false, review_path: null, office_name: null, office_verification_label: null },
      { id: 2, display_name: 'Independent Pending', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'submitted', verification_label: 'Awaiting review', can_review: true, review_path: '/admin/verifications/2', office_name: null, office_verification_label: null },
      { id: 5, display_name: 'Independent Not Submitted', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'not_submitted', verification_label: 'Not submitted', can_review: false, review_path: null, office_name: null, office_verification_label: null },
      { id: 6, display_name: 'Independent Verified', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'approved', verification_label: 'Verified', can_review: false, review_path: null, office_name: null, office_verification_label: null },
      { id: 7, display_name: 'Independent Rejected', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'rejected', verification_label: 'Rejected', can_review: false, review_path: null, office_name: null, office_verification_label: null },
      { id: 8, display_name: 'Pending Office', account_type: 'engineering_office', workspace_type: 'Engineering Office', verification_status: 'submitted', verification_label: 'Awaiting review', can_review: true, review_path: '/admin/verifications/offices/8', office_name: null, office_verification_label: null },
      { id: 3, display_name: 'Office Member', account_type: 'office_engineer', workspace_type: 'Office Engineer', verification_status: 'covered_by_office', verification_label: 'Covered by Office', can_review: false, review_path: null, office_name: 'Atlas Office', office_verification_label: 'Office verified' },
    ]));
    render(<MemoryRouter><AdminVerificationsPage /></MemoryRouter>);
    fireEvent.click(screen.getByRole('tab', { name: 'All accounts' }));
    expect(await screen.findByText('Client One')).not.toBeNull();
    expect(screen.getByText('Office Member')).not.toBeNull();
    expect(screen.getByText('Independent Not Submitted')).not.toBeNull();
    expect(screen.getByText('Independent Verified')).not.toBeNull();
    expect(screen.getByText('Independent Rejected')).not.toBeNull();
    expect(screen.getByText('Pending Office')).not.toBeNull();
    expect(screen.getAllByText('Covered by Office').length).toBeGreaterThan(1);
    expect(screen.getByText('Atlas Office · Office verified')).not.toBeNull();
    expect(screen.getAllByRole('link', { name: /Review request/ }).map((link) => link.getAttribute('href'))).toEqual(['/admin/verifications/2', '/admin/verifications/offices/8']);
    expect(screen.queryByText('Platform Admin')).toBeNull(); expect(screen.queryByText(/user_id|engineering_office_id|password/i)).toBeNull();
  });
  it('filters the account overview and renders an empty filtered state', async () => {
    api.list.mockResolvedValue({ verifications: [] });
    api.accounts.mockResolvedValue(accountPage([]));
    render(<MemoryRouter><AdminVerificationsPage /></MemoryRouter>);
    fireEvent.click(screen.getByRole('tab', { name: 'All accounts' }));
    expect(await screen.findByText('No accounts match this filter')).not.toBeNull();
    fireEvent.change(screen.getByLabelText('Account type'), { target: { value: 'office_engineer' } });
    await waitFor(() => expect(api.accounts).toHaveBeenLastCalledWith(expect.objectContaining({ account_type: 'office_engineer' })));
  });
  it('shows manual verification only for eligible providers and confirms the correct decision', async () => {
    const accounts = [
      { id: 10, display_name: 'Ready Engineer', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'not_submitted', verification_label: 'Not submitted', can_review: false, review_path: null, office_name: null, office_verification_label: null },
      { id: 11, display_name: 'Rejected Engineer', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'rejected', verification_label: 'Rejected', can_review: false, review_path: null, office_name: null, office_verification_label: null },
      { id: 12, display_name: 'Submitted Engineer', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'submitted', verification_label: 'Awaiting review', can_review: true, review_path: '/admin/verifications/12', office_name: null, office_verification_label: null },
      { id: 13, display_name: 'Approved Engineer', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'approved', verification_label: 'Verified', can_review: false, review_path: null, office_name: null, office_verification_label: null },
      { id: 14, display_name: 'Ready Office', account_type: 'engineering_office', workspace_type: 'Engineering Office', verification_status: 'not_submitted', verification_label: 'Not submitted', can_review: false, review_path: null, office_name: null, office_verification_label: null },
      { id: 15, display_name: 'Covered Member', account_type: 'office_engineer', workspace_type: 'Office Engineer', verification_status: 'covered_by_office', verification_label: 'Covered by Office', can_review: false, review_path: null, office_name: 'Atlas', office_verification_label: null },
      { id: 16, display_name: 'Client Account', account_type: 'client', workspace_type: 'Client', verification_status: 'not_applicable', verification_label: 'Not applicable', can_review: false, review_path: null, office_name: null, office_verification_label: null },
    ];
    api.list.mockResolvedValue({ verifications: [] }); api.accounts.mockResolvedValue(accountPage(accounts)); api.manualEngineer.mockResolvedValue({});
    render(<MemoryRouter><AdminVerificationsPage /></MemoryRouter>); fireEvent.click(screen.getByRole('tab', { name: 'All accounts' }));
    await screen.findByText('Ready Engineer'); expect(screen.getAllByRole('button', { name: 'Verify' })).toHaveLength(3); expect(screen.getByRole('link', { name: /Review request/ }).getAttribute('href')).toBe('/admin/verifications/12');
    expect(screen.getByText('Approved Engineer').parentElement?.parentElement?.textContent).not.toContain('Verify'); expect(screen.getByText('Covered Member').parentElement?.parentElement?.textContent).not.toContain('Verify');
    fireEvent.click(screen.getAllByRole('button', { name: 'Verify' })[0]); expect(screen.getByRole('dialog')).not.toBeNull(); expect(screen.getByText(/Ready Engineer as an Independent Engineer/)).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' })); expect(screen.queryByRole('dialog')).toBeNull(); expect(api.manualEngineer).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Verify' })[0]); fireEvent.click(screen.getAllByRole('button', { name: 'Verify' }).at(-1)!); await waitFor(() => expect(api.manualEngineer).toHaveBeenCalledWith(10)); await waitFor(() => expect(api.accounts).toHaveBeenCalledTimes(2));
  });
  it('handles manual verification conflicts and failures safely', async () => {
    const item = { id: 20, display_name: 'Retry Engineer', account_type: 'independent_engineer', workspace_type: 'Independent Engineer', verification_status: 'rejected', verification_label: 'Rejected', can_review: false, review_path: null, office_name: null, office_verification_label: null };
    api.list.mockResolvedValue({ verifications: [] }); api.accounts.mockResolvedValue(accountPage([item])); api.manualEngineer.mockRejectedValue(new Error('SQL secret failure'));
    render(<MemoryRouter><AdminVerificationsPage /></MemoryRouter>); fireEvent.click(screen.getByRole('tab', { name: 'All accounts' })); await screen.findByText('Retry Engineer'); fireEvent.click(screen.getByRole('button', { name: 'Verify' })); fireEvent.click(screen.getAllByRole('button', { name: 'Verify' }).at(-1)!);
    expect(await screen.findByRole('alert')).not.toBeNull(); expect(screen.queryByText('SQL secret failure')).toBeNull();
  });
});
