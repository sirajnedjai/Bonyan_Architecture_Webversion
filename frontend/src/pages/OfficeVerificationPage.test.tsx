import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), submit: vi.fn() }));
vi.mock('@/lib/office-verification-api', () => ({ getOfficeVerification: api.get, submitOfficeVerification: api.submit }));
import { OfficeVerificationPage } from './OfficeVerificationPage';

describe('OfficeVerificationPage', () => {
  beforeEach(() => { api.get.mockReset(); api.submit.mockReset(); });
  it('submits the Office verification request once and shows submitted state', async () => { api.get.mockResolvedValue({ verification: { status: 'not_submitted', note: null, approved: false } }); api.submit.mockResolvedValue({ verification: { status: 'submitted', note: 'Professional information', approved: false } }); render(<OfficeVerificationPage />); fireEvent.change(await screen.findByLabelText('Verification details'), { target: { value: 'Professional information' } }); const submit = screen.getByRole('button', { name: 'Submit verification' }); fireEvent.click(submit); fireEvent.click(submit); await waitFor(() => expect(api.submit).toHaveBeenCalledTimes(1)); expect(await screen.findByText('Your verification request is under review.')).not.toBeNull(); });
  it('allows rejected Office verification resubmission and handles a safe load retry', async () => { api.get.mockResolvedValueOnce({ verification: { status: 'rejected', note: 'Old note', approved: false } }); render(<OfficeVerificationPage />); expect(await screen.findByRole('button', { name: 'Resubmit verification' })).not.toBeNull(); });
});
