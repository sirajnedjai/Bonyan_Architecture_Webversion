import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Award, BriefcaseBusiness, MapPin, RefreshCw, Save, ShieldCheck, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProfileMediaEditor } from '@/components/profile/ProfileMediaEditor';
import { OfficeApiError } from '@/lib/office-api';
import { getIndependentProfile, getIndependentProfileOptions, updateIndependentProfile } from '@/lib/independent-profile-api';
import type { IndependentEngineerAvailability, IndependentEngineerProfile, IndependentEngineerProfileOptions, IndependentEngineerProfileUpdateInput } from '@/types/independent-profile';

type FormState = {
  name: string;
  headline: string;
  categoryId: string;
  location: string;
  yearsOfExperience: string;
  availability: IndependentEngineerAvailability;
  bio: string;
};

type FieldErrors = Partial<Record<keyof FormState, string>>;

const availabilityLabel: Record<IndependentEngineerAvailability, string> = {
  available: 'Available', limited: 'Limited', busy: 'Busy', unavailable: 'Unavailable',
};
const formFor = (profile: IndependentEngineerProfile): FormState => ({
  name: profile.account.name,
  headline: profile.professional.headline ?? '',
  categoryId: profile.professional.specialization?.id?.toString() ?? '',
  location: profile.professional.location ?? '',
  yearsOfExperience: profile.professional.years_of_experience?.toString() ?? '',
  availability: profile.professional.availability,
  bio: profile.professional.bio ?? '',
});
const initialsFor = (name: string) => name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'IE';
const verificationLabel = (profile: IndependentEngineerProfile) => profile.verification.verified ? 'Verified Engineer' : profile.verification.status === 'submitted' || profile.verification.status === 'under_review' ? 'Verification submitted' : 'Not verified';
const card = 'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';
const input = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#b4872c] focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:ring-amber-950';

const ProfileSkeleton = () => <div aria-label="Loading professional profile" aria-busy="true" className="space-y-6"><div className="h-48 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /><div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]"><div className="h-[34rem] animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /><div className="space-y-6"><div className="h-44 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /><div className="h-36 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" /></div></div></div>;

export const IndependentEngineerProfilePage = () => {
  const [profile, setProfile] = useState<IndependentEngineerProfile>();
  const [options, setOptions] = useState<IndependentEngineerProfileOptions>();
  const [form, setForm] = useState<FormState>();
  const [baseline, setBaseline] = useState<FormState>();
  const [loadError, setLoadError] = useState(false);
  const [optionsError, setOptionsError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const loadProfile = useCallback(() => {
    setLoadError(false);
    void getIndependentProfile().then((value) => {
      setProfile(value);
      const next = formFor(value);
      setForm(next);
      setBaseline(next);
    }).catch(() => setLoadError(true));
  }, []);
  const loadOptions = useCallback(() => {
    setOptionsError(false);
    void getIndependentProfileOptions().then(setOptions).catch(() => setOptionsError(true));
  }, []);
  useEffect(() => { loadProfile(); loadOptions(); }, [loadOptions, loadProfile]);

  const dirty = Boolean(form && baseline && JSON.stringify(form) !== JSON.stringify(baseline));
  const localErrors = useMemo<FieldErrors>(() => {
    if (!form) return {};
    const errors: FieldErrors = {};
    if (!form.name.trim()) errors.name = 'Full Name is required.';
    if (form.headline.length > 255) errors.headline = 'Professional Title must be 255 characters or fewer.';
    if (form.location.length > 255) errors.location = 'Location must be 255 characters or fewer.';
    if (form.bio.length > 5000) errors.bio = 'Professional Biography must be 5000 characters or fewer.';
    if (form.yearsOfExperience !== '' && (!/^\d+$/.test(form.yearsOfExperience) || Number(form.yearsOfExperience) > 80)) errors.yearsOfExperience = 'Years of Experience must be between 0 and 80.';
    return errors;
  }, [form]);
  const invalid = Object.keys(localErrors).length > 0;
  const update = <K extends keyof FormState>(key: K, value: FormState[K]) => { setNotice(''); setSubmitError(''); setFieldErrors({}); setForm((current) => current ? { ...current, [key]: value } : current); };

  const save = async () => {
    if (!form || !dirty || invalid || saving) return;
    const payload: IndependentEngineerProfileUpdateInput = {};
    if (form.name !== baseline?.name) payload.name = form.name;
    if (form.headline !== baseline?.headline) payload.headline = form.headline.trim() || null;
    if (form.categoryId !== baseline?.categoryId) payload.category_id = form.categoryId ? Number(form.categoryId) : null;
    if (form.location !== baseline?.location) payload.location = form.location.trim() || null;
    if (form.yearsOfExperience !== baseline?.yearsOfExperience) payload.years_of_experience = form.yearsOfExperience === '' ? null : Number(form.yearsOfExperience);
    if (form.availability !== baseline?.availability) payload.availability = form.availability;
    if (form.bio !== baseline?.bio) payload.bio = form.bio.trim() || null;
    setSaving(true); setNotice(''); setSubmitError(''); setFieldErrors({});
    try {
      const saved = await updateIndependentProfile(payload);
      const next = formFor(saved);
      setProfile(saved); setForm(next); setBaseline(next); setNotice('Professional profile updated successfully.');
    } catch (error) {
      const apiError = error instanceof OfficeApiError ? error : undefined;
      const map: FieldErrors = {};
      const keys: Record<string, keyof FormState> = { name: 'name', headline: 'headline', category_id: 'categoryId', location: 'location', years_of_experience: 'yearsOfExperience', availability: 'availability', bio: 'bio' };
      Object.entries(apiError?.errors ?? {}).forEach(([key, messages]) => { if (keys[key]) map[keys[key]] = messages[0] ?? 'Please check this field.'; });
      setFieldErrors(map); setSubmitError('Unable to update professional profile.');
    } finally { setSaving(false); }
  };

  if (!profile || !form) return loadError ? <section className={card}><h1 className="text-xl font-bold text-[#10243e] dark:text-white">Unable to load professional profile.</h1><button type="button" onClick={loadProfile} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#10243e] px-4 py-2.5 text-sm font-semibold text-white"><RefreshCw size={16} />Retry</button></section> : <ProfileSkeleton />;

  const firstTime = !profile.professional.headline && !profile.professional.bio && !profile.professional.specialization && !profile.professional.location;
  const specializationName = profile.professional.specialization?.name ?? 'Specialization not set';
  return <div className="space-y-6"><header><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#a87609]">Engineer Workspace</p><h1 className="mt-1 text-3xl font-bold text-[#10243e] dark:text-white">Professional Profile</h1><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Manage the professional information clients see when discovering your services.</p></header>
    {firstTime && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">Build your professional profile so clients can understand your expertise.</p>}
    {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">{notice}</p>}
    <section className={`${card} overflow-hidden bg-gradient-to-br from-[#10243e] to-[#294a70] text-white dark:from-slate-900 dark:to-slate-800`}><div className="flex flex-col gap-5 sm:flex-row sm:items-center"><div aria-hidden="true" className="grid size-20 shrink-0 place-items-center rounded-full bg-[#ffd36a] text-2xl font-bold text-[#10243e]">{initialsFor(profile.account.name)}</div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-2xl font-bold">{profile.account.name}</h2>{profile.verification.verified && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800"><ShieldCheck size={14} />Verified Engineer</span>}</div><p className="mt-1 text-slate-200">{profile.professional.headline ?? specializationName}</p><div className="mt-3 flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-white/15 px-2.5 py-1">{specializationName}</span>{profile.professional.location && <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1"><MapPin size={13} />{profile.professional.location}</span>}<span className="rounded-full bg-white/15 px-2.5 py-1">{availabilityLabel[profile.professional.availability]}</span></div></div></div></section>
    <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]"><form onSubmit={(event) => { event.preventDefault(); void save(); }} className={`${card} space-y-5`} noValidate><div><h2 className="text-lg font-bold text-[#10243e] dark:text-white">Professional Information</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Professional information saved here is used in BONYAN’s client-facing engineer marketplace.</p></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Full Name" error={fieldErrors.name ?? localErrors.name}><input aria-label="Full Name" value={form.name} onChange={(event) => update('name', event.target.value)} className={input} autoComplete="name" /></Field><Field label="Professional Title" error={fieldErrors.headline ?? localErrors.headline}><input aria-label="Professional Title" value={form.headline} onChange={(event) => update('headline', event.target.value)} className={input} maxLength={255} placeholder="e.g. Structural Engineer" /></Field><Field label="Specialization" error={fieldErrors.categoryId}>{optionsError ? <div><p className="mt-2 text-sm text-rose-700 dark:text-rose-300">Unable to load specialization options.</p><button type="button" aria-label="Retry specialization options" onClick={loadOptions} className="mt-2 text-sm font-semibold text-[#9b7007]">Retry options</button></div> : <select aria-label="Specialization" value={form.categoryId} onChange={(event) => update('categoryId', event.target.value)} disabled={!options} className={input}><option value="">Select specialization</option>{options?.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>}</Field><Field label="Location" error={fieldErrors.location ?? localErrors.location}><input aria-label="Location" value={form.location} onChange={(event) => update('location', event.target.value)} className={input} maxLength={255} placeholder="e.g. Algiers" /></Field></div><Field label="Professional Biography" error={fieldErrors.bio ?? localErrors.bio} description={`${form.bio.length}/5000 characters. Plain text only.`}><textarea aria-label="Professional Biography" value={form.bio} onChange={(event) => update('bio', event.target.value)} className={`${input} min-h-36 resize-y`} maxLength={5000} /></Field><section className="border-t border-slate-200 pt-5 dark:border-slate-800"><h2 className="text-lg font-bold text-[#10243e] dark:text-white">Availability & Experience</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Keep this information current so clients can better understand your availability and experience.</p><div className="mt-4 grid gap-4 sm:grid-cols-2"><Field label="Availability" error={fieldErrors.availability}><select aria-label="Availability" value={form.availability} onChange={(event) => update('availability', event.target.value as IndependentEngineerAvailability)} className={input}>{(options?.availability ?? [form.availability]).map((value) => <option key={value} value={value}>{availabilityLabel[value]}</option>)}</select></Field><Field label="Years of Experience" error={fieldErrors.yearsOfExperience ?? localErrors.yearsOfExperience}><input aria-label="Years of Experience" value={form.yearsOfExperience} onChange={(event) => update('yearsOfExperience', event.target.value)} className={input} type="number" min="0" max="80" inputMode="numeric" /></Field></div></section>{submitError && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-200">{submitError}</p>}<button type="submit" disabled={!dirty || invalid || saving || optionsError} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#10243e] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"><Save size={16} />{saving ? 'Saving...' : 'Save Changes'}</button></form>
      <aside className="space-y-6"><ProfileMediaEditor kind="engineer" media={profile.media ?? {photo:null,cover:null}} onChange={() => { void getIndependentProfile().then(setProfile).catch(() => setSubmitError('Unable to refresh profile information.')); }}/>{profile.completeness && <section className={card}><h2 className="font-bold text-[#10243e] dark:text-white">Profile completeness: {profile.completeness.percentage}%</h2><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Based on saved profile information; this does not affect verification.</p>{profile.completeness.missing.length > 0 && <ul className="mt-3 list-inside list-disc text-sm text-slate-600 dark:text-slate-300">{profile.completeness.missing.map(item => <li key={item}>{item === 'Profile photo' || item === 'Cover image' ? <a className="underline" href={item === 'Profile photo' ? '#profile-media-photo' : '#profile-media-cover'}>{item}</a> : item === 'Public portfolio' ? <Link className="underline" to="/engineer/independent/portfolio">{item}</Link> : item}</li>)}</ul>}{profile.public_profile_url && <Link className="mt-4 inline-block text-sm font-semibold text-[#9b7007] underline" to={profile.public_profile_url}>Preview Public Profile</Link>}</section>}<section className={card}><div className="flex items-center gap-2"><ShieldCheck className="text-[#b4872c]" /><h2 className="font-bold text-[#10243e] dark:text-white">Verification</h2></div><p className="mt-4 text-sm font-semibold text-[#10243e] dark:text-white">{verificationLabel(profile)}</p><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{profile.verification.verified ? 'Your professional profile is verified.' : profile.verification.can_submit_proposals ? 'Your profile can submit proposals.' : 'Proposal submission is unavailable until verification requirements are completed.'}</p></section><section className={card}><div className="flex items-center gap-2"><Star className="text-[#b4872c]" /><h2 className="font-bold text-[#10243e] dark:text-white">Ratings</h2></div>{profile.rating.count ? <><p className="mt-4 text-3xl font-bold text-[#10243e] dark:text-white">{profile.rating.average.toFixed(2)}</p><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{profile.rating.count} rating{profile.rating.count === 1 ? '' : 's'} received</p></> : <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">No ratings yet</p>}</section><section className={card}><div className="flex items-center gap-2"><BriefcaseBusiness className="text-[#b4872c]" /><h2 className="font-bold text-[#10243e] dark:text-white">Portfolio</h2></div><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Showcase completed work and professional experience.</p><Link to="/engineer/independent/portfolio" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#9b7007]">Manage Portfolio <Award size={16} /></Link></section></aside></div></div>;
};

const Field = ({ label, error, description, children }: { label: string; error?: string; description?: string; children: ReactNode }) => <div className="block text-sm font-medium text-slate-700 dark:text-slate-200"><span>{label}</span>{children}{description && <span className="mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400">{description}</span>}{error && <span role="alert" className="mt-1 block text-xs font-medium text-rose-700 dark:text-rose-300">{error}</span>}</div>;
