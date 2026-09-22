import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OfficeApiError } from '@/lib/office-api';
import type { IndependentDocument } from '@/types/independent-documents';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  detail: vi.fn(),
  upload: vi.fn(),
  download: vi.fn(),
  archive: vi.fn(),
  restore: vi.fn(),
  remove: vi.fn(),
  projects: vi.fn(),
}));

vi.mock('@/lib/independent-documents-api', () => ({
  getIndependentDocuments: mocks.list,
  getIndependentDocument: mocks.detail,
  uploadIndependentDocument: mocks.upload,
  downloadIndependentDocument: mocks.download,
  archiveIndependentDocument: mocks.archive,
  restoreIndependentDocument: mocks.restore,
  deleteIndependentDocument: mocks.remove,
}));
vi.mock('@/lib/independent-projects-api', () => ({
  getIndependentProjects: mocks.projects,
}));

import { IndependentEngineerDocumentsPage } from './IndependentEngineerDocumentsPage';

const document: IndependentDocument = {
  id: 1,
  name: 'structural-plan.pdf',
  category: 'technical',
  mime_type: 'application/pdf',
  size: 1_048_576,
  archived: false,
  archived_at: null,
  uploaded_at: '2026-09-11T10:00:00+00:00',
  project: { id: 5, title: 'Villa Structural Design' },
};
const archivedDocument: IndependentDocument = {
  ...document,
  id: 2,
  name: 'closeout.pdf',
  archived: true,
  archived_at: '2026-09-10T10:00:00+00:00',
  project: null,
};
const listResponse = (data = [document]) => ({
  documents: { data, current_page: 1, last_page: 2, per_page: 20, total: 21 },
});
const projectsResponse = {
  currency: 'DZD',
  projects: {
    data: [
      {
        id: 5,
        title: 'Villa Structural Design',
        status: 'completed' as const,
        progress: 100,
        starts_at: null,
        ends_at: null,
        updated_at: null,
        client: null,
        category: null,
      },
    ],
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 1,
  },
};
const renderPage = (entry = '/engineer/independent/documents') =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <IndependentEngineerDocumentsPage />
    </MemoryRouter>,
  );

describe('IndependentEngineerDocumentsPage', () => {
  beforeEach(() => {
    mocks.list.mockReset().mockResolvedValue(listResponse());
    mocks.detail.mockReset().mockResolvedValue({ document });
    mocks.upload.mockReset().mockResolvedValue({ document });
    mocks.download.mockReset().mockResolvedValue({
      blob: new Blob(['document']),
      filename: 'structural-plan.pdf',
    });
    mocks.archive.mockReset().mockResolvedValue({
      document: { ...document, archived: true },
    });
    mocks.restore.mockReset().mockResolvedValue({ document });
    mocks.remove
      .mockReset()
      .mockResolvedValue({ message: 'Document deleted.' });
    mocks.projects.mockReset().mockResolvedValue(projectsResponse);
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:document'),
      revokeObjectURL: vi.fn(),
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
      () => undefined,
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders active private documents and composes backend filters, pagination, and URL project state', async () => {
    renderPage('/engineer/independent/documents?project_id=5');
    expect(await screen.findAllByText('structural-plan.pdf')).toHaveLength(2);
    expect(
      screen.getByRole('tab', { name: 'Active' }).getAttribute('aria-selected'),
    ).toBe('true');
    expect(screen.getAllByText('Technical').length).toBeGreaterThan(1);
    expect(
      screen.getAllByText('Villa Structural Design').length,
    ).toBeGreaterThan(1);
    expect(screen.getByText('PDF')).toBeTruthy();
    expect(screen.getByText('1 MB')).toBeTruthy();
    expect(screen.queryByText(/attachments\//)).toBeNull();
    await waitFor(() =>
      expect(mocks.list).toHaveBeenCalledWith(
        expect.objectContaining({ archive_state: 'active', project_id: 5 }),
      ),
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Archived' }));
    fireEvent.change(screen.getByLabelText('Category filter'), {
      target: { value: 'technical' },
    });
    fireEvent.change(screen.getByLabelText('Search documents or projects'), {
      target: { value: 'villa' },
    });
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          archive_state: 'archived',
          category: 'technical',
          project_id: 5,
          search: 'villa',
          page: 1,
        }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      ),
    );
  });

  it('handles empty, safe list-error, and disabled project-options states', async () => {
    mocks.list.mockResolvedValue(listResponse([]));
    mocks.projects.mockRejectedValueOnce(new Error('project failure'));
    renderPage();
    expect(await screen.findByText('No documents uploaded yet.')).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByLabelText('Project filter').hasAttribute('disabled'),
      ).toBe(true),
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Archived' }));
    expect(await screen.findByText('No archived documents.')).toBeTruthy();

    mocks.list.mockRejectedValueOnce(
      new OfficeApiError('SQL storage path', 500),
    );
    fireEvent.click(screen.getByRole('tab', { name: 'Active' }));
    expect(await screen.findByText('Unable to load documents.')).toBeTruthy();
    expect(screen.queryByText('SQL storage path')).toBeNull();
  });

  it('validates and uploads only file, category, and optional project fields', async () => {
    renderPage();
    await screen.findAllByText('structural-plan.pdf');
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Upload Document' })[0],
    );
    expect(screen.getByText(/PDF, DWG, DOC\/DOCX/)).toBeTruthy();
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Upload Document' }).at(-1)!,
    );
    expect(screen.getByText('Choose a document to upload.')).toBeTruthy();

    const tooLarge = new File(['x'], 'large.pdf', { type: 'application/pdf' });
    Object.defineProperty(tooLarge, 'size', { value: 20 * 1024 * 1024 + 1 });
    fireEvent.change(screen.getByLabelText('File'), {
      target: { files: [tooLarge] },
    });
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Upload Document' }).at(-1)!,
    );
    expect(screen.getByText('File must be 20 MB or smaller.')).toBeTruthy();

    const file = new File(['plan'], 'plan.pdf', { type: 'application/pdf' });
    fireEvent.change(screen.getByLabelText('File'), {
      target: { files: [file] },
    });
    fireEvent.change(screen.getByLabelText('Category'), {
      target: { value: 'blueprint' },
    });
    fireEvent.change(screen.getByLabelText('Project'), {
      target: { value: '5' },
    });
    mocks.upload.mockRejectedValueOnce(
      new OfficeApiError('invalid category', 422, {
        category: ['Choose a valid category.'],
      }),
    );
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Upload Document' }).at(-1)!,
    );
    expect(await screen.findByText('Choose a valid category.')).toBeTruthy();
    mocks.upload.mockResolvedValueOnce({ document });
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Upload Document' }).at(-1)!,
    );
    await waitFor(() =>
      expect(mocks.upload).toHaveBeenCalledWith({
        file,
        category: 'blueprint',
        project_id: 5,
      }),
    );
    expect(
      await screen.findByText('Document uploaded successfully.'),
    ).toBeTruthy();
  });

  it('uses safe metadata, authorized download, project navigation, and archive confirmation', async () => {
    renderPage();
    await screen.findAllByText('structural-plan.pdf');
    fireEvent.click(screen.getAllByRole('button', { name: 'View Details' })[0]);
    expect(await screen.findByText('Document Details')).toBeTruthy();
    expect(screen.getByText('Archive status')).toBeTruthy();
    expect(screen.queryByText('disk')).toBeNull();
    expect(
      screen.getByRole('link', { name: 'Open Project' }).getAttribute('href'),
    ).toBe('/engineer/independent/projects/5');
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    await waitFor(() => expect(mocks.download).toHaveBeenCalledWith(1));
    mocks.download.mockRejectedValueOnce(new OfficeApiError('missing', 404));
    fireEvent.click(screen.getByRole('button', { name: 'Download' }));
    expect(
      await screen.findByText('This file is no longer available.'),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(screen.getByText('Archive document?')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Archive' }).at(-1)!);
    await waitFor(() => expect(mocks.archive).toHaveBeenCalledWith(1));
    expect(await screen.findByText('Document archived.')).toBeTruthy();
  });

  it('keeps an archived document when restore fails and handles stale/delete failures safely', async () => {
    mocks.list.mockResolvedValue(listResponse([archivedDocument]));
    mocks.detail.mockResolvedValue({ document: archivedDocument });
    mocks.restore.mockRejectedValue(
      new OfficeApiError('missing private path', 409),
    );
    renderPage();
    await screen.findAllByText('closeout.pdf');
    fireEvent.click(screen.getAllByRole('button', { name: 'View Details' })[0]);
    await screen.findByText('Document Details');
    fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Restore' }).at(-1)!);
    expect(
      await screen.findByText(
        'This document cannot be restored because the stored file is missing.',
      ),
    ).toBeTruthy();

    mocks.remove.mockRejectedValueOnce(
      new OfficeApiError('storage failed', 409),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete Document' }));
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Delete Document' }).at(-1)!,
    );
    expect(
      await screen.findByText(
        'The document could not be deleted from storage. Please try again.',
      ),
    ).toBeTruthy();

    mocks.remove.mockRejectedValueOnce(new OfficeApiError('gone', 404));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Document' }));
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Delete Document' }).at(-1)!,
    );
    expect(
      await screen.findByText('This document is no longer available.'),
    ).toBeTruthy();
  });
});
