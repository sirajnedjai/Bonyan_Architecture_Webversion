import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { dashboardRouteFor } from '@/lib/dashboard-route';
import { Button, Input } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/context/auth-context';
import {
  acceptEngineerInvitation,
  acceptReceivedEngineerInvitation,
  getReceivedEngineerInvitation,
  EngineerInvitationApiError,
  getEngineerInvitation,
  type EngineerInvitationSetup,
} from '@/lib/engineer-invitation-api';

type State = 'loading' | 'ready' | 'invalid' | 'expired' | 'used' | 'success' | 'refresh_failed' | 'error';

const messageFor = (state: State) => {
  if (state === 'invalid') return ['Invitation not found', 'This invitation link is not valid.'];
  if (state === 'expired') return ['This invitation is no longer valid', 'Ask the office administrator for a new invitation.'];
  if (state === 'used') return ['This invitation has already been used', 'Your account may already be active.'];
  return ['We could not load this invitation', 'Please try again shortly.'];
};

const stateForError = (error: unknown): State => {
  if (!(error instanceof EngineerInvitationApiError)) return 'error';
  if (error.status === 404) return 'invalid';
  if (error.status === 410) return 'expired';
  if (error.status === 409) return 'used';
  return 'error';
};

export const EngineerInvitationSetupPage = () => {
  const { token = '', invitationId } = useParams();
  const { isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState<State>('loading');
  const [invitation, setInvitation] = useState<EngineerInvitationSetup | null>(null);
  const [acknowledged, setAcknowledged] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setState('loading');
    setInvitation(null);

    (invitationId ? getReceivedEngineerInvitation(invitationId) : getEngineerInvitation(token))
      .then((nextInvitation) => {
        if (!active) return;
        setInvitation(nextInvitation);
        setState('ready');
      })
      .catch((error: unknown) => {
        if (active) setState(stateForError(error));
      });

    return () => { active = false; };
  }, [token, invitationId]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (invitation?.requires_account_setup !== false && !password) nextErrors.password = 'Password is required.';
    if (invitation?.requires_account_setup !== false && password !== confirmation) nextErrors.password_confirmation = 'Passwords do not match.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      if (invitationId) await acceptReceivedEngineerInvitation(invitationId, acknowledged);
      else await acceptEngineerInvitation(token, password, confirmation, acknowledged);
      setPassword('');
      setConfirmation('');
      if (invitation?.requires_account_setup === false) { try { const refreshedUser = await refreshUser(); const route = dashboardRouteFor(refreshedUser); if (!route) { setState('refresh_failed'); return; } navigate(route); } catch { setState('refresh_failed'); } } else setState('success');
    } catch (error) {
      if (error instanceof EngineerInvitationApiError) {
        if ([404, 409, 410].includes(error.status)) {
          setState(stateForError(error));
        } else if (error.status === 422) {
          setErrors(Object.fromEntries(Object.entries(error.errors ?? {}).map(([key, values]) => [key, values[0] ?? 'Please review this field.'])));
        } else {
          setErrors({ form: 'We could not activate your account. Please try again.' });
        }
      } else {
        setErrors({ form: 'We could not activate your account. Please try again.' });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const card = 'w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900 sm:p-8';

  if (state === 'loading') return <main className="grid min-h-screen place-items-center bg-slate-50 px-4 dark:bg-slate-950"><div className={card} role="status">Loading your invitation…</div></main>;
  if (state === 'success') return <main className="grid min-h-screen place-items-center bg-slate-50 px-4 dark:bg-slate-950"><section className={card}><Brand /><h1 className="mt-6 text-2xl font-bold text-text dark:text-white">Account activated</h1><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">Your Engineer account has been activated successfully. Sign in with the email and password you just created.</p><Link to={ROUTES.login} className="mt-6 inline-flex rounded-xl bg-secondary px-5 py-3 text-sm font-semibold text-secondary-foreground">Go to Login</Link></section></main>;
  if (state !== 'ready' || !invitation) { const [title, body] = messageFor(state); return <main className="grid min-h-screen place-items-center bg-slate-50 px-4 dark:bg-slate-950"><section className={card}><Brand /><h1 className="mt-6 text-2xl font-bold text-text dark:text-white">{title}</h1><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-300">{body}</p><Link to={ROUTES.login} className="mt-6 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white">Go to Login</Link></section></main>; }

  return <main className="grid min-h-screen place-items-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 px-4 py-8 dark:from-slate-950 dark:via-slate-900 dark:to-primary/20"><section className={card}><Brand /><h1 className="mt-5 text-2xl font-bold text-text dark:text-white">{invitation.requires_account_setup !== false ? "Complete your Engineer Account" : "Join your BONYAN office"}</h1><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">You’ve been invited to join <strong>{invitation.office_name}</strong> on BONYAN.</p>{!invitation.requires_account_setup && !isAuthenticated ? <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm">Sign in to your BONYAN account to accept this invitation.</p> : null}{!invitation.requires_account_setup && isAuthenticated && !invitation.can_accept_as_current_user ? <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm">This invitation belongs to another BONYAN account.</p> : null}<dl className="mt-6 grid gap-3 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800/60"><Info label="Name" value={invitation.name} /><Info label="Email" value={invitation.email} /><Info label="Office" value={invitation.office_name} /><Info label="Specialization" value={invitation.specialization ?? 'Not specified'} />{invitation.phone ? <Info label="Phone" value={invitation.phone} /> : null}</dl>{invitation.requires_account_setup !== false ? <form className="mt-6 space-y-4" onSubmit={submit}><Input label="Create Password" name="password" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} error={errors.password} required /><Input label="Confirm Password" name="password_confirmation" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} error={errors.password_confirmation} required /><p className="text-xs">Use at least 8 characters with uppercase, lowercase, and a number.</p>{errors.form ? <p role="alert">{errors.form}</p> : null}<Button type="submit" fullWidth disabled={submitting}>{submitting ? "Activating Account…" : "Activate Account"}</Button></form> : <form className="mt-6 space-y-4" onSubmit={submit}><p className="text-sm">This invitation is linked to an existing BONYAN engineer account.</p>{invitation.requires_policy_acknowledgement ? <><div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-800"><p>Joining {invitation.office_name} affiliates you with this office. Your existing independent work remains accessible, but new independent opportunities and proposals are restricted and your independent marketplace listing is suspended. Valid proposals submitted before joining may remain actionable and create continuing obligations.</p></div><label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} /><span>I acknowledge these membership conditions and the continuing obligations of eligible submitted proposals.</span></label></> : null}{errors.policy_acknowledged ? <p role="alert">{errors.policy_acknowledged}</p> : null}{errors.form ? <p role="alert">{errors.form}</p> : null}<Button type="submit" fullWidth disabled={submitting || !isAuthenticated || invitation.can_accept_as_current_user === false || (Boolean(invitation.requires_policy_acknowledgement) && !acknowledged)}>{submitting ? "Accepting…" : "Accept Invitation"}</Button></form>}<Link to={ROUTES.login} state={{ invitationReturn: `/engineer-invitations/${token}` }} className="mt-5 block text-center text-sm font-semibold text-primary hover:underline">Back to Login</Link></section></main>;
};

const Brand = () => <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">BONYAN</p>;
const Info = ({ label, value }: { label: string; value: string }) => <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt><dd className="mt-1 font-medium text-slate-800 dark:text-slate-100">{value}</dd></div>;
