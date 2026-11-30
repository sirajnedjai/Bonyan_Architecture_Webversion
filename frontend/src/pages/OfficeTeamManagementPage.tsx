import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { BriefcaseBusiness, MailPlus, Users } from 'lucide-react';
import { Button, Input, Modal } from '@/components/ui';
import { OfficeApiError, cancelOfficeEngineerInvitation, createOfficeEngineerInvitation, listOfficeEngineerInvitations, checkOfficeEngineerInvitationEmail, type OfficeEngineerInvitation, type Pagination, type InvitationEligibility } from '@/lib/office-engineer-invitations-api';
import { officeApi } from '@/lib/office-api';
import { assignOfficeEngineer, getOfficeEngineerDetail, removeOfficeEngineerMembership, type EngineerProjectAssignment, type OfficeAssignableProject, type OfficeEngineerDetail, unassignOfficeEngineer } from '@/lib/office-engineer-management-api';

type Engineer = { id: number; full_name: string; specialization: string | null; status: string | null; is_available: boolean; years_of_experience: number | null; city: string | null; active_projects_count: number };
type EngineerResponse = { engineers: Pagination<Engineer> };
type ProjectResponse = { projects: Pagination<OfficeAssignableProject> };
type InviteForm = { name: string; email: string; specialization: string; phone: string };

const initialForm: InviteForm = { name: '', email: '', specialization: '', phone: '' };
const formatDate = (value: string) => new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(value));
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'E';

export const OfficeTeamManagementPage = () => {
  const [engineers, setEngineers] = useState<Pagination<Engineer> | null>(null);
  const [invitations, setInvitations] = useState<Pagination<OfficeEngineerInvitation> | null>(null);
  const [declinedInvitations, setDeclinedInvitations] = useState<Pagination<OfficeEngineerInvitation> | null>(null);
  const [engineerError, setEngineerError] = useState('');
  const [invitationError, setInvitationError] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [confirming, setConfirming] = useState<OfficeEngineerInvitation | null>(null);
  const [form, setForm] = useState<InviteForm>(initialForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [notice, setNotice] = useState('');
  const [selectedEngineer, setSelectedEngineer] = useState<Engineer | null>(null);
  const [engineerDetail, setEngineerDetail] = useState<OfficeEngineerDetail | null>(null);
  const [detailError, setDetailError] = useState('');
  const [assigningEngineer, setAssigningEngineer] = useState<Engineer | null>(null);
  const [projects, setProjects] = useState<OfficeAssignableProject[] | null>(null);
  const [projectsError, setProjectsError] = useState('');
  const [projectId, setProjectId] = useState('');
  const [assignmentRole, setAssignmentRole] = useState('');
  const [assignmentError, setAssignmentError] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [unassigning, setUnassigning] = useState<{ project: EngineerProjectAssignment; engineer: OfficeEngineerDetail } | null>(null);
  const [unassignError, setUnassignError] = useState('');
  const [isUnassigning, setIsUnassigning] = useState(false);
  const [removingEngineer, setRemovingEngineer] = useState<OfficeEngineerDetail | null>(null);
  const [removeError, setRemoveError] = useState('');
  const [isRemoving, setIsRemoving] = useState(false);

  const loadEngineers = useCallback(() => {
    setEngineerError('');
    setEngineers(null);
    const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    void officeApi<EngineerResponse>(`/engineers${query}`).then((payload) => setEngineers(payload.engineers)).catch((error: Error) => setEngineerError(error.message));
  }, [search]);
  const loadInvitations = useCallback(() => {
    setInvitationError('');
    setInvitations(null);
    void listOfficeEngineerInvitations().then((payload) => setInvitations(payload.invitations)).catch((error: Error) => setInvitationError(error.message));
    void listOfficeEngineerInvitations('declined').then((payload) => setDeclinedInvitations(payload.invitations)).catch(() => setDeclinedInvitations(null));
  }, []);

  useEffect(() => { loadEngineers(); }, [loadEngineers]);
  useEffect(() => { loadInvitations(); }, [loadInvitations]);

  const loadEngineerDetail = useCallback((engineerId: number) => {
    setDetailError('');
    setEngineerDetail(null);
    void getOfficeEngineerDetail(engineerId)
      .then((payload) => setEngineerDetail(payload.engineer))
      .catch(() => setDetailError('We could not load this engineer. Please try again.'));
  }, []);

  const openDetail = (engineer: Engineer) => {
    setSelectedEngineer(engineer);
    loadEngineerDetail(engineer.id);
  };

  const openAssignment = (engineer: Engineer) => {
    setAssigningEngineer(engineer);
    setProjectId('');
    setAssignmentRole('');
    setAssignmentError('');
    setProjectsError('');
    setProjects(null);
    void officeApi<ProjectResponse>('/projects')
      .then((payload) => setProjects(payload.projects.data.filter((project) => !['completed', 'cancelled'].includes(project.status))))
      .catch(() => setProjectsError('We could not load available office projects. Please try again.'));
  };

  const submitAssignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!assigningEngineer || !projectId) {
      setAssignmentError('Choose a project before assigning this engineer.');
      return;
    }
    setAssigning(true);
    setAssignmentError('');
    try {
      await assignOfficeEngineer(Number(projectId), assigningEngineer.id, assignmentRole.trim() || undefined);
      setAssigningEngineer(null);
      setNotice('Engineer assigned to project successfully.');
      loadEngineers();
      if (selectedEngineer?.id === assigningEngineer.id) loadEngineerDetail(assigningEngineer.id);
    } catch (error) {
      if (error instanceof OfficeApiError && error.status === 409) setAssignmentError('This engineer is already assigned to the selected project.');
      else if (error instanceof OfficeApiError && error.status === 422) setAssignmentError('This project is no longer available for assignment.');
      else setAssignmentError('We could not assign this engineer. Please try again.');
    } finally { setAssigning(false); }
  };

  const confirmUnassign = async () => {
    if (!unassigning) return;
    setIsUnassigning(true);
    setUnassignError('');
    try {
      await unassignOfficeEngineer(unassigning.project.id, unassigning.engineer.id);
      const engineerId = unassigning.engineer.id;
      setUnassigning(null);
      setNotice('Engineer unassigned from project.');
      loadEngineers();
      loadEngineerDetail(engineerId);
    } catch (error) {
      setUnassignError(error instanceof OfficeApiError && error.status === 422
        ? 'Historical assignments on completed or cancelled projects cannot be removed.'
        : 'We could not remove this assignment. Please try again.');
    } finally { setIsUnassigning(false); }
  };

  const confirmRemoval = async () => {
    if (!removingEngineer) return;
    setIsRemoving(true);
    setRemoveError('');
    try {
      await removeOfficeEngineerMembership(removingEngineer.id);
      setRemovingEngineer(null);
      setSelectedEngineer(null);
      setEngineerDetail(null);
      setNotice('Engineer removed from Office successfully.');
      loadEngineers();
    } catch (error) {
      if (error instanceof OfficeApiError && error.status === 409) {
        setRemoveError('This Engineer cannot be removed while they still have active project assignments. Unassign or reassign their active projects first.');
      } else if (error instanceof OfficeApiError && error.status === 404) {
        setRemoveError('This engineer is no longer available in your Office team. Refresh the team list and try again.');
      } else {
        setRemoveError('We could not remove this engineer from the Office. Please try again.');
      }
    } finally { setIsRemoving(false); }
  };

  const closeInvite = () => { if (!submitting) { setInviteOpen(false); setForm(initialForm); setFormErrors({}); } };
  const submitInvitation = async (event: FormEvent<HTMLFormElement>, existingName?: string) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    const invitationName = existingName?.trim() || form.name.trim();
    if (!invitationName) nextErrors.name = 'Full name is required.';
    if (!form.email.trim()) nextErrors.email = 'Email is required.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) nextErrors.email = 'Enter a valid email address.';
    if (Object.keys(nextErrors).length) { setFormErrors(nextErrors); return; }

    setSubmitting(true); setFormErrors({});
    try {
      await createOfficeEngineerInvitation({ name: invitationName, email: form.email.trim(), specialization: form.specialization.trim() || undefined, phone: form.phone.trim() || undefined });
      setInviteOpen(false);
      setForm(initialForm);
      setFormErrors({});
      setNotice('Engineer invitation sent successfully.');
      loadInvitations();
    } catch (error) {
      if (error instanceof OfficeApiError) {
        if (error.status === 422) setFormErrors(Object.fromEntries(Object.entries(error.errors ?? {}).map(([key, messages]) => [key, messages[0] ?? 'Please review this field.'])));
        else if (error.status === 409 && error.message.toLowerCase().includes('already belongs')) setFormErrors({ email: 'This email is already associated with a BONYAN account.' });
        else if (error.status === 409) setFormErrors({ email: 'A pending invitation already exists for this engineer.' });
        else if (error.status === 503) setFormErrors({ form: 'We could not send the invitation email. Please try again.' });
        else setFormErrors({ form: 'We could not create the invitation. Please try again.' });
      } else setFormErrors({ form: 'We could not create the invitation. Please try again.' });
    } finally { setSubmitting(false); }
  };

  const cancelInvitation = async () => {
    if (!confirming) return;
    setCancelling(true);
    try {
      await cancelOfficeEngineerInvitation(confirming.id);
      setConfirming(null);
      setCancelError('');
      setNotice('Invitation cancelled.');
      loadInvitations();
    } catch {
      setCancelError('We could not cancel this invitation. Please try again.');
      setConfirming(null);
    } finally { setCancelling(false); }
  };

  const totalEngineers = engineers?.total ?? 0;
  const pendingInvitations = invitations?.total ?? 0;

  return <div className="space-y-6"><header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Office workspace</p><h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-slate-100">Team Management</h1><p className="mt-2 text-slate-600 dark:text-slate-300">Manage your office engineers, invitations, availability, and project assignments.</p></div><Button onClick={() => { setNotice(''); setInviteOpen(true); }}><MailPlus size={17} aria-hidden="true" />Add Engineer</Button></header>{notice ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p> : null}<section aria-label="Team summary" className="grid gap-4 sm:grid-cols-2"><Metric label="Total Engineers" value={totalEngineers} /><Metric label="Pending Invitations" value={pendingInvitations} /></section><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-lg font-bold text-[#14213d] dark:text-slate-100">Office Engineers</h2><p className="text-sm text-slate-600 dark:text-slate-300">Current members of your engineering office.</p></div><label className="w-full sm:max-w-sm"><span className="sr-only">Search engineers</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search engineers by name or specialization" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b4872c] dark:border-slate-700 dark:bg-slate-800 dark:text-white" /></label></div><EngineersContent data={engineers} error={engineerError} retry={loadEngineers} onInvite={() => setInviteOpen(true)} onDetail={openDetail} onAssign={openAssignment} /></section><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div><h2 className="text-lg font-bold text-[#14213d] dark:text-slate-100">Pending Invitations</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Invitations remain here until they are accepted, cancelled, or expire.</p></div>{cancelError ? <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">{cancelError}</p> : null}<InvitationsContent data={invitations} error={invitationError} retry={loadInvitations} onCancel={setConfirming} /></section>{declinedInvitations?.data.length ? <section className="rounded-xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold">Declined Invitations</h2><InvitationsContent data={declinedInvitations} error="" retry={loadInvitations} onCancel={setConfirming} /></section> : null}<InviteModal isOpen={inviteOpen} closeInvite={closeInvite} form={form} setForm={setForm} formErrors={formErrors} submitting={submitting} submitInvitation={submitInvitation}/><Modal isOpen={Boolean(selectedEngineer)} onClose={() => setSelectedEngineer(null)} title="Engineer Details" description={selectedEngineer ? `Workload and current office assignments for ${selectedEngineer.full_name}.` : undefined}><EngineerDetailContent detail={engineerDetail} error={detailError} retry={() => selectedEngineer && loadEngineerDetail(selectedEngineer.id)} onAssign={() => selectedEngineer && openAssignment(selectedEngineer)} onUnassign={(project, engineer) => { setUnassignError(''); setUnassigning({ project, engineer }); }} onRemove={(engineer) => { setRemoveError(''); setRemovingEngineer(engineer); }} /></Modal><Modal isOpen={Boolean(assigningEngineer)} onClose={() => !assigning && setAssigningEngineer(null)} title="Assign Project" description={assigningEngineer ? `Assign ${assigningEngineer.full_name} to an active office project.` : undefined}><AssignmentForm projects={projects} projectsError={projectsError} projectId={projectId} setProjectId={setProjectId} assignmentRole={assignmentRole} setAssignmentRole={setAssignmentRole} error={assignmentError} submitting={assigning} onSubmit={submitAssignment} /></Modal><Modal isOpen={Boolean(unassigning)} onClose={() => !isUnassigning && setUnassigning(null)} title="Remove project assignment?" description={unassigning ? `${unassigning.engineer.name} will no longer be assigned to ${unassigning.project.title}.` : undefined}>{unassignError ? <p role="alert" className="mb-4 text-sm text-red-700 dark:text-red-300">{unassignError}</p> : null}<div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setUnassigning(null)} disabled={isUnassigning}>Cancel</Button><Button variant="danger" onClick={confirmUnassign} disabled={isUnassigning}>{isUnassigning ? 'Unassigning…' : 'Unassign'}</Button></div></Modal><Modal isOpen={Boolean(removingEngineer)} onClose={() => !isRemoving && setRemovingEngineer(null)} title="Remove Engineer from Office?" description={removingEngineer ? `${removingEngineer.name} will lose access to this Office workspace. Their BONYAN account and historical project records will be preserved.` : undefined}>{removeError ? <p role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{removeError}</p> : null}<div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setRemovingEngineer(null)} disabled={isRemoving}>Cancel</Button><Button variant="danger" onClick={confirmRemoval} disabled={isRemoving}>{isRemoving ? 'Removing…' : 'Remove from Office'}</Button></div></Modal><Modal isOpen={Boolean(confirming)} onClose={() => !cancelling && setConfirming(null)} title="Cancel invitation?" description={confirming ? `This invitation for ${confirming.name} will no longer be usable.` : undefined}><div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setConfirming(null)} disabled={cancelling}>Keep Invitation</Button><Button variant="danger" onClick={cancelInvitation} disabled={cancelling}>{cancelling ? 'Cancelling…' : 'Cancel Invitation'}</Button></div></Modal></div>;
};

const Metric = ({ label, value }: { label: string; value: number }) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-sm text-slate-500 dark:text-slate-400">{label}</p><p className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">{value}</p></article>;
const LoadingRows = () => <div className="mt-5 space-y-3">{Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-16 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800" />)}</div>;

const EngineersContent = ({ data, error, retry, onInvite, onDetail, onAssign }: { data: Pagination<Engineer> | null; error: string; retry: () => void; onInvite: () => void; onDetail: (engineer: Engineer) => void; onAssign: (engineer: Engineer) => void }) => {
  if (error) return <SectionError message="We could not load office engineers." retry={retry} />;
  if (!data) return <LoadingRows />;
  if (!data.data.length) return <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700"><Users className="mx-auto text-[#b4872c]" aria-hidden="true"/><h3 className="mt-3 font-semibold text-[#14213d] dark:text-white">No engineers yet</h3><p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">Invite your first engineer to start building your office team.</p><Button className="mt-5" onClick={onInvite}>Add Engineer</Button></div>;
  return <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{data.data.map((engineer) => <article key={engineer.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex items-start justify-between gap-3"><div className="grid h-11 w-11 place-items-center rounded-full bg-[#10243e] font-bold text-white">{initials(engineer.full_name)}</div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${engineer.is_available ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>{engineer.is_available ? 'Available' : engineer.status ?? 'Unavailable'}</span></div><h3 className="mt-4 font-bold text-[#14213d] dark:text-white">{engineer.full_name}</h3><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{engineer.specialization || 'General engineering'}</p><p className="mt-3 text-sm text-slate-500 dark:text-slate-400">{engineer.years_of_experience ?? 0} years experience · {engineer.city || 'Location not set'}</p><p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">{engineer.active_projects_count} active {engineer.active_projects_count === 1 ? 'project' : 'projects'}</p><div className="mt-4 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => onDetail(engineer)}>View Details</Button><Button size="sm" onClick={() => onAssign(engineer)}><BriefcaseBusiness size={15} aria-hidden="true" />Assign Project</Button></div></article>)}</div>;
};

const InviteModal = ({ isOpen, closeInvite, form, setForm, formErrors, submitting, submitInvitation }: { isOpen: boolean; closeInvite: () => void; form: InviteForm; setForm: (form: InviteForm) => void; formErrors: Record<string, string>; submitting: boolean; submitInvitation: (event: FormEvent<HTMLFormElement>, existingName?: string) => void }) => { const [eligibility, setEligibility] = useState<InvitationEligibility | null>(null); const [checking, setChecking] = useState(false); const sequence = useRef(0); useEffect(() => { if (!isOpen) { sequence.current++; setEligibility(null); setChecking(false); return; } const email = form.email.trim(); if (!/^\S+@\S+\.\S+$/.test(email)) { sequence.current++; setEligibility(null); setChecking(false); return; } const id = ++sequence.current; setChecking(true); const timer = window.setTimeout(() => { void (typeof checkOfficeEngineerInvitationEmail === 'function' ? checkOfficeEngineerInvitationEmail(email) : Promise.resolve({status: 'new_email'} as InvitationEligibility)).then(result => { if (id === sequence.current) setEligibility(result); }).catch(() => { if (id === sequence.current) setEligibility({ status: 'incompatible_account_role', message: "We couldn't verify this email right now. Please try again." }); }).finally(() => { if (id === sequence.current) setChecking(false); }); }, 500); return () => window.clearTimeout(timer); }, [form.email, isOpen]); const existing = eligibility?.status === 'existing_independent_engineer'; const blocked = checking || (eligibility ? ['already_in_same_office','affiliated_with_another_office','incompatible_account_role','active_invitation_exists'].includes(eligibility.status) : false); const message = eligibility?.status === 'already_in_same_office' ? 'This engineer is already a member of your office.' : eligibility?.status === 'affiliated_with_another_office' ? 'This engineer is already affiliated with another engineering office.' : eligibility?.status === 'active_invitation_exists' ? 'An active invitation has already been sent to this email.' : eligibility?.status === 'incompatible_account_role' ? (eligibility.message || 'This BONYAN account cannot be invited as an engineer.') : ''; return <Modal isOpen={isOpen} onClose={closeInvite} title="Invite Engineer" description="Invite an engineer to join your office on BONYAN."><form noValidate className="space-y-4" onSubmit={(event) => submitInvitation(event, existing ? eligibility?.engineer?.name : undefined)}><Input label="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} error={formErrors.email} required autoComplete="email"/>{checking ? <p role="status" aria-live="polite" className="text-sm text-slate-500">Checking BONYAN account...</p> : null}{existing ? <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm"><p className="font-semibold">Existing independent engineer found on BONYAN.</p><p className="mt-1">{eligibility.engineer?.name}</p><p>{eligibility.engineer?.specialization || 'Specialization not specified'}</p><p className="mt-1 font-medium">Independent Engineer</p></div> : null}{!existing && (!eligibility || eligibility.status === 'new_email') ? <><Input label="Full Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} error={formErrors.name} required autoComplete="name"/><Input label="Specialization" value={form.specialization} onChange={(event) => setForm({ ...form, specialization: event.target.value })} error={formErrors.specialization} required/><Input label="Phone (optional)" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} error={formErrors.phone} autoComplete="tel"/></> : null}{message ? <p role="alert" className="text-sm text-red-700">{message}</p> : null}{formErrors.form ? <p role="alert" className="text-sm text-danger">{formErrors.form}</p> : null}<div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={closeInvite} disabled={submitting}>Cancel</Button><Button type="submit" disabled={submitting || blocked}>{submitting ? 'Creating…' : 'Send Invitation'}</Button></div></form></Modal>; };

const EngineerDetailContent = ({ detail, error, retry, onAssign, onUnassign, onRemove }: { detail: OfficeEngineerDetail | null; error: string; retry: () => void; onAssign: () => void; onUnassign: (project: EngineerProjectAssignment, engineer: OfficeEngineerDetail) => void; onRemove: (engineer: OfficeEngineerDetail) => void }) => {
  if (error) return <SectionError message={error} retry={retry} />;
  if (!detail) return <LoadingRows />;
  return <div className="space-y-5"><div className="flex items-start gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#10243e] font-bold text-white">{initials(detail.name)}</div><div><p className="font-semibold text-[#14213d] dark:text-white">{detail.name}</p><p className="text-sm text-slate-600 dark:text-slate-300">{detail.specialization || 'General engineering'}</p><div className="mt-2 flex flex-wrap gap-2"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">{detail.status || 'Active'}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${detail.is_available ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200' : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>{detail.is_available ? 'Available' : 'Assigned'}</span></div></div></div><dl className="grid gap-3 text-sm sm:grid-cols-2"><Info label="Email" value={detail.email || 'Not set'} /><Info label="Phone" value={detail.phone || 'Not set'} /><Info label="Office Membership" value="Office Engineer" /><Info label="Member Since" value={formatDate(detail.member_since)} /></dl><section><h4 className="font-semibold text-[#14213d] dark:text-white">Workload</h4><div className="mt-3 grid grid-cols-3 gap-3"><Metric label="Active Projects" value={detail.active_projects_count} /><Metric label="Completed" value={detail.completed_projects_count} /><Metric label="Current Assignments" value={detail.current_assignments_count} /></div></section><section><div className="flex items-center justify-between gap-3"><div><h4 className="font-semibold text-[#14213d] dark:text-white">Current Assignments</h4><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Active office project assignments.</p></div><Button size="sm" onClick={onAssign}>Assign Project</Button></div>{detail.assigned_projects.length ? <div className="mt-3 space-y-3">{detail.assigned_projects.map((project) => <article key={project.id} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-700"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold text-[#14213d] dark:text-white">{project.title}</p><p className="mt-1 text-slate-600 dark:text-slate-300">{project.assignment_role || 'Assignment role not set'} · {project.status}</p></div><Button size="sm" variant="outline" onClick={() => onUnassign(project, detail)}>Unassign</Button></div>{project.deadline ? <p className="mt-2 text-slate-500 dark:text-slate-400">Deadline: {formatDate(project.deadline)}</p> : null}</article>)}</div> : <p className="mt-3 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">No current project assignments.</p>}</section><section className="border-t border-slate-200 pt-4 dark:border-slate-700"><p className="text-sm font-medium text-slate-700 dark:text-slate-200">Office Membership</p><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Removing this engineer preserves their BONYAN account and historical project records.</p><Button className="mt-3" size="sm" variant="danger" onClick={() => onRemove(detail)}>Remove from Office</Button></section></div>;
};

const AssignmentForm = ({ projects, projectsError, projectId, setProjectId, assignmentRole, setAssignmentRole, error, submitting, onSubmit }: { projects: OfficeAssignableProject[] | null; projectsError: string; projectId: string; setProjectId: (value: string) => void; assignmentRole: string; setAssignmentRole: (value: string) => void; error: string; submitting: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) => <form className="space-y-4" onSubmit={onSubmit}>{projectsError ? <p role="alert" className="text-sm text-red-700 dark:text-red-300">{projectsError}</p> : null}{!projects && !projectsError ? <LoadingRows /> : null}{projects ? <><label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Project<select aria-label="Project" className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b4872c] dark:border-slate-700 dark:bg-slate-800 dark:text-white" value={projectId} onChange={(event) => setProjectId(event.target.value)} required><option value="">Choose an active office project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.title} · {project.status}{project.ends_at ? ` · ${formatDate(project.ends_at)}` : ''}</option>)}</select></label>{!projects.length ? <p className="text-sm text-slate-600 dark:text-slate-300">No assignable office projects are available.</p> : null}<Input label="Assignment Role (optional)" value={assignmentRole} onChange={(event) => setAssignmentRole(event.target.value)} placeholder="e.g. Lead Architect" />{error ? <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p> : null}<div className="flex justify-end"><Button type="submit" disabled={submitting || !projects.length}>{submitting ? 'Assigning…' : 'Assign Project'}</Button></div></> : null}</form>;

const Info = ({ label, value }: { label: string; value: string }) => <div><dt className="text-slate-500 dark:text-slate-400">{label}</dt><dd className="mt-1 font-medium text-[#14213d] dark:text-white">{value}</dd></div>;

const InvitationsContent = ({ data, error, retry, onCancel }: { data: Pagination<OfficeEngineerInvitation> | null; error: string; retry: () => void; onCancel: (invitation: OfficeEngineerInvitation) => void }) => {
  if (error) return <SectionError message="We could not load pending invitations." retry={retry} />;
  if (!data) return <LoadingRows />;
  if (!data.data.length) return <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">No pending invitations. New engineer invitations will appear here until they are accepted, cancelled, or expire.</div>;
  return <><div className="mt-5 hidden overflow-x-auto md:block"><table className="w-full min-w-[720px] text-left text-sm"><thead className="border-b border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400"><tr><th className="px-3 py-3">Engineer</th><th className="px-3 py-3">Specialization</th><th className="px-3 py-3">Invited</th><th className="px-3 py-3">Expires</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Actions</th></tr></thead><tbody>{data.data.map((invitation) => <tr key={invitation.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800"><td className="px-3 py-4"><p className="font-semibold text-[#14213d] dark:text-white">{invitation.name}</p><p className="mt-1 text-slate-500 dark:text-slate-400">{invitation.email}</p></td><td className="px-3 py-4">{invitation.specialization || 'Not specified'}</td><td className="px-3 py-4">{formatDate(invitation.created_at)}</td><td className="px-3 py-4">{formatDate(invitation.expires_at)}</td><td className="px-3 py-4"><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-100">{invitation.status === 'declined' ? 'Declined' : 'Pending'}</span></td><td className="px-3 py-4 text-right">{invitation.status === 'pending' ? <Button variant="outline" size="sm" onClick={() => onCancel(invitation)}>Cancel Invitation</Button> : null}</td></tr>)}</tbody></table></div><div className="mt-5 grid gap-3 md:hidden">{data.data.map((invitation) => <article key={invitation.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-[#14213d] dark:text-white">{invitation.name}</h3><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{invitation.email}</p></div><span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950/50 dark:text-amber-100">{invitation.status === 'declined' ? 'Declined' : 'Pending'}</span></div><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-500">Specialization</dt><dd>{invitation.specialization || 'Not specified'}</dd></div><div><dt className="text-slate-500">Expires</dt><dd>{formatDate(invitation.expires_at)}</dd></div></dl>{invitation.status === 'pending' ? <Button variant="outline" size="sm" className="mt-4" onClick={() => onCancel(invitation)}>Cancel Invitation</Button> : null}</article>)}</div></>;
};

const SectionError = ({ message, retry }: { message: string; retry: () => void }) => <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"><p>{message}</p><Button variant="outline" size="sm" className="mt-3" onClick={retry}>Retry</Button></div>;
