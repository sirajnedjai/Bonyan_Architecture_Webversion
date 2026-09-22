import { independentApi, independentMutation } from './independent-engineer-api';
import type { IndependentSettingsOptionsResponse, IndependentSettingsResponse, IndependentSettingsUpdateInput } from '@/types/independent-settings';
export const getIndependentSettings = () => independentApi<IndependentSettingsResponse>('/settings');
export const getIndependentSettingsOptions = () => independentApi<IndependentSettingsOptionsResponse>('/settings/options');
export const updateIndependentSettings = (input: IndependentSettingsUpdateInput) => independentMutation<IndependentSettingsResponse>('/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
