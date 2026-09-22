import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), submit: vi.fn() }));
vi.mock('@/lib/independent-verification-api', () => ({
  getIndependentVerification: api.get,
  submitIndependentVerification: api.submit,
}));

import { IndependentEngineerVerificationPage } from './IndependentEngineerVerificationPage';

const state = (status: 'not_submitted' | 'submitted' | 'under_review' | 'approved' | 'rejected', note: string | null = null) => ({ status, note, approved: status === 'approved' });

describe('IndependentEngineerVerificationPage', () => {
  beforeEach(() => { api.get.mockReset().mockResolvedValue(state('not_submitted')); api.submit.mockReset(); });

  it('shows loading then the supported note-only submission form', async () => {
    let resolve!: (value: ReturnType<typeof state>) => void;
    api.get.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    render(<IndependentEngineerVerificationPage />);
    expect(screen.getByText('Loading verification status…')).not.toBeNull();
    resolve(state('not_submitted'));
    expect(await screen.findByLabelText('Verification details')).not.toBeNull();
    expect(screen.queryByText(/upload/i)).toBeNull();
  });

  it('retries a failed status load', async () => {
    api.get.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(state('approved'));
    render(<IndependentEngineerVerificationPage />);
    expect(await screen.findByRole('alert')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Your professional profile is verified.')).not.toBeNull();
  });

  it('validates and submits the supported note, then refreshes status', async () => {
    api.submit.mockResolvedValue(state('submitted', 'License evidence'));
    api.get.mockResolvedValueOnce(state('not_submitted')).mockResolvedValueOnce(state('submitted', 'License evidence'));
    render(<IndependentEngineerVerificationPage />);
    const submit = await screen.findByRole('button', { name: 'Submit verification' });
    fireEvent.click(submit);
    expect(await screen.findByText('Please provide verification details.')).not.toBeNull();
    expect(api.submit).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Verification details'), { target: { value: 'License evidence' } });
    fireEvent.click(submit);
    await waitFor(() => expect(api.submit).toHaveBeenCalledWith({ note: 'License evidence' }));
    expect(await screen.findByText('Your verification request is under review.')).not.toBeNull();
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it('prevents duplicate submission while the request is pending', async () => {
    let resolve!: (value: ReturnType<typeof state>) => void;
    api.submit.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    api.get.mockResolvedValueOnce(state('not_submitted')).mockResolvedValueOnce(state('submitted', 'License evidence'));
    render(<IndependentEngineerVerificationPage />);
    fireEvent.change(await screen.findByLabelText('Verification details'), { target: { value: 'License evidence' } });
    const button = screen.getByRole('button', { name: 'Submit verification' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(api.submit).toHaveBeenCalledTimes(1);
    resolve(state('submitted', 'License evidence'));
    expect(await screen.findByText('Your verification request is under review.')).not.toBeNull();
  });

  it('renders a pending state without internal fields', async () => {
    const view = render(<IndependentEngineerVerificationPage />);
    expect(await screen.findByLabelText('Verification details')).not.toBeNull();
    view.unmount();
    api.get.mockResolvedValueOnce(state('submitted', 'Submitted safely'));
    render(<IndependentEngineerVerificationPage />);
    expect(await screen.findByText('Your verification request is under review.')).not.toBeNull();
    expect(screen.queryByText(/reviewer|storage path|user id/i)).toBeNull();
  });

  it('renders approved verification as read-only', async () => {
    api.get.mockResolvedValueOnce(state('approved'));
    render(<IndependentEngineerVerificationPage />);
    expect(await screen.findByText('Your professional profile is verified.')).not.toBeNull();
    expect(screen.queryByLabelText('Verification details')).toBeNull();
  });

  it('only offers resubmission for rejected verification', async () => {
    api.get.mockResolvedValueOnce(state('rejected'));
    render(<IndependentEngineerVerificationPage />);
    expect(await screen.findByRole('button', { name: 'Resubmit verification' })).not.toBeNull();
  });
});
