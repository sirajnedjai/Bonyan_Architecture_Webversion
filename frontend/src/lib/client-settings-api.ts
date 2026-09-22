import { clientApi, clientMutation } from '@/lib/client-api';

export type ClientSettings = {
  locale: string;
  timezone: string;
  date_format: string;
};

export type ClientSettingsResponse = { settings: ClientSettings };
export type ClientSettingsUpdateInput = Pick<ClientSettings, 'locale' | 'timezone' | 'date_format'>;

export const getClientSettings = () => clientApi<ClientSettingsResponse>('/settings');

export const updateClientSettings = (settings: ClientSettingsUpdateInput) =>
  clientMutation<ClientSettingsResponse>('/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  });
