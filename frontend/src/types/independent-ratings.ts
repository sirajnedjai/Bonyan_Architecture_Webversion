export type IndependentRatingSummary = { average_rating: number; ratings_count: number };
export type IndependentRatingClient = { name: string } | null;
export type IndependentRatingProject = { id: number; title: string } | null;
export type IndependentRating = { id: number; score: number; comment: string | null; created_at: string | null; client: IndependentRatingClient; project: IndependentRatingProject };
export type IndependentRatingsResponse = { summary: IndependentRatingSummary; ratings: { data: IndependentRating[]; current_page: number; last_page: number; per_page: number; total: number } };
