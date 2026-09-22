import { independentApi } from './independent-engineer-api';
import type { IndependentAnalyticsResponse } from '@/types/independent-analytics';

export const getIndependentAnalytics = () => independentApi<IndependentAnalyticsResponse>('/analytics');
