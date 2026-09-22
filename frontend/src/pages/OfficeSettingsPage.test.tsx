import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OfficeApiError } from '@/lib/office-api';

const mocks = vi.hoisted(() => ({ settings: vi.fn(), options: vi.fn(), update: vi.fn() }));

vi.mock('@/lib/office-settings-api', async () => ({
  ...(await vi.importActual<typeof import('@/lib/office-settings-api')>('@/lib/office-settings-api')),
  getOfficeSettings: mocks.settings,
  getOfficeSettingsOptions: mocks.options,
  updateOfficeSettings: mocks.update,
}));

import { OfficeSettingsPage } from './OfficeSettingsPage';

const settings = { timezone: 'Africa/Algiers', currency: 'DZD', currency_locked: false };
const options = {
  timezones: [
    { value: 'UTC', label: 'UTC' },
    { value: 'Africa/Algiers', label: 'Africa/Algiers' },
    { value: 'Europe/Paris', label: 'Europe/Paris' },
  ],
  currencies: [{ value: 'DZD', label: 'Algerian Dinar', symbol: 'DZD' }],
};

describe('OfficeSettingsPage', () => {
  beforeEach(() => {
    mocks.settings.mockReset().mockResolvedValue({ settings });
    mocks.options.mockReset().mockResolvedValue(options);
    mocks.update.mockReset().mockResolvedValue({ settings: { ...settings, timezone: 'Europe/Paris' } });
  });
  afterEach(cleanup);

  it('renders functional V1 settings only, from backend options', async () => {
    const dateTimeFormat = vi.spyOn(Intl, 'DateTimeFormat');
    render(<OfficeSettingsPage />);
    expect(await screen.findByRole('heading', { name: 'Office Settings' })).toBeTruthy();
    expect((screen.getByLabelText('Timezone') as HTMLSelectElement).value).toBe('Africa/Algiers');
    expect(screen.getByRole('option', { name: 'Europe/Paris' })).toBeTruthy();
    expect(screen.getByText('Algerian Dinar (DZD)')).toBeTruthy();
    expect(screen.getByText('BONYAN V1 currently supports DZD only.')).toBeTruthy();
    expect(screen.queryByText('Language')).toBeNull();
    expect(screen.queryByText('Date Format')).toBeNull();
    expect(screen.queryByText('Notifications')).toBeNull();
    expect(screen.queryByText('Theme')).toBeNull();
    expect(dateTimeFormat).toHaveBeenCalledWith(undefined, expect.objectContaining({ timeZone: 'Africa/Algiers' }));
    dateTimeFormat.mockRestore();
  });

  it('shows the locked currency explanation without a fake currency selector', async () => {
    mocks.settings.mockResolvedValueOnce({ settings: { ...settings, currency_locked: true, currency_lock_reason: 'financial_activity' } });
    render(<OfficeSettingsPage />);
    expect(await screen.findByText('Currency locked')).toBeTruthy();
    expect(screen.getByText('Currency cannot be changed after financial activity has been recorded for this office.')).toBeTruthy();
    expect(screen.queryByRole('combobox', { name: 'Currency' })).toBeNull();
  });

  it('tracks dirty state and saves only the selected timezone', async () => {
    render(<OfficeSettingsPage />);
    const save = await screen.findByRole('button', { name: 'Save Changes' });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Timezone'), { target: { value: 'Europe/Paris' } });
    expect((save as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(save);
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({ timezone: 'Europe/Paris' }));
    expect(await screen.findByText('Timezone updated to Europe/Paris.')).toBeTruthy();
    expect((save as HTMLButtonElement).disabled).toBe(true);
  });

  it('disables duplicate saves while a settings update is in flight', async () => {
    let resolveUpdate: ((value: { settings: typeof settings }) => void) | undefined;
    mocks.update.mockImplementationOnce(() => new Promise((resolve) => { resolveUpdate = resolve; }));
    render(<OfficeSettingsPage />);
    await screen.findByLabelText('Timezone');
    fireEvent.change(screen.getByLabelText('Timezone'), { target: { value: 'Europe/Paris' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    const saving = screen.getByRole('button', { name: 'Saving...' }) as HTMLButtonElement;
    expect(saving.disabled).toBe(true);
    resolveUpdate?.({ settings: { ...settings, timezone: 'Europe/Paris' } });
    await screen.findByText('Timezone updated to Europe/Paris.');
  });

  it('uses safe error states and never falls back to free-text timezone entry', async () => {
    mocks.settings.mockRejectedValueOnce(new Error('SQLSTATE secret'));
    render(<OfficeSettingsPage />);
    expect(await screen.findByText('Unable to load Office Settings.')).toBeTruthy();
    expect(screen.queryByText('SQLSTATE secret')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(mocks.settings).toHaveBeenCalledTimes(2));

    cleanup();
    mocks.options.mockRejectedValueOnce(new Error('options secret'));
    render(<OfficeSettingsPage />);
    expect(await screen.findByText('Unable to load timezone options.')).toBeTruthy();
    expect(screen.queryByLabelText('Timezone')).toBeNull();
    expect(screen.queryByText('options secret')).toBeNull();
  });

  it('maps validation and currency-conflict responses safely', async () => {
    mocks.update.mockRejectedValueOnce(new OfficeApiError('internal validation detail', 422, { timezone: ['invalid'] }));
    render(<OfficeSettingsPage />);
    await screen.findByLabelText('Timezone');
    fireEvent.change(screen.getByLabelText('Timezone'), { target: { value: 'Europe/Paris' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Select a valid timezone.')).toBeTruthy();
    expect(screen.queryByText('internal validation detail')).toBeNull();

    mocks.update.mockRejectedValueOnce(new OfficeApiError('currency detail', 409));
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Currency cannot be changed for this office.')).toBeTruthy();
    expect(screen.queryByText('currency detail')).toBeNull();
  });
});
