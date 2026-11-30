import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { ResetPasswordPage } from './ResetPasswordPage';

afterEach(() => vi.unstubAllGlobals());

describe('password recovery', () => {
  it('submits the request with CSRF and shows generic feedback', async () => {
    const fetch = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'csrf' }) }).mockResolvedValueOnce({ ok: true });
    vi.stubGlobal('fetch', fetch);
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Request reset link' }));
    expect((await screen.findByRole('status')).textContent).toContain('If an account exists');
    expect(fetch).toHaveBeenCalledWith('/api/forgot-password', expect.objectContaining({ method: 'POST', body: JSON.stringify({ email: 'user@example.test' }) }));
  });

  it('shows a network error and allows retry', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'Request reset link' }));
    expect((await screen.findByRole('alert')).textContent).toContain('Please try again');
    expect((screen.getByRole('button', { name: 'Request reset link' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('prevents a second submission while the first request is pending', async () => {
    let finish!: (value: { ok: boolean }) => void;
    const fetch = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'csrf' }) }).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    vi.stubGlobal('fetch', fetch);
    render(<MemoryRouter><ForgotPasswordPage /></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@example.test' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Request reset link' }).closest('form')!);
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
    fireEvent.submit(screen.getByRole('button', { name: 'Sending…' }).closest('form')!);
    expect(fetch).toHaveBeenCalledTimes(2);
    finish({ ok: true });
    expect(await screen.findByRole('status')).not.toBeNull();
  });

  it('submits the reset token and shows success only after the API succeeds', async () => {
    const fetch = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'csrf' }) }).mockResolvedValueOnce({ ok: true });
    vi.stubGlobal('fetch', fetch);
    render(<MemoryRouter initialEntries={['/reset-password/test-token?email=user%40example.test']}><Routes><Route path="/reset-password/:token" element={<ResetPasswordPage />} /></Routes></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'Password123' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('password has been reset'));
    expect(fetch).toHaveBeenCalledWith('/api/reset-password', expect.objectContaining({ body: expect.stringContaining('test-token') }));
  });

  it('reports invalid reset links without claiming success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ token: 'csrf' }) }).mockResolvedValueOnce({ ok: false, status: 422 }));
    render(<MemoryRouter initialEntries={['/reset-password/bad?email=user%40example.test']}><Routes><Route path="/reset-password/:token" element={<ResetPasswordPage />} /></Routes></MemoryRouter>);
    fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'Password123' } });
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Password123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));
    expect((await screen.findByRole('alert')).textContent).toContain('invalid');
    expect(screen.queryByRole('status')).toBeNull();
  });
});
