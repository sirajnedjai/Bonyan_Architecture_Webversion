import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientApiError } from '@/lib/client-api';

const mocks = vi.hoisted(() => ({ get: vi.fn(), update: vi.fn() }));

vi.mock('@/lib/client-settings-api', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client-settings-api')>('@/lib/client-settings-api')),
  getClientSettings: mocks.get,
  updateClientSettings: mocks.update,
}));

import { ClientSettingsPage } from './ClientSettingsPage';

const settings = { locale: 'en', timezone: 'UTC', date_format: 'Y-m-d' };

describe('ClientSettingsPage', () => {
  beforeEach(() => {
    mocks.get.mockReset().mockResolvedValue({ settings });
    mocks.update.mockReset().mockResolvedValue({ settings: { ...settings, timezone: 'Africa/Algiers' } });
  });
  afterEach(cleanup);

  it('loads persisted regional preferences and keeps save disabled until the form changes', async () => {
    render(<ClientSettingsPage />);
    expect(screen.getByLabelText('Loading Client Settings')).toBeTruthy();
    expect((await screen.findByLabelText('Language') as HTMLSelectElement).value).toBe('en');
    expect((screen.getByLabelText('Timezone') as HTMLSelectElement).value).toBe('UTC');
    expect((screen.getByLabelText('Date format') as HTMLSelectElement).value).toBe('Y-m-d');
    expect((screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getAllByRole('combobox')).toHaveLength(3);
  });

  it('submits only supported settings and locks duplicate saves while saving', async () => {
    let resolveUpdate: ((value: { settings: typeof settings }) => void) | undefined;
    mocks.update.mockImplementationOnce(() => new Promise((resolve) => { resolveUpdate = resolve; }));
    render(<ClientSettingsPage />);
    await screen.findByLabelText('Timezone');
    fireEvent.change(screen.getByLabelText('Timezone'), { target: { value: 'Africa/Algiers' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(mocks.update).toHaveBeenCalledWith({ locale: 'en', timezone: 'Africa/Algiers', date_format: 'Y-m-d' });
    expect((screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement).disabled).toBe(true);
    resolveUpdate?.({ settings: { ...settings, timezone: 'Africa/Algiers' } });
    expect(await screen.findByText('Settings saved.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Save Changes' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows retryable load and safe validation errors', async () => {
    mocks.get.mockRejectedValueOnce(new Error('SQLSTATE secret'));
    render(<ClientSettingsPage />);
    expect(await screen.findByText('Unable to load Client Settings.')).toBeTruthy();
    expect(screen.queryByText(/SQLSTATE/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(mocks.get).toHaveBeenCalledTimes(2));

    cleanup();
    mocks.update.mockRejectedValueOnce(new ClientApiError('internal validation detail', 422));
    render(<ClientSettingsPage />);
    fireEvent.change(await screen.findByLabelText('Language'), { target: { value: 'fr' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Some settings could not be saved. Please review your selections.')).toBeTruthy();
    expect(screen.queryByText(/internal validation detail/i)).toBeNull();
  });
});
