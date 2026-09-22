import { officeApi, officeMutation } from './office-api';

export type OfficeSettings = {
  timezone: string;
  currency: string;
  currency_locked: boolean;
  currency_lock_reason?: 'financial_activity';
};

export type OfficeSettingsResponse = { settings: OfficeSettings };

export type OfficeTimezoneOption = { value: string; label: string };

export type OfficeCurrencyOption = {
  value: string;
  label: string;
  symbol: string;
};

export type OfficeSettingsOptions = {
  timezones: OfficeTimezoneOption[];
  currencies: OfficeCurrencyOption[];
};

export type OfficeSettingsUpdateInput = {
  timezone?: string;
  currency?: string;
};

export const getOfficeSettings = () =>
  officeApi<OfficeSettingsResponse>('/settings');

export const getOfficeSettingsOptions = () =>
  officeApi<OfficeSettingsOptions>('/settings/options');

export const updateOfficeSettings = (input: OfficeSettingsUpdateInput) =>
  officeMutation<OfficeSettingsResponse>('/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
