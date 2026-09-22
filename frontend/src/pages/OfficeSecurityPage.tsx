import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  LogOut,
  Smartphone,
} from 'lucide-react';
import { Button, Modal } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import {
  formatCalendarDate as formatOfficeDate,
  formatCalendarTime as formatOfficeTime,
} from '@/lib/calendar-dates';
import { OfficeApiError } from '@/lib/office-api';
import {
  changeOfficePassword,
  getOfficeSecurity,
  revokeAllOtherOfficeSessions,
  revokeOfficeSession,
  type OfficePasswordChangeInput,
  type OfficeSecurityResponse,
  type OfficeSecuritySession,
} from '@/lib/office-security-api';
import { useNavigate } from 'react-router-dom';

const passwordRules = [
  ['At least 8 characters', (value: string) => value.length >= 8],
  ['At least one uppercase letter', (value: string) => /[A-Z]/.test(value)],
  ['At least one lowercase letter', (value: string) => /[a-z]/.test(value)],
  ['At least one number', (value: string) => /\d/.test(value)],
] as const;
const eventLabels: Record<string, string> = {
  password_changed: 'Password changed',
  session_revoked: 'Session signed out',
  other_sessions_revoked: 'Other sessions signed out',
};
const initialPassword: OfficePasswordChangeInput = {
  current_password: '',
  password: '',
  password_confirmation: '',
};
type SecurityAction =
  | { kind: 'current' }
  | { kind: 'one'; session: OfficeSecuritySession }
  | { kind: 'all' };
const dateTime = (value: string, timezone: string) =>
  `${formatOfficeDate(value, timezone)} · ${formatOfficeTime(value, timezone)}`;
const safeError = (error: unknown, fallback: string) =>
  error instanceof OfficeApiError && error.status === 404
    ? 'This session is no longer active.'
    : fallback;

const PasswordField = ({
  label,
  name,
  value,
  onChange,
  error,
  autoComplete,
}: {
  label: string;
  name: keyof OfficePasswordChangeInput;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  autoComplete: string;
}) => {
  const [visible, setVisible] = useState(false);
  return (
    <label className="grid gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
      <span>{label}</span>
      <span className="relative">
        <input
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-12 text-sm text-slate-900 outline-none focus:border-[#b4872c] focus:ring-2 focus:ring-[#b4872c]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        />
        <button
          type="button"
          aria-label={visible ? 'Hide password' : 'Show password'}
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-500 hover:text-[#10243e] dark:hover:text-white"
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
      {error ? (
        <span
          role="alert"
          className="text-xs font-medium text-red-700 dark:text-red-300"
        >
          {error}
        </span>
      ) : null}
    </label>
  );
};

export const OfficeSecurityPage = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<OfficeSecurityResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [password, setPassword] = useState(initialPassword);
  const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>(
    {},
  );
  const [submittingPassword, setSubmittingPassword] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeError, setNoticeError] = useState(false);
  const [action, setAction] = useState<SecurityAction | null>(null);
  const [acting, setActing] = useState(false);

  const load = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      setLoadError(false);
      try {
        setData(await getOfficeSecurity(targetPage));
      } catch {
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    },
    [page],
  );
  useEffect(() => {
    void load(page);
  }, [load, page]);
  const otherSessions = useMemo(
    () => data?.sessions.filter((session) => !session.current) ?? [],
    [data],
  );

  const submitPassword = async (event: FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    if (password.password !== password.password_confirmation)
      errors.password_confirmation = 'Passwords do not match.';
    if (!passwordRules.every(([, test]) => test(password.password)))
      errors.password = 'Use all listed password requirements.';
    if (Object.keys(errors).length) {
      setPasswordErrors(errors);
      return;
    }
    setSubmittingPassword(true);
    setPasswordErrors({});
    setNotice('');
    setNoticeError(false);
    try {
      const result = await changeOfficePassword(password);
      setPassword(initialPassword);
      setNotice(
        result.other_sessions_revoked
          ? `Password updated successfully. Signed out ${result.other_sessions_revoked} other session${result.other_sessions_revoked === 1 ? '' : 's'}.`
          : 'Password updated successfully.',
      );
      await load(1);
      setPage(1);
    } catch (error) {
      setNoticeError(true);
      const api = error instanceof OfficeApiError ? error : null;
      setPasswordErrors({
        current_password: api?.errors?.current_password?.[0]
          ? 'Current password is incorrect.'
          : '',
        password: api?.errors?.password?.[0]
          ? 'Use all listed password requirements.'
          : '',
        form:
          api?.status === 422
            ? 'Please review the highlighted fields.'
            : 'Unable to update password.',
      });
    } finally {
      setSubmittingPassword(false);
    }
  };

  const confirmAction = async () => {
    if (!action) return;
    setActing(true);
    setNotice('');
    setNoticeError(false);
    try {
      if (action.kind === 'current') {
        await logout();
        navigate('/', { replace: true });
        return;
      }
      if (action.kind === 'one') {
        await revokeOfficeSession(action.session.id);
        setNotice('Session signed out.');
      } else {
        const result = await revokeAllOtherOfficeSessions();
        setNotice(
          result.sessions_revoked
            ? `All other sessions have been signed out (${result.sessions_revoked}).`
            : 'All other sessions have been signed out.',
        );
      }
      setAction(null);
      await load(1);
      setPage(1);
    } catch (error) {
      if (
        action.kind !== 'current' &&
        error instanceof OfficeApiError &&
        error.status === 422
      ) {
        setNoticeError(true);
        setNotice(
          'This session is your current device. Use Sign out to leave this device.',
        );
      } else {
        setNoticeError(true);
        setNotice(
          safeError(
            error,
            action.kind === 'current'
              ? 'Unable to sign out.'
              : 'Unable to sign out session.',
          ),
        );
      }
      setAction(null);
      if (action.kind !== 'current') await load(1);
    } finally {
      setActing(false);
    }
  };

  if (loading && !data) return <SecuritySkeleton />;
  if (loadError && !data)
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
        <p className="font-semibold">Unable to load account security.</p>
        <Button
          className="mt-4"
          variant="outline"
          onClick={() => void load(page)}
        >
          Retry
        </Button>
      </div>
    );
  if (!data) return null;
  const { timezone, security_events: events } = data;
  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
          Office workspace
        </p>
        <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">
          Account Security
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Manage your password, active sessions, and recent account security
          activity.
        </p>
      </header>
      {notice ? (
        <p
          role={noticeError ? 'alert' : 'status'}
          className={`rounded-xl border p-4 text-sm font-medium ${noticeError ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100' : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100'}`}
        >
          {notice}
        </p>
      ) : null}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
        <div className="flex items-start gap-3">
          <KeyRound className="mt-0.5 text-[#b4872c]" size={20} />
          <div>
            <h2 className="text-xl font-bold text-[#14213d] dark:text-white">
              Change Password
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Use a unique password to protect your BONYAN account.
            </p>
          </div>
        </div>
        <form
          noValidate
          onSubmit={submitPassword}
          className="mt-6 grid gap-5 lg:grid-cols-3"
        >
          <PasswordField
            label="Current Password"
            name="current_password"
            value={password.current_password}
            onChange={(value) =>
              setPassword({ ...password, current_password: value })
            }
            error={passwordErrors.current_password}
            autoComplete="current-password"
          />
          <PasswordField
            label="New Password"
            name="password"
            value={password.password}
            onChange={(value) => setPassword({ ...password, password: value })}
            error={passwordErrors.password}
            autoComplete="new-password"
          />
          <PasswordField
            label="Confirm New Password"
            name="password_confirmation"
            value={password.password_confirmation}
            onChange={(value) =>
              setPassword({ ...password, password_confirmation: value })
            }
            error={passwordErrors.password_confirmation}
            autoComplete="new-password"
          />
          <div className="lg:col-span-2">
            <p className="text-sm font-semibold text-[#14213d] dark:text-white">
              Password requirements
            </p>
            <ul className="mt-2 grid gap-1 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
              {passwordRules.map(([label, test]) => (
                <li
                  key={label}
                  className={
                    password.password && test(password.password)
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : ''
                  }
                >
                  ✓ {label}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={submittingPassword} fullWidth>
              {submittingPassword ? 'Updating password…' : 'Update Password'}
            </Button>
          </div>
          {passwordErrors.form ? (
            <p
              role="alert"
              className="lg:col-span-3 text-sm text-red-700 dark:text-red-300"
            >
              {passwordErrors.form}
            </p>
          ) : null}
        </form>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#14213d] dark:text-white">
              Active Sessions
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Devices currently signed in to your BONYAN account.
            </p>
          </div>
          {otherSessions.length ? (
            <Button
              variant="outline"
              onClick={() => setAction({ kind: 'all' })}
              disabled={acting}
            >
              Sign out all other sessions
            </Button>
          ) : null}
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          Times shown in {timezone}
        </p>
        <div className="mt-5 grid gap-3">
          {data.sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              timezone={timezone}
              disabled={acting}
              onSignOut={() =>
                setAction(
                  session.current
                    ? { kind: 'current' }
                    : { kind: 'one', session },
                )
              }
            />
          ))}
        </div>
        {!otherSessions.length ? (
          <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            No other active sessions. Your current device is the only active
            session.
          </p>
        ) : null}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-6">
        <div>
          <h2 className="text-xl font-bold text-[#14213d] dark:text-white">
            Security Activity
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Recent password and session security actions for your account.
          </p>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Times shown in {timezone}
          </p>
        </div>
        {events.data.length ? (
          <div className="mt-5 grid gap-3">
            {events.data.map((item) => (
              <article
                key={item.id}
                className="grid gap-2 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-700 sm:grid-cols-[minmax(0,1fr)_auto]"
              >
                <div>
                  <p className="font-semibold text-[#14213d] dark:text-white">
                    {eventLabels[item.type] ?? 'Security activity'}
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">
                    {item.device.label} · {item.ip_address || 'Unknown IP'}
                    {item.details?.sessions_revoked
                      ? ` · ${item.details.sessions_revoked} session${item.details.sessions_revoked === 1 ? '' : 's'}`
                      : ''}
                  </p>
                </div>
                <time
                  className="text-slate-500 dark:text-slate-400"
                  dateTime={item.occurred_at}
                >
                  {dateTime(item.occurred_at, timezone)}
                </time>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            No security activity yet. Password changes and session sign-outs
            will appear here.
          </p>
        )}
        {events.pagination.last_page > 1 ? (
          <div className="mt-5 flex items-center justify-between gap-3">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Page {events.pagination.current_page} of{' '}
              {events.pagination.last_page}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={loading || page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={loading || page >= events.pagination.last_page}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </section>
      <ConfirmAction
        action={action}
        acting={acting}
        onClose={() => !acting && setAction(null)}
        onConfirm={() => void confirmAction()}
      />
    </div>
  );
};

const SessionCard = ({
  session,
  timezone,
  disabled,
  onSignOut,
}: {
  session: OfficeSecuritySession;
  timezone: string;
  disabled: boolean;
  onSignOut: () => void;
}) => {
  const DeviceIcon = /iPhone|iPad|Android/i.test(session.device.platform)
    ? Smartphone
    : Laptop;
  return (
    <article
      className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${session.current ? 'border-[#d8b45b] bg-amber-50/50 dark:border-[#b4872c] dark:bg-amber-950/20' : 'border-slate-200 dark:border-slate-700'}`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <DeviceIcon className="mt-0.5 shrink-0 text-[#b4872c]" size={21} />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-[#14213d] dark:text-white">
              {session.device.label}
            </h3>
            {session.current ? (
              <span className="rounded-full bg-[#10243e] px-2.5 py-1 text-xs font-semibold text-white dark:bg-[#d8b45b] dark:text-[#10243e]">
                Current session
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            IP address: {session.ip_address || 'Unknown IP'} · Last active:{' '}
            {dateTime(session.last_activity_at, timezone)}
          </p>
        </div>
      </div>
      <Button
        variant={session.current ? 'outline' : 'danger'}
        size="sm"
        onClick={onSignOut}
        disabled={disabled}
      >
        {session.current ? (
          <>
            <LogOut size={16} />
            Sign out
          </>
        ) : (
          'Sign out'
        )}
      </Button>
    </article>
  );
};

const ConfirmAction = ({
  action,
  acting,
  onClose,
  onConfirm,
}: {
  action: SecurityAction | null;
  acting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) => {
  if (!action) return null;
  const current = action.kind === 'current';
  const all = action.kind === 'all';
  const title = current
    ? 'Sign out of this device?'
    : all
      ? 'Sign out all other sessions?'
      : 'Sign out this session?';
  const description = current
    ? 'You will need to sign in again to continue using BONYAN on this device.'
    : all
      ? 'All other devices will be signed out of your BONYAN account. This device will remain signed in.'
      : `${action.session.device.label} will lose access to your BONYAN account.`;
  return (
    <Modal
      isOpen
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={acting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={acting}>
            {acting
              ? 'Signing out…'
              : all
                ? 'Sign Out Other Sessions'
                : 'Sign Out'}
          </Button>
        </div>
      }
    >
      <p className="text-sm text-slate-600 dark:text-slate-300">
        This action protects your account by ending the selected authenticated
        session{all ? 's' : ''}.
      </p>
    </Modal>
  );
};

const SecuritySkeleton = () => (
  <div aria-label="Loading account security" className="space-y-6">
    <div className="h-24 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
    <div className="h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
    <div className="h-64 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800" />
  </div>
);
