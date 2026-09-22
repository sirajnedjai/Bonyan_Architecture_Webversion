import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, Landmark, RefreshCw, Save, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui';
import { OfficeApiError } from '@/lib/office-api';
import {
  getOfficeSettings,
  getOfficeSettingsOptions,
  updateOfficeSettings,
  type OfficeCurrencyOption,
  type OfficeSettings,
  type OfficeSettingsOptions,
} from '@/lib/office-settings-api';

const fallbackSettings: OfficeSettings = {
  timezone: 'UTC',
  currency: 'DZD',
  currency_locked: false,
};

const officeTime = (timezone: string) => {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timezone,
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date());
  } catch {
    return 'Unavailable';
  }
};

export const OfficeSettingsPage = () => {
  const [settings, setSettings] = useState<OfficeSettings | null>(null);
  const [options, setOptions] = useState<OfficeSettingsOptions | null>(null);
  const [selectedTimezone, setSelectedTimezone] = useState('UTC');
  const [settingsError, setSettingsError] = useState(false);
  const [optionsError, setOptionsError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [fieldError, setFieldError] = useState('');

  const loadSettings = useCallback(async () => {
    setSettingsError(false);
    try {
      const response = await getOfficeSettings();
      const next = response.settings ?? fallbackSettings;
      setSettings(next);
      setSelectedTimezone(next.timezone || 'UTC');
    } catch {
      setSettingsError(true);
    }
  }, []);

  const loadOptions = useCallback(async () => {
    setOptionsError(false);
    try {
      setOptions(await getOfficeSettingsOptions());
    } catch {
      setOptionsError(true);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
    void loadOptions();
  }, [loadOptions, loadSettings]);

  useEffect(() => {
    if (!success) return;
    const timeout = window.setTimeout(() => setSuccess(''), 5000);

    return () => window.clearTimeout(timeout);
  }, [success]);

  const dirty = settings !== null && selectedTimezone !== settings.timezone;
  const currency: OfficeCurrencyOption = useMemo(
    () => options?.currencies.find((item) => item.value === settings?.currency)
      ?? { value: settings?.currency ?? 'DZD', label: 'Algerian Dinar', symbol: settings?.currency ?? 'DZD' },
    [options?.currencies, settings?.currency],
  );

  const save = async () => {
    if (!settings || !dirty || saving) return;
    setSaving(true);
    setSuccess('');
    setFieldError('');
    try {
      const response = await updateOfficeSettings({ timezone: selectedTimezone });
      setSettings(response.settings);
      setSelectedTimezone(response.settings.timezone);
      setSuccess(`Timezone updated to ${response.settings.timezone}.`);
    } catch (error) {
      if (error instanceof OfficeApiError && error.status === 422) {
        setFieldError('Select a valid timezone.');
      } else if (error instanceof OfficeApiError && error.status === 409) {
        setSuccess('');
        setFieldError('Currency cannot be changed for this office.');
        void loadSettings();
      } else {
        setFieldError('Unable to save Office Settings.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (settingsError) {
    return <LoadError retry={loadSettings} />;
  }

  if (!settings) {
    return <SettingsSkeleton />;
  }

  return <div className="mx-auto max-w-3xl space-y-6 pb-8">
    <header>
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">Office workspace</p>
      <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">Office Settings</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">Configure workspace preferences used across your office.</p>
    </header>

    {success ? <Status tone="success">{success}</Status> : null}
    {fieldError ? <Status tone="error">{fieldError}</Status> : null}

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
      <div className="flex gap-3"><Clock3 className="mt-0.5 shrink-0 text-[#b4872c]" aria-hidden="true" /><div><h2 className="text-xl font-bold text-[#14213d] dark:text-white">Regional Preferences</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Choose the timezone used when displaying and scheduling dates and times across your office workspace.</p></div></div>
      <div className="mt-6">
        <label htmlFor="office-timezone" className="block text-sm font-semibold text-slate-800 dark:text-slate-100">Timezone</label>
        {optionsError ? <OptionsError retry={loadOptions} /> : !options ? <div aria-label="Loading timezone options" className="mt-2 h-11 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" /> : <select id="office-timezone" aria-describedby="office-timezone-help" value={selectedTimezone} onChange={(event) => { setSelectedTimezone(event.target.value); setFieldError(''); setSuccess(''); }} className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-[#b4872c] focus:ring-2 focus:ring-[#b4872c]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
          {options.timezones.map((timezone) => <option key={timezone.value} value={timezone.value}>{timezone.label}</option>)}
        </select>}
        <p id="office-timezone-help" className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">Changing timezone affects how dates and times are displayed and scheduled. Existing Calendar events keep the same moment in time.</p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 dark:bg-slate-800 dark:text-slate-200"><Clock3 size={15} aria-hidden="true" />Current office time: <strong>{officeTime(selectedTimezone)}</strong></p>
      </div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
      <div className="flex gap-3"><Landmark className="mt-0.5 shrink-0 text-[#b4872c]" aria-hidden="true" /><div><h2 className="text-xl font-bold text-[#14213d] dark:text-white">Financial Preferences</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Currency used for Office project, contract, quotation, and financial displays.</p></div></div>
      <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800"><p className="text-sm font-medium text-slate-600 dark:text-slate-300">Currency</p><p className="mt-1 text-lg font-bold text-[#14213d] dark:text-white">{currency.label} ({currency.value})</p><p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{settings.currency_locked ? 'Currency cannot be changed after financial activity has been recorded for this office.' : 'BONYAN V1 currently supports DZD only.'}</p><span className={`mt-3 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${settings.currency_locked ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}>{settings.currency_locked ? 'Currency locked' : 'Fixed for BONYAN V1'}</span></div>
    </section>

    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><p className="text-sm text-slate-500 dark:text-slate-400">Updated preferences apply the next time each workspace section refreshes.</p><Button type="button" onClick={() => void save()} disabled={!dirty || saving || optionsError || !options} fullWidth className="sm:w-auto"><Save size={16} aria-hidden="true" />{saving ? 'Saving...' : 'Save Changes'}</Button></div>
  </div>;
};

const Status = ({ children, tone }: { children: string; tone: 'success' | 'error' }) => <div role={tone === 'error' ? 'alert' : 'status'} className={`flex items-center gap-2 rounded-xl border p-4 text-sm ${tone === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100' : 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100'}`}>{tone === 'success' ? <CheckCircle2 size={18} aria-hidden="true" /> : <TriangleAlert size={18} aria-hidden="true" />}{children}</div>;
const LoadError = ({ retry }: { retry: () => Promise<void> }) => <section role="alert" className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100"><h1 className="font-bold">Unable to load Office Settings.</h1><p className="mt-1 text-sm">Please try again.</p><Button className="mt-4" variant="outline" onClick={() => void retry()}><RefreshCw size={16} aria-hidden="true" />Retry</Button></section>;
const OptionsError = ({ retry }: { retry: () => Promise<void> }) => <div role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100"><p className="font-semibold">Unable to load timezone options.</p><p className="mt-1">Retry before changing your timezone.</p><Button className="mt-3" size="sm" variant="outline" onClick={() => void retry()}>Retry options</Button></div>;
const SettingsSkeleton = () => <div className="mx-auto max-w-3xl space-y-6"><div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />{Array.from({ length: 2 }).map((_, index) => <div key={index} className="h-56 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />)}</div>;
