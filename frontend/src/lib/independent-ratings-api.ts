import { independentApi } from './independent-engineer-api';
import type { IndependentRatingsResponse } from '@/types/independent-ratings';
export const getIndependentRatings = (page = 1) => independentApi<IndependentRatingsResponse>(`/ratings?page=${page}`);
