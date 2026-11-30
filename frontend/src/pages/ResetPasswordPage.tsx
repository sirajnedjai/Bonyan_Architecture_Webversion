import { useRef, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button, Input } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { resetPassword } from '@/lib/password-recovery-api';

export const ResetPasswordPage = () => {
  const { token = '' } = useParams();
  const [params] = useSearchParams();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;
    if (!token || password !== confirmation) { setError('Check your reset link and password confirmation.'); return; }
    submitting.current = true; setPending(true); setError('');
    try { await resetPassword(token, email.trim(), password, confirmation); setSuccess(true); setPassword(''); setConfirmation(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Unable to reset your password. Please try again.'); }
    finally { submitting.current = false; setPending(false); }
  };
  if (success) return <div role="status">Your password has been reset. <Link to={ROUTES.login}>Sign in</Link></div>;
  return <form className="space-y-4" onSubmit={submit}>
    <Input name="email" type="email" label="Email" value={email} onChange={(event) => setEmail(event.target.value)} required />
    <Input name="password" type="password" label="New password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} />
    <p className="text-sm text-slate-500">Use at least 8 characters including uppercase, lowercase and a number.</p>
    <Input name="password_confirmation" type="password" label="Confirm password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required />
    {error && <p role="alert">{error}</p>}
    <Button type="submit" fullWidth disabled={pending}>{pending ? 'Resetting…' : 'Reset password'}</Button>
    <Link to={ROUTES.forgotPassword}>Request a new reset link</Link>
  </form>;
};
