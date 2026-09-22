import type { Pagination } from './independent-projects';

export const independentDocumentCategories = [
  'blueprint',
  'technical',
  'contract',
  'financial',
  'general',
] as const;

export type IndependentDocumentCategory =
  (typeof independentDocumentCategories)[number];
export type IndependentDocumentArchiveState = 'active' | 'archived' | 'all';

export type IndependentDocumentProjectSummary = {
  id: number;
  title: string;
};

export type IndependentDocument = {
  id: number;
  name: string;
  category: IndependentDocumentCategory;
  mime_type: string;
  size: number;
  archived: boolean;
  archived_at: string | null;
  uploaded_at: string | null;
  project: IndependentDocumentProjectSummary | null;
};

export type IndependentDocumentsParams = {
  search?: string;
  category?: IndependentDocumentCategory;
  project_id?: number;
  archive_state?: IndependentDocumentArchiveState;
  page?: number;
};

export type IndependentDocumentsResponse = {
  documents: Pagination<IndependentDocument>;
};

export type IndependentDocumentDetailResponse = {
  document: IndependentDocument;
};

export type IndependentDocumentUploadInput = {
  file: File;
  category: IndependentDocumentCategory;
  project_id?: number;
};
