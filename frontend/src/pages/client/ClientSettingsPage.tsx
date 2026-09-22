import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui';
import { ClientApiError } from '@/lib/client-api';
import { getClientSettings, updateClientSettings, type ClientSettings } from '@/lib/client-settings-api';

const localeOptions = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
];
const dateFormatOptions = [
  { value: 'Y-m-d', label: '2026-09-14 (YYYY-MM-DD)' },
  { value: 'd/m/Y', label: '14/09/2026 (DD/MM/YYYY)' },
  { value: 'm/d/Y', label: '09/14/2026 (MM/DD/YYYY)' },
];
const baseTimezones = [
  { value: 'UTC', label: 'UTC' },
  { value: 'Africa/Algiers', label: 'Africa/Algiers (UTC+1)' },
  { value: 'Europe/Paris', label: 'Europe/Paris' },
  { value: 'America/New_York', label: 'America/New_York' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai' },
];

const sameSettings = (left: ClientSettings, right: ClientSettings) =>
  left.locale === right.locale && left.timezone === right.timezone && left.date_format === right.date_format;

export const ClientSettingsPage = () => {
  const [settings, setSettings] = useState<ClientSettings>();
  const [form, setForm] = useState<ClientSettings>();
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoadError(false);
    try {
      const response = await getClientSettings();
      setSettings(response.settings);
      setForm(response.settings);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const timezoneOptions = useMemo(() => {
    if (!form || baseTimezones.some((option) => option.value === form.timezone)) return baseTimezones;
    return [{ value: form.timezone, label: form.timezone }, ...baseTimezones];
  }, [form]);
  const dirty = Boolean(settings && form && !sameSettings(settings, form));

  const update = <Key extends keyof ClientSettings>(key: Key, value: ClientSettings[Key]) => {
    setForm((current) => current ? { ...current, [key]: value } : current);
    setSaveError('');
    setSuccess('');
  };

  const save = async () => {
    if (!form || !dirty || saving) return;
    setSaving(true);
    setSaveError('');
    setSuccess('');
    try {
      const response = await updateClientSettings({ locale: form.locale, timezone: form.timezone, date_format: form.date_format });
      setSettings(response.settings);
      setForm(response.settings);
      setSuccess('Settings saved.');
    } catch (error) {
      setSaveError(error instanceof ClientApiError && error.status === 422
        ? 'Some settings could not be saved. Please review your selections.'
        : 'Unable to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <section role="alert" className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-white p-6"><h1 className="text-xl font-bold text-[#10243e]">Unable to load Client Settings.</h1><p className="mt-2 text-sm text-slate-600">Please try again.</p><Button className="mt-4" onClick={() => void load()}>Retry</Button></section>;
  if (!form) return <div aria-label="Loading Client Settings" className="mx-auto max-w-3xl space-y-5 animate-pulse"><div className="h-28 rounded-2xl bg-slate-200" /><div className="h-72 rounded-2xl bg-slate-200" /></div>;

  return <div className="mx-auto max-w-3xl space-y-6 pb-8"><header className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><p className="text-sm font-semibold uppercase tracking-[.16em] text-[#a87609]">Client workspace</p><h1 className="mt-2 text-3xl font-bold text-[#10243e]">Settings</h1><p className="mt-2 text-sm text-slate-600">Manage the regional preferences saved for your Client workspace.</p></header><section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-xl font-bold text-[#10243e]">Regional preferences</h2><p className="mt-2 text-sm text-slate-600">Profile details, email, password, and account security are managed separately in Profile and Security.</p><div className="mt-6 grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold text-[#10243e]">Language<select aria-label="Language" value={form.locale} onChange={(event) => update('locale', event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value={form.locale}>{localeOptions.find((option) => option.value === form.locale)?.label ?? form.locale}</option>{localeOptions.filter((option) => option.value !== form.locale).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><label className="grid gap-2 text-sm font-semibold text-[#10243e]">Timezone<select aria-label="Timezone" value={form.timezone} onChange={(event) => update('timezone', event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal">{timezoneOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label><label className="grid gap-2 text-sm font-semibold text-[#10243e]">Date format<select aria-label="Date format" value={form.date_format} onChange={(event) => update('date_format', event.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal"><option value={form.date_format}>{dateFormatOptions.find((option) => option.value === form.date_format)?.label ?? form.date_format}</option>{dateFormatOptions.filter((option) => option.value !== form.date_format).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></div></section>{saveError ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{saveError}</p> : null}{success ? <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{success}</p> : null}<Button onClick={() => void save()} disabled={!dirty || saving}>{saving ? 'Saving…' : 'Save Changes'}</Button></div>;
};
