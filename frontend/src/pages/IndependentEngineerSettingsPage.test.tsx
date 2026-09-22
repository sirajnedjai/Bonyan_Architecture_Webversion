import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ get: vi.fn(), options: vi.fn(), update: vi.fn() }));
vi.mock('@/lib/independent-settings-api', () => ({ getIndependentSettings: api.get, getIndependentSettingsOptions: api.options, updateIndependentSettings: api.update }));
import { IndependentEngineerSettingsPage } from './IndependentEngineerSettingsPage';

const settings = { settings: { timezone: 'Africa/Algiers' } };
const options = { timezones: [{ value: 'Africa/Algiers', label: 'Algiers' }, { value: 'UTC', label: 'UTC' }], currency: { value: 'DZD', label: 'Algerian Dinar' } };

describe('IndependentEngineerSettingsPage', () => {
  beforeEach(() => { api.get.mockReset().mockResolvedValue(settings); api.options.mockReset().mockResolvedValue(options); api.update.mockReset().mockResolvedValue(settings); });

  it('shows loading before rendering persisted settings and fixed DZD', async () => {
    let resolve!: (value: typeof settings) => void;
    api.get.mockReturnValueOnce(new Promise((done) => { resolve = done; }));
    render(<IndependentEngineerSettingsPage />);
    expect(screen.getByRole('status', { name: 'Loading settings' })).not.toBeNull();
    expect(screen.queryByText('Unable to load settings.')).toBeNull();
    resolve(settings);
    expect(await screen.findByLabelText('Timezone')).not.toBeNull();
    expect(screen.getByText('Algerian Dinar (DZD)')).not.toBeNull();
  });

  it('shows a safe load failure and retries', async () => {
    api.get.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(settings);
    render(<IndependentEngineerSettingsPage />);
    expect(await screen.findByText('Unable to load settings.')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByLabelText('Timezone')).not.toBeNull();
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it('saves the supported timezone preference', async () => {
    render(<IndependentEngineerSettingsPage />);
    const timezone = await screen.findByLabelText('Timezone');
    fireEvent.change(timezone, { target: { value: 'UTC' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(api.update).toHaveBeenCalledWith({ timezone: 'UTC' }));
    expect(await screen.findByText('Settings saved.')).not.toBeNull();
  });
});
