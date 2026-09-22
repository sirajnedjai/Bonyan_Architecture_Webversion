import { FEATURED_OFFICES } from '@/features/landing/data/featuredOffices';
import type { OfficeSummary } from '@/types/office';

export function useFeaturedOffices(): { offices: OfficeSummary[]; isLoading: boolean } {
  return { offices: FEATURED_OFFICES, isLoading: false };
}
