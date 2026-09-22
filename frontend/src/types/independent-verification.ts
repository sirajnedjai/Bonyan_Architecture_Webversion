export type IndependentVerificationStatus =
  | 'not_submitted'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected';

/** The engineer-facing verification response. It intentionally contains no reviewer or storage metadata. */
export interface IndependentVerificationResponse {
  status: IndependentVerificationStatus;
  note: string | null;
  approved: boolean;
}

export interface IndependentVerificationSubmission {
  note: string;
}
