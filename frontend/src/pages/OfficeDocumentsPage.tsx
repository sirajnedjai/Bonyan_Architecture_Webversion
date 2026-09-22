import {
  type ChangeEvent,
  type FormEvent,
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
import { OfficeApiError } from '@/lib/office-api';
import {
  documentCategoryLabels as categoryLabels,
  documentFileType,
  formatFileSize,
} from '@/lib/document-format';
import {
  listOfficeProjects,
  type OfficeProjectListItem,
  type Pagination,
} from '@/lib/office-projects-api';
import {
  archiveOfficeDocument,
  deleteOfficeDocument,
  downloadOfficeDocument,
  getOfficeDocument,
  listOfficeDocuments,
  officeDocumentCategories,
  type OfficeDocument,
  type OfficeDocumentArchiveState,
  type OfficeDocumentCategory,
  unarchiveOfficeDocument,
  uploadOfficeDocument,
} from '@/lib/office-documents-api';

const formatDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(value),
      )
    : 'Not set';
const FileIcon = ({ document }: { document: OfficeDocument }) =>
  document.mime_type.startsWith('image/') ? (
    <FileImage aria-hidden="true" className="text-[#b4872c]" size={20} />
  ) : document.mime_type.includes('pdf') ? (
    <FileText aria-hidden="true" className="text-[#b4872c]" size={20} />
  ) : (
    <File aria-hidden="true" className="text-[#b4872c]" size={20} />
  );
type Mutation = {
  action: 'archive' | 'restore' | 'delete';
  document: OfficeDocument;
} | null;

export const OfficeDocumentsPage = () => {
  const [urlParams] = useSearchParams();
  const initialProject = Number(urlParams.get('project_id')) || undefined;
  const [documents, setDocuments] = useState<Pagination<OfficeDocument> | null>(
    null,
  );
  const [projects, setProjects] = useState<OfficeProjectListItem[]>([]);
  const [archiveState, setArchiveState] =
    useState<Extract<OfficeDocumentArchiveState, 'active' | 'archived'>>(
      'active',
    );
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<OfficeDocumentCategory | ''>('');
  const [projectId, setProjectId] = useState<number | undefined>(
    initialProject,
  );
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [detail, setDetail] = useState<OfficeDocument | null>(null);
  const [detailError, setDetailError] = useState(false);
  const [mutation, setMutation] = useState<Mutation>(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setDocuments(
        (
          await listOfficeDocuments({
            archive_state: archiveState,
            search,
            category: category || undefined,
            project_id: projectId,
            page,
          })
        ).documents,
      );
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
    listOfficeProjects()
      .then(async (first) => {
        const remaining = await Promise.all(
          Array.from(
            { length: Math.max(0, first.projects.last_page - 1) },
            (_, index) => listOfficeProjects({ page: index + 2 }),
          ),
        );
        if (active)
          setProjects([
            ...first.projects.data,
            ...remaining.flatMap((item) => item.projects.data),
          ]);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const delay = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(delay);
  }, [searchInput]);
  useEffect(() => {
    if (
      projectId &&
      projects.length &&
      !projects.some((project) => project.id === projectId)
    )
      setProjectId(undefined);
  }, [projectId, projects]);
  useEffect(() => {
    if (detailId === null) return;
    setDetail(null);
    setDetailError(false);
    getOfficeDocument(detailId)
      .then((data) => setDetail(data.document))
      .catch(() => setDetailError(true));
  }, [detailId]);

  const switchArchiveState = (
    value: Extract<OfficeDocumentArchiveState, 'active' | 'archived'>,
  ) => {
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
  const performMutation = async () => {
    if (!mutation) return;
    try {
      if (mutation.action === 'archive')
        await archiveOfficeDocument(mutation.document.id);
      if (mutation.action === 'restore')
        await unarchiveOfficeDocument(mutation.document.id);
      if (mutation.action === 'delete')
        await deleteOfficeDocument(mutation.document.id);
      setNotice(
        mutation.action === 'archive'
          ? 'Document archived.'
          : mutation.action === 'restore'
            ? 'Document restored.'
            : 'Document deleted permanently.',
      );
      if (detailId === mutation.document.id) setDetailId(null);
      setMutation(null);
      await load();
    } catch (requestError) {
      const missingFile =
        mutation.action === 'restore' &&
        requestError instanceof OfficeApiError &&
        requestError.status === 409;
      setNotice(
        missingFile
          ? 'This document cannot be restored because its stored file is missing.'
          : mutation.action === 'delete'
            ? 'The document could not be deleted. Please try again.'
            : 'Unable to update document.',
      );
      setMutation(null);
    }
  };
  const filtered = Boolean(searchInput || category || projectId);
  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
            Office workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">
            Documents
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Manage Office and project documents securely in one place.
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
            onClick={() => switchArchiveState('active')}
          >
            Active
          </Tab>
          <Tab
            active={archiveState === 'archived'}
            onClick={() => switchArchiveState('archived')}
          >
            Archived
          </Tab>
        </div>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          <label className="relative">
            <span className="sr-only">Search documents</span>
            <Search
              aria-hidden="true"
              size={16}
              className="pointer-events-none absolute left-3 top-3 text-slate-400"
            />
            <input
              aria-label="Search documents"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search documents"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>
          <label>
            <span className="sr-only">Project filter</span>
            <select
              aria-label="Project filter"
              value={projectId ?? ''}
              onChange={(event) => {
                setProjectId(
                  event.target.value ? Number(event.target.value) : undefined,
                );
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Category filter</span>
            <select
              aria-label="Category filter"
              value={category}
              onChange={(event) => {
                setCategory(event.target.value as OfficeDocumentCategory | '');
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Categories</option>
              {officeDocumentCategories.map((item) => (
                <option key={item} value={item}>
                  {categoryLabels[item]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      {error ? (
        <ErrorState retry={() => void load()} />
      ) : loading && !documents ? (
        <DocumentsSkeleton />
      ) : documents ? (
        <>
          <DocumentList
            documents={documents.data}
            archived={archiveState === 'archived'}
            onDetails={setDetailId}
            onMutate={(action, document) => setMutation({ action, document })}
          />
          {documents.data.length === 0 ? (
            <EmptyState
              archived={archiveState === 'archived'}
              filtered={filtered}
              clear={clearFilters}
              upload={() => setUploadOpen(true)}
            />
          ) : null}
          <Pager data={documents} page={page} setPage={setPage} />
        </>
      ) : null}
      <UploadModal
        open={uploadOpen}
        projects={projects}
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
    className={`border-b-2 px-4 py-2 text-sm font-semibold ${active ? 'border-[#b4872c] text-[#8d681e]' : 'border-transparent text-slate-500 dark:text-slate-400'}`}
  >
    {children}
  </button>
);
const DocumentList = ({
  documents,
  archived,
  onDetails,
  onMutate,
}: {
  documents: OfficeDocument[];
  archived: boolean;
  onDetails: (id: number) => void;
  onMutate: (
    action: Mutation extends infer T
      ? T extends { action: infer A }
        ? A
        : never
      : never,
    document: OfficeDocument,
  ) => void;
}) => (
  <>
    <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 md:block">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
          <tr>
            <th className="px-5 py-3">Document</th>
            <th className="px-5 py-3">Project</th>
            <th className="px-5 py-3">Category</th>
            <th className="px-5 py-3">Type / Size</th>
            <th className="px-5 py-3">Uploaded By</th>
            <th className="px-5 py-3">Uploaded At</th>
            <th className="px-5 py-3">Actions</th>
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
                  <FileIcon document={document} />
                  <span className="max-w-44 truncate font-semibold text-[#14213d] dark:text-white">
                    {document.name}
                  </span>
                </div>
              </td>
              <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                {document.project?.title ?? 'Office Document'}
              </td>
              <td className="px-5 py-4">
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {categoryLabels[document.category]}
                </span>
              </td>
              <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                {documentFileType(document)} · {formatFileSize(document.size)}
              </td>
              <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                {document.uploader?.name ?? 'Unknown uploader'}
              </td>
              <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                {formatDate(document.uploaded_at)}
              </td>
              <td className="px-5 py-4">
                <Actions
                  document={document}
                  archived={archived}
                  onDetails={onDetails}
                  onMutate={onMutate}
                />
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
            <FileIcon document={document} />
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-semibold text-[#14213d] dark:text-white">
                {document.name}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {document.project?.title ?? 'Office Document'}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {categoryLabels[document.category]} ·{' '}
                {documentFileType(document)} · {formatFileSize(document.size)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {document.uploader?.name ?? 'Unknown uploader'} ·{' '}
                {formatDate(document.uploaded_at)}
              </p>
            </div>
          </div>
          <div className="mt-4">
            <Actions
              document={document}
              archived={archived}
              onDetails={onDetails}
              onMutate={onMutate}
            />
          </div>
        </article>
      ))}
    </div>
  </>
);
const Actions = ({
  document,
  archived,
  onDetails,
  onMutate,
}: {
  document: OfficeDocument;
  archived: boolean;
  onDetails: (id: number) => void;
  onMutate: (
    action: 'archive' | 'restore' | 'delete',
    document: OfficeDocument,
  ) => void;
}) => (
  <div className="flex flex-wrap gap-2">
    <Button size="sm" variant="outline" onClick={() => onDetails(document.id)}>
      Details
    </Button>
    <a
      href={downloadOfficeDocument(document.id)}
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#8d681e]"
    >
      <Download size={14} />
      Download
    </a>
    <Button
      size="sm"
      variant="outline"
      onClick={() => onMutate(archived ? 'restore' : 'archive', document)}
    >
      {archived ? <RotateCcw size={14} /> : <Archive size={14} />}{' '}
      {archived ? 'Restore' : 'Archive'}
    </Button>
    <Button
      size="sm"
      variant="ghost"
      className="text-red-700 dark:text-red-300"
      onClick={() => onMutate('delete', document)}
    >
      <Trash2 size={14} />
      Delete
    </Button>
  </div>
);
const Pager = ({
  data,
  page,
  setPage,
}: {
  data: Pagination<OfficeDocument>;
  page: number;
  setPage: (page: number) => void;
}) =>
  data.last_page > 1 ? (
    <nav
      aria-label="Document pages"
      className="flex items-center justify-center gap-3"
    >
      <Button
        size="sm"
        variant="outline"
        disabled={page === 1}
        onClick={() => setPage(page - 1)}
      >
        Previous
      </Button>
      <span className="text-sm text-slate-600 dark:text-slate-300">
        Page {data.current_page} of {data.last_page}
      </span>
      <Button
        size="sm"
        variant="outline"
        disabled={page === data.last_page}
        onClick={() => setPage(page + 1)}
      >
        Next
      </Button>
    </nav>
  ) : null;
const EmptyState = ({
  archived,
  filtered,
  clear,
  upload,
}: {
  archived: boolean;
  filtered: boolean;
  clear: () => void;
  upload: () => void;
}) => (
  <section className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
    {filtered ? (
      <>
        <h2 className="font-bold text-[#14213d] dark:text-white">
          No documents match your filters.
        </h2>
        <Button variant="outline" className="mt-4" onClick={clear}>
          Clear Filters
        </Button>
      </>
    ) : archived ? (
      <>
        <h2 className="font-bold text-[#14213d] dark:text-white">
          No archived documents
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Documents you archive will appear here and can be restored later.
        </p>
      </>
    ) : (
      <>
        <h2 className="font-bold text-[#14213d] dark:text-white">
          No active documents yet
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Upload Office documents or attach documents to your projects to keep
          project files organized.
        </p>
        <Button className="mt-4" onClick={upload}>
          Upload Document
        </Button>
      </>
    )}
  </section>
);
const DocumentsSkeleton = () => (
  <div className="h-80 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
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
  onClose,
  onUploaded,
}: {
  open: boolean;
  projects: OfficeProjectListItem[];
  onClose: () => void;
  onUploaded: () => Promise<void>;
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [category, setCategory] = useState<OfficeDocumentCategory>('technical');
  const [projectId, setProjectId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const selectFile = (event: ChangeEvent<HTMLInputElement>) =>
    setFile(event.target.files?.[0] ?? null);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      setErrors({ file: 'Choose a document to upload.' });
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      await uploadOfficeDocument({
        file,
        category,
        project_id: projectId ? Number(projectId) : undefined,
      });
      await onUploaded();
      setFile(null);
      setProjectId('');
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
      else setErrors({ form: 'Unable to upload document.' });
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      isOpen={open}
      onClose={() => !saving && onClose()}
      title="Upload Document"
      description="Maximum file size: 20 MB."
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
              setCategory(event.target.value as OfficeDocumentCategory)
            }
            className="input"
          >
            {officeDocumentCategories.map((item) => (
              <option key={item} value={item}>
                {categoryLabels[item]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Project (optional)" error={errors.project_id}>
          <select
            aria-label="Project"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            className="input"
          >
            <option value="">Office-wide document</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
          <p className="text-xs text-slate-500">
            Leave blank to store this as an Office-wide document.
          </p>
        </Field>
        {errors.form ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {errors.form}
          </p>
        ) : null}
        <div className="flex justify-end gap-3">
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
}: {
  id: number | null;
  document: OfficeDocument | null;
  failed: boolean;
  onClose: () => void;
  onMutate: (
    action: 'archive' | 'restore' | 'delete',
    document: OfficeDocument,
  ) => void;
}) => (
  <Modal isOpen={id !== null} onClose={onClose} title="Document Details">
    {failed ? (
      <p role="alert" className="text-sm text-red-700 dark:text-red-300">
        Unable to load document details.
      </p>
    ) : !document ? (
      <div className="h-48 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
    ) : (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <FileIcon document={document} />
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
            label="Project"
            value={document.project?.title ?? 'Office Document'}
          />
          <Data label="Category" value={categoryLabels[document.category]} />
          <Data
            label="Type"
            value={`${documentFileType(document)} · ${formatFileSize(document.size)}`}
          />
          <Data
            label="Uploaded by"
            value={document.uploader?.name ?? 'Unknown uploader'}
          />
          <Data label="Uploaded" value={formatDate(document.uploaded_at)} />
          {document.archived ? (
            <Data label="Archived" value={formatDate(document.archived_at)} />
          ) : null}
        </dl>
        {document.project ? (
          <Link
            to={`/office/projects/${document.project.id}`}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#8d681e]"
          >
            <FolderOpen size={15} />
            Open Project
          </Link>
        ) : null}
        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <a
            href={downloadOfficeDocument(document.id)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold dark:border-slate-700"
          >
            <Download size={15} />
            Download
          </a>
          <Button
            variant="outline"
            onClick={() =>
              onMutate(document.archived ? 'restore' : 'archive', document)
            }
          >
            {document.archived ? 'Restore' : 'Archive'}
          </Button>
          <Button variant="danger" onClick={() => onMutate('delete', document)}>
            Delete Document
          </Button>
        </div>
      </div>
    )}
  </Modal>
);
const Field = ({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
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
  const description = mutation
    ? action === 'archive'
      ? 'This document will be removed from the active Documents list but will remain available under Archived Documents.'
      : action === 'restore'
        ? 'This document will return to the active Documents list.'
        : `“${mutation.document.name}” and its stored file will be permanently removed. This action cannot be undone.`
    : undefined;
  return (
    <Modal
      isOpen={Boolean(mutation)}
      onClose={onClose}
      title={title}
      description={description}
    >
      <div className="flex justify-end gap-3">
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
