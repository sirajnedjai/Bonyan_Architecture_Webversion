import {
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useState,
} from 'react';
import {
  Archive,
  Download,
  File,
  FileImage,
  FileText,
  FolderOpen,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, Modal } from '@/components/ui';
import {
  documentCategoryLabels,
  documentFileType,
  formatFileSize,
} from '@/lib/document-format';
import {
  archiveIndependentDocument,
  deleteIndependentDocument,
  downloadIndependentDocument,
  getIndependentDocument,
  getIndependentDocuments,
  restoreIndependentDocument,
  uploadIndependentDocument,
} from '@/lib/independent-documents-api';
import { OfficeApiError } from '@/lib/office-api';
import { getIndependentProjects } from '@/lib/independent-projects-api';
import type { Pagination } from '@/types/independent-projects';
import type {
  IndependentDocument,
  IndependentDocumentArchiveState,
  IndependentDocumentCategory,
} from '@/types/independent-documents';
import type { IndependentProjectListItem } from '@/types/independent-projects';

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const acceptedExtensions = new Set([
  'pdf',
  'dwg',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'png',
  'jpg',
  'jpeg',
]);
type ArchiveTab = Extract<
  IndependentDocumentArchiveState,
  'active' | 'archived'
>;
type MutationAction = 'archive' | 'restore' | 'delete';
type Mutation = {
  action: MutationAction;
  document: IndependentDocument;
} | null;

const formatDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(value),
      )
    : 'Not available';

const fileIcon = (document: IndependentDocument) =>
  document.mime_type.startsWith('image/') ? (
    <FileImage aria-hidden="true" className="text-[#b4872c]" size={20} />
  ) : document.mime_type.includes('pdf') ? (
    <FileText aria-hidden="true" className="text-[#b4872c]" size={20} />
  ) : (
    <File aria-hidden="true" className="text-[#b4872c]" size={20} />
  );

export const IndependentEngineerDocumentsPage = () => {
  const [urlParams] = useSearchParams();
  const urlProject = Number(urlParams.get('project_id')) || undefined;
  const [documents, setDocuments] =
    useState<Pagination<IndependentDocument> | null>(null);
  const [projects, setProjects] = useState<IndependentProjectListItem[]>([]);
  const [projectsLoaded, setProjectsLoaded] = useState(false);
  const [projectOptionsError, setProjectOptionsError] = useState(false);
  const [archiveState, setArchiveState] = useState<ArchiveTab>('active');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<IndependentDocumentCategory | ''>(
    '',
  );
  const [projectId, setProjectId] = useState<number | undefined>(urlProject);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detail, setDetail] = useState<IndependentDocument | null>(null);
  const [detailError, setDetailError] = useState(false);
  const [mutation, setMutation] = useState<Mutation>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await getIndependentDocuments({
        archive_state: archiveState,
        search,
        category: category || undefined,
        project_id: projectId,
        page,
      });
      setDocuments(response.documents);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [archiveState, category, page, projectId, search]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    let active = true;
    const loadProjects = async () => {
      try {
        const first = await getIndependentProjects();
        const rest = await Promise.all(
          Array.from(
            { length: Math.max(0, first.projects.last_page - 1) },
            (_, index) => getIndependentProjects({ page: index + 2 }),
          ),
        );
        if (!active) return;
        setProjects([
          ...first.projects.data,
          ...rest.flatMap((response) => response.projects.data),
        ]);
        setProjectsLoaded(true);
      } catch {
        if (active) setProjectOptionsError(true);
      }
    };
    void loadProjects();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (
      projectsLoaded &&
      projectId &&
      !projects.some((project) => project.id === projectId)
    ) {
      setProjectId(undefined);
      setPage(1);
    }
  }, [projectId, projects, projectsLoaded]);

  useEffect(() => {
    const delay = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(delay);
  }, [searchInput]);

  useEffect(() => {
    if (detailId === null) return;
    let active = true;
    setDetail(null);
    setDetailError(false);
    getIndependentDocument(detailId)
      .then((response) => {
        if (active) setDetail(response.document);
      })
      .catch(async (requestError) => {
        if (!active) return;
        if (
          requestError instanceof OfficeApiError &&
          requestError.status === 404
        ) {
          setDetailId(null);
          setNotice('This document is no longer available.');
          await load();
          return;
        }
        setDetailError(true);
      });
    return () => {
      active = false;
    };
  }, [detailId, load]);

  const switchTab = (value: ArchiveTab) => {
    setArchiveState(value);
    setPage(1);
  };
  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setCategory('');
    setProjectId(undefined);
    setPage(1);
  };
  const filtered = Boolean(searchInput || category || projectId);

  const performMutation = async () => {
    if (!mutation) return;
    try {
      if (mutation.action === 'archive')
        await archiveIndependentDocument(mutation.document.id);
      if (mutation.action === 'restore')
        await restoreIndependentDocument(mutation.document.id);
      if (mutation.action === 'delete')
        await deleteIndependentDocument(mutation.document.id);
      setNotice(
        mutation.action === 'archive'
          ? 'Document archived.'
          : mutation.action === 'restore'
            ? 'Document restored.'
            : 'Document deleted.',
      );
      setDetailId(null);
      setMutation(null);
      await load();
    } catch (requestError) {
      if (
        requestError instanceof OfficeApiError &&
        requestError.status === 404
      ) {
        setDetailId(null);
        setNotice('This document is no longer available.');
        setMutation(null);
        await load();
        return;
      }
      const missingFile =
        mutation.action === 'restore' &&
        requestError instanceof OfficeApiError &&
        requestError.status === 409;
      setNotice(
        missingFile
          ? 'This document cannot be restored because the stored file is missing.'
          : mutation.action === 'delete'
            ? 'The document could not be deleted from storage. Please try again.'
            : 'Unable to update document.',
      );
      setMutation(null);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
            Engineer Workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">
            Documents
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Manage private files for your professional work and projects.
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Documents in this workspace are private unless BONYAN explicitly
            provides a sharing workflow.
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)}>
          <Upload size={17} />
          Upload Document
        </Button>
      </header>

      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100"
        >
          {notice}
        </p>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div
          role="tablist"
          aria-label="Document archive state"
          className="flex gap-2 border-b border-slate-200 dark:border-slate-700"
        >
          <Tab
            active={archiveState === 'active'}
            onClick={() => switchTab('active')}
          >
            Active
          </Tab>
          <Tab
            active={archiveState === 'archived'}
            onClick={() => switchTab('archived')}
          >
            Archived
          </Tab>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          <label className="relative">
            <span className="sr-only">Search documents or projects</span>
            <Search
              aria-hidden="true"
              size={16}
              className="pointer-events-none absolute left-3 top-3 text-slate-400"
            />
            <input
              aria-label="Search documents or projects"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search documents or projects"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label>
            <span className="sr-only">Category filter</span>
            <select
              aria-label="Category filter"
              value={category}
              onChange={(event) => {
                setCategory(
                  event.target.value as IndependentDocumentCategory | '',
                );
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Categories</option>
              {Object.entries(documentCategoryLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Project filter</span>
            <select
              aria-label="Project filter"
              disabled={projectOptionsError}
              value={projectId ?? ''}
              onChange={(event) => {
                setProjectId(
                  event.target.value ? Number(event.target.value) : undefined,
                );
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
            {projectOptionsError ? (
              <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                Project options are currently unavailable.
              </span>
            ) : null}
          </label>
        </div>
      </section>

      {error ? (
        <ErrorState retry={() => void load()} />
      ) : loading && !documents ? (
        <DocumentsSkeleton />
      ) : documents ? (
        <>
          <DocumentList documents={documents.data} onDetails={setDetailId} />
          {documents.data.length === 0 ? (
            <EmptyState
              archived={archiveState === 'archived'}
              filtered={filtered}
              onClear={clearFilters}
              onUpload={() => setUploadOpen(true)}
            />
          ) : null}
          <Pager data={documents} page={page} onPage={setPage} />
        </>
      ) : null}

      <UploadModal
        open={uploadOpen}
        projects={projects}
        projectOptionsDisabled={projectOptionsError}
        onClose={() => setUploadOpen(false)}
        onUploaded={async () => {
          setUploadOpen(false);
          setArchiveState('active');
          setPage(1);
          setNotice('Document uploaded successfully.');
          await load();
        }}
      />
      <DocumentDetail
        id={detailId}
        document={detail}
        failed={detailError}
        onClose={() => setDetailId(null)}
        onMutate={(action, document) => setMutation({ action, document })}
        onNotice={setNotice}
      />
      <ConfirmMutation
        mutation={mutation}
        onClose={() => setMutation(null)}
        onConfirm={() => void performMutation()}
      />
    </div>
  );
};

const Tab = ({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: string;
  onClick: () => void;
}) => (
  <button
    role="tab"
    aria-selected={active}
    onClick={onClick}
    className={`border-b-2 px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b4872c] ${active ? 'border-[#b4872c] text-[#8d681e]' : 'border-transparent text-slate-500 dark:text-slate-400'}`}
  >
    {children}
  </button>
);

const DocumentList = ({
  documents,
  onDetails,
}: {
  documents: IndependentDocument[];
  onDetails: (id: number) => void;
}) => (
  <>
    <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 md:block">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
          <tr>
            <th scope="col" className="px-5 py-3">
              Document
            </th>
            <th scope="col" className="px-5 py-3">
              Category
            </th>
            <th scope="col" className="px-5 py-3">
              Project
            </th>
            <th scope="col" className="px-5 py-3">
              Type
            </th>
            <th scope="col" className="px-5 py-3">
              Size
            </th>
            <th scope="col" className="px-5 py-3">
              Uploaded
            </th>
            <th scope="col" className="px-5 py-3">
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => (
            <tr
              key={document.id}
              className="border-t border-slate-100 dark:border-slate-800"
            >
              <td className="px-5 py-4">
                <div className="flex items-center gap-2">
                  {fileIcon(document)}
                  <span className="max-w-44 truncate font-semibold text-[#14213d] dark:text-white">
                    {document.name}
                  </span>
                </div>
              </td>
              <td className="px-5 py-4">
                <CategoryBadge category={document.category} />
              </td>
              <td className="max-w-48 truncate px-5 py-4 text-slate-600 dark:text-slate-300">
                {document.project?.title ?? 'General document'}
              </td>
              <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                {documentFileType(document)}
              </td>
              <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                {formatFileSize(document.size)}
              </td>
              <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                {formatDate(document.uploaded_at)}
              </td>
              <td className="px-5 py-4">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onDetails(document.id)}
                >
                  View Details
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <div className="space-y-3 md:hidden">
      {documents.map((document) => (
        <article
          key={document.id}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex gap-3">
            {fileIcon(document)}
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold text-[#14213d] dark:text-white">
                {document.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {document.project?.title ?? 'General document'}
              </p>
              <div className="mt-2">
                <CategoryBadge category={document.category} />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {documentFileType(document)} · {formatFileSize(document.size)} ·{' '}
                {formatDate(document.uploaded_at)}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="mt-4 w-full"
            onClick={() => onDetails(document.id)}
          >
            View Details
          </Button>
        </article>
      ))}
    </div>
  </>
);

const CategoryBadge = ({
  category,
}: {
  category: IndependentDocumentCategory;
}) => (
  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
    {documentCategoryLabels[category]}
  </span>
);

const Pager = ({
  data,
  page,
  onPage,
}: {
  data: Pagination<IndependentDocument>;
  page: number;
  onPage: (page: number) => void;
}) =>
  data.last_page > 1 ? (
    <nav
      aria-label="Document pages"
      className="flex items-center justify-center gap-3"
    >
      <Button
        size="sm"
        variant="outline"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Previous
      </Button>
      <span className="text-sm text-slate-600 dark:text-slate-300">
        Page {data.current_page} of {data.last_page} · {data.total} documents
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={page >= data.last_page}
        onClick={() => onPage(page + 1)}
      >
        Next
      </Button>
    </nav>
  ) : null;

const EmptyState = ({
  archived,
  filtered,
  onClear,
  onUpload,
}: {
  archived: boolean;
  filtered: boolean;
  onClear: () => void;
  onUpload: () => void;
}) => (
  <section className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
    {filtered ? (
      <>
        <h2 className="font-bold text-[#14213d] dark:text-white">
          No documents match your filters.
        </h2>
        <Button variant="outline" className="mt-4" onClick={onClear}>
          Clear Filters
        </Button>
      </>
    ) : archived ? (
      <h2 className="font-bold text-[#14213d] dark:text-white">
        No archived documents.
      </h2>
    ) : (
      <>
        <h2 className="font-bold text-[#14213d] dark:text-white">
          No documents uploaded yet.
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Upload a document to keep your project and professional files
          organized.
        </p>
        <Button className="mt-4" onClick={onUpload}>
          Upload Document
        </Button>
      </>
    )}
  </section>
);

const DocumentsSkeleton = () => (
  <div aria-busy="true" aria-label="Loading documents" className="space-y-3">
    <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
  </div>
);

const ErrorState = ({ retry }: { retry: () => void }) => (
  <section
    role="alert"
    className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100"
  >
    <p className="font-semibold">Unable to load documents.</p>
    <Button size="sm" variant="outline" className="mt-3" onClick={retry}>
      Retry
    </Button>
  </section>
);

const UploadModal = ({
  open,
  projects,
  projectOptionsDisabled,
  onClose,
  onUploaded,
}: {
  open: boolean;
  projects: IndependentProjectListItem[];
  projectOptionsDisabled: boolean;
  onClose: () => void;
  onUploaded: () => Promise<void>;
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] =
    useState<IndependentDocumentCategory>('technical');
  const [projectId, setProjectId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const selectFile = (event: ChangeEvent<HTMLInputElement>) =>
    setFile(event.target.files?.[0] ?? null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const extension = file?.name.split('.').pop()?.toLowerCase();
    if (!file) nextErrors.file = 'Choose a document to upload.';
    else if (file.size > MAX_FILE_SIZE)
      nextErrors.file = 'File must be 20 MB or smaller.';
    else if (!extension || !acceptedExtensions.has(extension))
      nextErrors.file = 'Choose a supported document type.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      await uploadIndependentDocument({
        file: file!,
        category,
        project_id: projectId ? Number(projectId) : undefined,
      });
      setFile(null);
      setProjectId('');
      await onUploaded();
    } catch (requestError) {
      if (requestError instanceof OfficeApiError && requestError.status === 422)
        setErrors(
          Object.fromEntries(
            Object.entries(requestError.errors ?? {}).map(([key, values]) => [
              key,
              values[0] ?? 'Please review this field.',
            ]),
          ),
        );
      else
        setErrors({
          form: 'Unable to upload document.',
        });
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      isOpen={open}
      onClose={() => !saving && onClose()}
      title="Upload Document"
      description="PDF, DWG, DOC/DOCX, XLS/XLSX, PNG, JPG/JPEG. Maximum 20 MB."
    >
      <form noValidate onSubmit={submit} className="space-y-4">
        <Field label="File" error={errors.file}>
          <input
            aria-label="File"
            type="file"
            accept=".pdf,.dwg,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
            onChange={selectFile}
            className="input"
          />
          {file ? (
            <p className="text-xs text-slate-500">Selected: {file.name}</p>
          ) : null}
        </Field>
        <Field label="Category" error={errors.category}>
          <select
            aria-label="Category"
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as IndependentDocumentCategory)
            }
            className="input"
          >
            {Object.entries(documentCategoryLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Project (optional)" error={errors.project_id}>
          <select
            aria-label="Project"
            disabled={projectOptionsDisabled}
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            className="input disabled:cursor-not-allowed disabled:opacity-60"
          >
            <option value="">No Project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
          {projectOptionsDisabled ? (
            <p className="text-xs text-slate-500">
              Project options are currently unavailable.
            </p>
          ) : null}
        </Field>
        {errors.form ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {errors.form}
          </p>
        ) : null}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Uploading…' : 'Upload Document'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const DocumentDetail = ({
  id,
  document,
  failed,
  onClose,
  onMutate,
  onNotice,
}: {
  id: number | null;
  document: IndependentDocument | null;
  failed: boolean;
  onClose: () => void;
  onMutate: (action: MutationAction, document: IndependentDocument) => void;
  onNotice: (notice: string) => void;
}) => {
  const [downloading, setDownloading] = useState(false);
  const download = async () => {
    if (!document) return;
    setDownloading(true);
    try {
      const { blob, filename } = await downloadIndependentDocument(document.id);
      const url = URL.createObjectURL(blob);
      const link = window.document.createElement('a');
      link.href = url;
      link.download = filename ?? document.name;
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      onNotice(
        requestError instanceof OfficeApiError && requestError.status === 404
          ? 'This file is no longer available.'
          : 'Unable to download document.',
      );
    } finally {
      setDownloading(false);
    }
  };
  return (
    <Modal isOpen={id !== null} onClose={onClose} title="Document Details">
      {failed ? (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">
          Unable to load document details.
        </p>
      ) : !document ? (
        <div
          aria-busy="true"
          className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {fileIcon(document)}
            <div>
              <h4 className="font-bold text-[#14213d] dark:text-white">
                {document.name}
              </h4>
              <p className="text-sm text-slate-500">
                {document.archived ? 'Archived document' : 'Active document'}
              </p>
            </div>
          </div>
          <dl className="grid gap-3 text-sm">
            <Data
              label="Category"
              value={documentCategoryLabels[document.category]}
            />
            <Data label="File Type" value={documentFileType(document)} />
            <Data label="Size" value={formatFileSize(document.size)} />
            <Data
              label="Uploaded Date"
              value={formatDate(document.uploaded_at)}
            />
            <Data
              label="Project"
              value={document.project?.title ?? 'General document'}
            />
            <Data
              label="Archive status"
              value={document.archived ? 'Archived' : 'Active'}
            />
          </dl>
          {document.project ? (
            <Link
              to={`/engineer/independent/projects/${document.project.id}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#8d681e]"
            >
              <FolderOpen size={15} />
              Open Project
            </Link>
          ) : null}
          <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-700 sm:flex-row sm:flex-wrap sm:justify-end">
            <Button
              variant="outline"
              disabled={downloading}
              onClick={() => void download()}
            >
              <Download size={15} />
              {downloading ? 'Downloading…' : 'Download'}
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                onMutate(document.archived ? 'restore' : 'archive', document)
              }
            >
              {document.archived ? (
                <RotateCcw size={15} />
              ) : (
                <Archive size={15} />
              )}
              {document.archived ? 'Restore' : 'Archive'}
            </Button>
            <Button
              variant="danger"
              onClick={() => onMutate('delete', document)}
            >
              <Trash2 size={15} />
              Delete Document
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

const Field = ({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) => (
  <label className="grid gap-1 text-sm font-medium text-slate-700 dark:text-slate-200">
    <span>{label}</span>
    {children}
    {error ? (
      <span role="alert" className="text-xs text-red-700 dark:text-red-300">
        {error}
      </span>
    ) : null}
  </label>
);
const Data = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
      {label}
    </dt>
    <dd className="mt-1 text-slate-700 dark:text-slate-200">{value}</dd>
  </div>
);

const ConfirmMutation = ({
  mutation,
  onClose,
  onConfirm,
}: {
  mutation: Mutation;
  onClose: () => void;
  onConfirm: () => void;
}) => {
  const action = mutation?.action;
  const title =
    action === 'archive'
      ? 'Archive document?'
      : action === 'restore'
        ? 'Restore document?'
        : 'Delete document permanently?';
  const description = !mutation
    ? undefined
    : action === 'archive'
      ? 'It will move to Archived Documents and remain available for download.'
      : action === 'restore'
        ? 'This document will return to Active Documents.'
        : 'This action cannot be undone.';
  return (
    <Modal
      isOpen={Boolean(mutation)}
      onClose={onClose}
      title={title}
      description={description}
    >
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={action === 'delete' ? 'danger' : 'primary'}
          onClick={onConfirm}
        >
          {action === 'archive'
            ? 'Archive'
            : action === 'restore'
              ? 'Restore'
              : 'Delete Document'}
        </Button>
      </div>
    </Modal>
  );
};
