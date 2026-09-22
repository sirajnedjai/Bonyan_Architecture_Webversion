export interface OfficeSummary {
  id: string;
  name: string;
  tagline: string;
  description?: string;
  image: string;
  tags: string[];
  rating: number;
  projectsCount: number;
  engineersCount?: number;
  yearsInBusiness?: number;
  location: string;
  verified?: boolean;
  featuredBadge?: 'Top Rated' | 'New & Certified' | 'Platinum Partner';
}
