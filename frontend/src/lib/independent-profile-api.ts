import { independentApi, independentMutation } from './independent-engineer-api';
import type { IndependentEngineerProfile, IndependentEngineerProfileOptions, IndependentEngineerProfileUpdateInput } from '@/types/independent-profile';

export const getIndependentProfile = () => independentApi<IndependentEngineerProfile>('/profile');
export const getIndependentProfileOptions = () => independentApi<IndependentEngineerProfileOptions>('/profile/options');
export const updateIndependentProfile = (input: IndependentEngineerProfileUpdateInput) => independentMutation<IndependentEngineerProfile>('/profile', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(input),
});
