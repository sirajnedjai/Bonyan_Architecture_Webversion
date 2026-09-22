import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, ShieldCheck, UserPlus } from 'lucide-react';
import { Button, Input, Modal } from '@/components/ui';
import { OfficeApiError, officeApi, officeMutation } from '@/lib/office-api';

type OfficeRoleUser = { id: number; name: string; email: string };
type OfficeTeamRole = {
  id: number;
  name: string;
  permissions: string[];
  is_active: boolean;
  users: OfficeRoleUser[];
};
type Permission = { key: string; label: string; description?: string };
type PermissionGroup = { group: string; permissions: Permission[] };
type OfficeEngineer = {
  id: number;
  full_name: string;
  specialization: string | null;
  user?: OfficeRoleUser | null;
};
type Pagination<T> = { data: T[]; total: number };
type RoleFormValue = { name: string; permissions: string[] };

const emptyForm: RoleFormValue = { name: '', permissions: [] };

const permissionLabel = (key: string, catalog: PermissionGroup[]) =>
  catalog.flatMap((group) => group.permissions).find((permission) => permission.key === key)?.label ?? 'Unknown permission';

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'E';

export const OfficeRolesPermissionsPage = () => {
  const [roles, setRoles] = useState<OfficeTeamRole[] | null>(null);
  const [catalog, setCatalog] = useState<PermissionGroup[] | null>(null);
  const [engineers, setEngineers] = useState<OfficeEngineer[] | null>(null);
  const [rolesError, setRolesError] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [notice, setNotice] = useState('');
  const [formRole, setFormRole] = useState<OfficeTeamRole | 'create' | null>(null);
  const [form, setForm] = useState<RoleFormValue>(emptyForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [managedRole, setManagedRole] = useState<OfficeTeamRole | null>(null);
  const [confirmingStatus, setConfirmingStatus] = useState<OfficeTeamRole | null>(null);
  const [assigningRole, setAssigningRole] = useState<OfficeTeamRole | null>(null);
  const [assigningUserId, setAssigningUserId] = useState<number | null>(null);
  const [removing, setRemoving] = useState<{ role: OfficeTeamRole; user: OfficeRoleUser } | null>(null);
  const [removingUser, setRemovingUser] = useState(false);
  const [actionError, setActionError] = useState('');

  const loadRoles = useCallback(async () => {
    setRolesError('');
    try {
      const response = await officeApi<{ roles: OfficeTeamRole[] }>('/team-roles');
      setRoles(response.roles);
      setManagedRole((current) => current ? response.roles.find((role) => role.id === current.id) ?? null : null);
      setAssigningRole((current) => current ? response.roles.find((role) => role.id === current.id) ?? null : null);
    } catch {
      setRolesError('We could not load internal roles. Please try again.');
    }
  }, []);
  const loadCatalog = useCallback(async () => {
    setCatalogError('');
    try {
      const response = await officeApi<{ permissions: PermissionGroup[] }>('/team-permissions');
      setCatalog(response.permissions);
    } catch {
      setCatalogError('We could not load the permission catalog. Please try again.');
    }
  }, []);
  const loadEngineers = useCallback(async () => {
    try {
      const response = await officeApi<{ engineers: Pagination<OfficeEngineer> }>('/engineers');
      setEngineers(response.engineers.data);
    } catch {
      setEngineers([]);
    }
  }, []);

  useEffect(() => { void loadRoles(); void loadCatalog(); void loadEngineers(); }, [loadCatalog, loadEngineers, loadRoles]);

  const filteredRoles = useMemo(() => (roles ?? []).filter((role) => {
    const matchesSearch = role.name.toLowerCase().includes(search.trim().toLowerCase());
    const matchesStatus = statusFilter === 'all' || (statusFilter === 'active' ? role.is_active : !role.is_active);
    return matchesSearch && matchesStatus;
  }), [roles, search, statusFilter]);
  const metrics = useMemo(() => {
    const all = roles ?? [];
    const assigned = new Set(all.flatMap((role) => role.users.map((user) => user.id)));
    return { total: all.length, active: all.filter((role) => role.is_active).length, assigned: assigned.size };
  }, [roles]);

  const openCreate = () => { setNotice(''); setActionError(''); setFormRole('create'); setForm(emptyForm); setFormErrors({}); };
  const openEdit = (role: OfficeTeamRole) => { setActionError(''); setManagedRole(null); setFormRole(role); setForm({ name: role.name, permissions: role.permissions }); setFormErrors({}); };
  const closeForm = () => { if (!saving) setFormRole(null); };
  const saveRole = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const localErrors: Record<string, string> = {};
    if (!form.name.trim()) localErrors.name = 'Role name is required.';
    if (Object.keys(localErrors).length) { setFormErrors(localErrors); return; }
    setSaving(true); setFormErrors({});
    const payload = { name: form.name.trim(), permissions: [...new Set(form.permissions)] };
    try {
      if (formRole === 'create') await officeMutation('/team-roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      else if (formRole) await officeMutation(`/team-roles/${formRole.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, is_active: formRole.is_active }) });
      setFormRole(null);
      setNotice(formRole === 'create' ? 'Role created successfully.' : 'Role updated successfully.');
      await loadRoles();
    } catch (error) {
      if (error instanceof OfficeApiError && error.status === 422) {
        setFormErrors(Object.fromEntries(Object.entries(error.errors ?? {}).map(([key, messages]) => [key, messages[0] ?? 'Please review this field.'])));
      } else setFormErrors({ form: 'We could not save this role. Please try again.' });
    } finally { setSaving(false); }
  };

  const updateRoleStatus = async () => {
    if (!confirmingStatus) return;
    const role = confirmingStatus;
    setSaving(true); setActionError('');
    try {
      await officeMutation(`/team-roles/${role.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active: !role.is_active }) });
      setConfirmingStatus(null);
      setNotice(role.is_active ? 'Role deactivated. Assigned engineers no longer receive its permissions.' : 'Role activated successfully.');
      await loadRoles();
    } catch {
      setActionError('We could not update this role. Please try again.');
    } finally { setSaving(false); }
  };

  const assignEngineer = async (role: OfficeTeamRole, userId: number) => {
    setAssigningUserId(userId); setActionError('');
    try {
      await officeMutation(`/team-roles/${role.id}/users`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: userId }) });
      setNotice('Engineer assigned to role successfully.');
      await loadRoles();
    } catch {
      setActionError('We could not assign this engineer. Please refresh and try again.');
    } finally { setAssigningUserId(null); }
  };

  const detachEngineer = async () => {
    if (!removing) return;
    setRemovingUser(true); setActionError('');
    try {
      await officeMutation(`/team-roles/${removing.role.id}/users/${removing.user.id}`, { method: 'DELETE' });
      setRemoving(null);
      setNotice('Role removed from engineer. Other roles and Office membership remain unchanged.');
      await loadRoles();
    } catch (error) {
      setActionError(error instanceof OfficeApiError && error.status === 404
        ? 'This role assignment is no longer available. Refresh and try again.'
        : 'We could not remove this role from the engineer. Please try again.');
    } finally { setRemovingUser(false); }
  };

  return <div className="space-y-6">
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div><p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Office workspace</p><h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-slate-100">Roles &amp; Permissions</h1><p className="mt-2 text-slate-600 dark:text-slate-300">Control what your office engineers can access and manage inside BONYAN.</p></div>
      <Button onClick={openCreate}><Plus size={17} aria-hidden="true" />Create Role</Button>
    </header>
    {notice ? <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">{notice}</p> : null}
    {actionError ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{actionError}</p> : null}
    <section aria-label="Role summary" className="grid gap-4 sm:grid-cols-3"><Metric label="Total Roles" value={metrics.total} /><Metric label="Active Roles" value={metrics.active} /><Metric label="Assigned Engineers" value={metrics.assigned} /></section>
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><div><h2 className="text-lg font-bold text-[#14213d] dark:text-white">Internal roles</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Engineers can have multiple internal roles. Permissions are combined.</p></div><div className="flex flex-col gap-2 sm:flex-row"><label className="relative"><Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true" /><input aria-label="Search roles" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search roles" className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#b4872c] dark:border-slate-700 dark:bg-slate-800 dark:text-white" /></label><label><span className="sr-only">Role status</span><select aria-label="Role status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#b4872c] dark:border-slate-700 dark:bg-slate-800 dark:text-white"><option value="all">All roles</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label></div></div>
      {rolesError ? <SectionError message={rolesError} retry={() => void loadRoles()} /> : !roles ? <LoadingCards /> : !filteredRoles.length ? <div className="mt-6 rounded-xl border border-dashed border-slate-300 px-6 py-10 text-center dark:border-slate-700"><ShieldCheck className="mx-auto text-[#b4872c]" aria-hidden="true" /><h3 className="mt-3 font-semibold text-[#14213d] dark:text-white">{roles.length ? 'No roles match your filters' : 'No internal roles yet'}</h3><p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">{roles.length ? 'Try a different search or status filter.' : 'Create roles to control what your office engineers can access and manage.'}</p>{!roles.length ? <Button className="mt-5" onClick={openCreate}>Create Role</Button> : null}</div> : <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filteredRoles.map((role) => <RoleCard key={role.id} role={role} catalog={catalog ?? []} onManage={() => setManagedRole(role)} onEdit={() => openEdit(role)} onToggle={() => setConfirmingStatus(role)} />)}</div>}
    </section>
    {catalogError ? <SectionError message={catalogError} retry={() => void loadCatalog()} /> : null}
    <RoleFormModal isOpen={Boolean(formRole)} onClose={closeForm} title={formRole === 'create' ? 'Create Role' : 'Edit Role'} form={form} setForm={setForm} errors={formErrors} catalog={catalog ?? []} loading={!catalog} saving={saving} onSubmit={saveRole} />
    <RoleManagementModal role={managedRole} catalog={catalog ?? []} engineers={engineers} onClose={() => setManagedRole(null)} onEdit={openEdit} onToggle={setConfirmingStatus} onAssign={() => managedRole && setAssigningRole(managedRole)} onRemove={(user) => managedRole && setRemoving({ role: managedRole, user })} />
    <AssignEngineersModal role={assigningRole} engineers={engineers} assigningUserId={assigningUserId} error={actionError} onClose={() => setAssigningRole(null)} onAssign={assignEngineer} />
    <Modal isOpen={Boolean(confirmingStatus)} onClose={() => !saving && setConfirmingStatus(null)} title={confirmingStatus?.is_active ? 'Deactivate role?' : 'Activate role?'} description={confirmingStatus?.is_active ? 'Engineers assigned to this role will immediately stop receiving its permissions. Their Office membership and other active roles will remain unchanged.' : 'Reactivating this role restores its permissions to currently assigned engineers.'}><div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setConfirmingStatus(null)} disabled={saving}>Cancel</Button><Button variant={confirmingStatus?.is_active ? 'danger' : 'primary'} onClick={() => void updateRoleStatus()} disabled={saving}>{saving ? 'Saving…' : confirmingStatus?.is_active ? 'Deactivate Role' : 'Activate Role'}</Button></div></Modal>
    <Modal isOpen={Boolean(removing)} onClose={() => !removingUser && setRemoving(null)} title="Remove role from Engineer?" description={removing ? `${removing.user.name} will lose permissions granted by ${removing.role.name}. Permissions granted by other roles and Office membership will remain.` : undefined}>{actionError ? <p role="alert" className="mb-4 text-sm text-red-700 dark:text-red-300">{actionError}</p> : null}<div className="flex justify-end gap-3"><Button variant="outline" onClick={() => setRemoving(null)} disabled={removingUser}>Cancel</Button><Button variant="danger" onClick={() => void detachEngineer()} disabled={removingUser}>{removingUser ? 'Removing…' : 'Remove Role'}</Button></div></Modal>
  </div>;
};

const Metric = ({ label, value }: { label: string; value: number }) => <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-sm text-slate-500 dark:text-slate-400">{label}</p><p className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">{value}</p></article>;
const LoadingCards = () => <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-44 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>;
const SectionError = ({ message, retry }: { message: string; retry: () => void }) => <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"><p>{message}</p><Button className="mt-3" size="sm" variant="outline" onClick={retry}>Retry</Button></div>;

const RoleCard = ({ role, catalog, onManage, onEdit, onToggle }: { role: OfficeTeamRole; catalog: PermissionGroup[]; onManage: () => void; onEdit: () => void; onToggle: () => void }) => {
  const shown = role.permissions.slice(0, 3);
  return <article className="rounded-xl border border-slate-200 p-5 dark:border-slate-700"><div className="flex items-start justify-between gap-3"><div><h3 className="font-bold text-[#14213d] dark:text-white">{role.name}</h3><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{role.permissions.length} {role.permissions.length === 1 ? 'permission' : 'permissions'} · {role.users.length} {role.users.length === 1 ? 'engineer' : 'engineers'}</p></div><StatusBadge active={role.is_active} /></div><div className="mt-4 flex flex-wrap gap-2">{shown.length ? shown.map((key) => <span key={key} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{permissionLabel(key, catalog)}</span>) : <span className="text-sm text-slate-500 dark:text-slate-400">No permissions assigned</span>}{role.permissions.length > shown.length ? <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">+{role.permissions.length - shown.length} more</span> : null}</div><div className="mt-5 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={onManage}>Manage</Button><Button size="sm" variant="ghost" onClick={onEdit}><Pencil size={14} aria-hidden="true" />Edit</Button><Button size="sm" variant={role.is_active ? 'ghost' : 'primary'} onClick={onToggle}>{role.is_active ? 'Deactivate' : 'Activate'}</Button></div></article>;
};
const StatusBadge = ({ active }: { active: boolean }) => <span className={active ? 'rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200' : 'rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200'}>{active ? 'Active' : 'Inactive'}</span>;

const RoleFormModal = ({ isOpen, onClose, title, form, setForm, errors, catalog, loading, saving, onSubmit }: { isOpen: boolean; onClose: () => void; title: string; form: RoleFormValue; setForm: (form: RoleFormValue) => void; errors: Record<string, string>; catalog: PermissionGroup[]; loading: boolean; saving: boolean; onSubmit: (event: FormEvent<HTMLFormElement>) => void }) => <Modal isOpen={isOpen} onClose={onClose} title={title} description="Create an internal role for Office Engineers. Permissions are additive when an engineer has multiple roles."><form noValidate className="space-y-5" onSubmit={onSubmit}><Input label="Role Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} error={errors.name} required autoFocus />{loading ? <LoadingCards /> : <PermissionSelector value={form.permissions} onChange={(permissions) => setForm({ ...form, permissions })} groups={catalog} />}{errors.form ? <p role="alert" className="text-sm text-red-700 dark:text-red-300">{errors.form}</p> : null}<div className="flex justify-end gap-3"><Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" disabled={saving || loading}>{saving ? 'Saving…' : title === 'Create Role' ? 'Create Role' : 'Save Changes'}</Button></div></form></Modal>;

const PermissionSelector = ({ value, onChange, groups }: { value: string[]; onChange: (value: string[]) => void; groups: PermissionGroup[] }) => <fieldset><legend className="text-sm font-semibold text-[#14213d] dark:text-white">Permissions</legend><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">A role with no selected permissions grants no special access.</p><div className="mt-3 space-y-3">{groups.map((group) => { const groupKeys = group.permissions.map((permission) => permission.key); const allSelected = groupKeys.length > 0 && groupKeys.every((key) => value.includes(key)); const setGroup = () => onChange(allSelected ? value.filter((key) => !groupKeys.includes(key)) : [...new Set([...value, ...groupKeys])]); return <section key={group.group} className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><div className="flex items-center justify-between gap-3"><h4 className="font-medium text-[#14213d] dark:text-white">{group.group}</h4><button type="button" onClick={setGroup} className="text-sm font-semibold text-[#b4872c] focus:outline-none focus:ring-2 focus:ring-[#b4872c]/40">{allSelected ? 'Clear all' : 'Select all'}</button></div><div className="mt-3 space-y-2">{group.permissions.map((permission) => <label key={permission.key} className="flex cursor-pointer items-start gap-3 rounded-lg p-1 text-sm text-slate-700 dark:text-slate-200"><input type="checkbox" checked={value.includes(permission.key)} onChange={(event) => onChange(event.target.checked ? [...new Set([...value, permission.key])] : value.filter((key) => key !== permission.key))} className="mt-1 h-4 w-4 rounded border-slate-300 text-[#b4872c] focus:ring-[#b4872c]" /><span><span className="font-medium">{permission.label}</span>{permission.description ? <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{permission.description}</span> : null}</span></label>)}</div></section>; })}</div></fieldset>;

const RoleManagementModal = ({ role, catalog, engineers, onClose, onEdit, onToggle, onAssign, onRemove }: { role: OfficeTeamRole | null; catalog: PermissionGroup[]; engineers: OfficeEngineer[] | null; onClose: () => void; onEdit: (role: OfficeTeamRole) => void; onToggle: (role: OfficeTeamRole) => void; onAssign: () => void; onRemove: (user: OfficeRoleUser) => void }) => <Modal isOpen={Boolean(role)} onClose={onClose} title="Manage Role" description="Internal roles only apply to current Office Engineers.">{role ? <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-[#14213d] dark:text-white">{role.name}</h3><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{role.permissions.length} permissions · {role.users.length} assigned engineers</p></div><StatusBadge active={role.is_active} /></div><section><h4 className="font-semibold text-[#14213d] dark:text-white">Permissions</h4><div className="mt-2 flex flex-wrap gap-2">{role.permissions.length ? role.permissions.map((key) => <span key={key} className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">{permissionLabel(key, catalog)}</span>) : <p className="text-sm text-slate-500 dark:text-slate-400">No permissions assigned.</p>}</div></section><section><div className="flex items-center justify-between gap-3"><div><h4 className="font-semibold text-[#14213d] dark:text-white">Assigned Engineers</h4><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Engineers can have multiple internal roles. Permissions are combined.</p></div><Button size="sm" onClick={onAssign}><UserPlus size={15} aria-hidden="true" />Assign Engineers</Button></div>{role.users.length ? <div className="mt-3 space-y-2">{role.users.map((user) => { const engineer = engineers?.find((item) => item.user?.id === user.id); return <div key={user.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-[#10243e] text-xs font-bold text-white">{initials(user.name)}</div><div><p className="font-medium text-[#14213d] dark:text-white">{user.name}</p><p className="text-sm text-slate-500 dark:text-slate-400">{engineer?.specialization || user.email}</p></div></div><Button size="sm" variant="outline" onClick={() => onRemove(user)}>Remove Role</Button></div>; })}</div> : <p className="mt-3 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">No engineers have this role yet.</p>}</section><div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700"><Button variant="outline" onClick={() => onEdit(role)}><Pencil size={15} aria-hidden="true" />Edit Role</Button><Button variant={role.is_active ? 'danger' : 'primary'} onClick={() => onToggle(role)}>{role.is_active ? 'Deactivate Role' : 'Activate Role'}</Button></div></div> : null}</Modal>;

const AssignEngineersModal = ({ role, engineers, assigningUserId, error, onClose, onAssign }: { role: OfficeTeamRole | null; engineers: OfficeEngineer[] | null; assigningUserId: number | null; error: string; onClose: () => void; onAssign: (role: OfficeTeamRole, userId: number) => void }) => <Modal isOpen={Boolean(role)} onClose={onClose} title="Assign Engineers" description="Only engineers in your current Office can be assigned. Engineers may have multiple roles.">{role ? <div>{error ? <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-300">{error}</p> : null}{!engineers ? <LoadingCards /> : !engineers.length ? <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">No Office Engineers are available to assign.</p> : <div className="max-h-80 space-y-2 overflow-y-auto pr-1">{engineers.map((engineer) => { const user = engineer.user; if (!user) return null; const assigned = role.users.some((member) => member.id === user.id); return <div key={engineer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-700"><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-[#10243e] text-xs font-bold text-white">{initials(engineer.full_name)}</div><div><p className="font-medium text-[#14213d] dark:text-white">{engineer.full_name}</p><p className="text-sm text-slate-500 dark:text-slate-400">{engineer.specialization || user.email}</p></div></div>{assigned ? <span className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 dark:text-emerald-200"><Check size={15} aria-hidden="true" />Assigned</span> : <Button size="sm" onClick={() => onAssign(role, user.id)} disabled={assigningUserId === user.id}>{assigningUserId === user.id ? 'Assigning…' : 'Assign'}</Button>}</div>; })}</div>}</div> : null}</Modal>;
