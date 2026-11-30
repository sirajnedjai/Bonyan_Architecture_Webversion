export type IndependentEngineerAvailability = 'available' | 'limited' | 'busy' | 'unavailable';

export interface IndependentEngineerCategoryOption {
  id: number;
  name: string;
}

export interface IndependentEngineerProfileAccount {
  name: string;
}

export interface IndependentEngineerProfessionalProfile {
  headline: string | null;
  bio: string | null;
  specialization: IndependentEngineerCategoryOption | null;
  location: string | null;
  availability: IndependentEngineerAvailability;
  years_of_experience: number | null;
}

export interface IndependentEngineerVerificationSummary {
  status: string;
  verified: boolean;
  can_submit_proposals: boolean;
}

export interface IndependentEngineerRatingSummary {
  average: number;
  count: number;
}

export interface IndependentEngineerProfile {
  media?: { photo: string | null; cover: string | null };
  public_profile_url?: string | null;
  completeness?: { percentage: number; missing: string[] };
  account: IndependentEngineerProfileAccount;
  professional: IndependentEngineerProfessionalProfile;
  verification: IndependentEngineerVerificationSummary;
  rating: IndependentEngineerRatingSummary;
}

export interface IndependentEngineerProfileOptions {
  categories: IndependentEngineerCategoryOption[];
  availability: IndependentEngineerAvailability[];
}

export interface IndependentEngineerProfileUpdateInput {
  name?: string;
  headline?: string | null;
  bio?: string | null;
  category_id?: number | null;
  location?: string | null;
  years_of_experience?: number | null;
  availability?: IndependentEngineerAvailability;
}
