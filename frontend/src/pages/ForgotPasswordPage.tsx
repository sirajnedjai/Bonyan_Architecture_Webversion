import { Link } from 'react-router-dom';
import { Button, Input } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useRef, useState, type FormEvent } from 'react';
import { requestPasswordReset } from '@/lib/password-recovery-api';

export const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const submitting = useRef(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true; setPending(true); setMessage(''); setError('');
    try { await requestPasswordReset(email.trim()); setMessage('If an account exists for this email, a reset link will be sent.'); }
    catch { setError('Unable to request a reset link. Please try again.'); }
    finally { submitting.current = false; setPending(false); }
  };
  return (
    <form className="space-y-4" onSubmit={submit}>
      <Input name="email" label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Enter your account email" required />
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      <Button type="submit" fullWidth disabled={pending}>
        {pending ? 'Sending…' : 'Request reset link'}
      </Button>
      <div className="text-right text-sm text-slate-500">
        <Link to={ROUTES.login} className="hover:text-primary">
          Back to login
        </Link>
      </div>
    </form>
  );
};
