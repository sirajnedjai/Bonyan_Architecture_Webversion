import { independentApi, independentMutation } from './independent-engineer-api';
import type {
  IndependentVerificationResponse,
  IndependentVerificationSubmission,
} from '@/types/independent-verification';

export const getIndependentVerification = () =>
  independentApi<IndependentVerificationResponse>('/verification');

export const submitIndependentVerification = (
  input: IndependentVerificationSubmission,
) =>
  independentMutation<IndependentVerificationResponse>('/verification', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
