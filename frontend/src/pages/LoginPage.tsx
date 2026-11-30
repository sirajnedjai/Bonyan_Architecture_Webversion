import { type FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Input } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/context/auth-context';
import { dashboardRouteFor } from '@/lib/dashboard-route';
import type { AuthUser } from '@/types';

export const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    const formData = new FormData(event.currentTarget);
    let authenticatedUser: AuthUser;
    try {
      authenticatedUser = await login({
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
      });
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Unable to sign in. Please try again.');
      return;
    } finally {
      setLoading(false);
    }

    // Authentication has completed. Navigation is deliberately outside its
    // error handler so a future route or workspace-page failure cannot be
    // presented as a failed login.
    const requested = (location.state as { invitationReturn?: unknown } | null)?.invitationReturn;
    const destination = typeof requested === 'string' && /^\/engineer-invitations\/[A-Za-z0-9]+$/.test(requested) ? requested : dashboardRouteFor(authenticatedUser);
    if (!destination) {
      return;
    }

    setError('');
    navigate(destination, { replace: true });
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <Input name="email" label="Email" type="email" placeholder="you@example.com" required />
      <Input name="password" label="Password" type="password" placeholder="••••••••" required />
      {error ? <p className="text-sm text-danger">{error}</p> : null}
      <Button type="submit" fullWidth disabled={loading}>
        {loading ? 'Signing in...' : 'Login'}
      </Button>
      <div className="flex justify-between text-sm text-slate-500">
        <Link to={ROUTES.forgotPassword} className="hover:text-primary">
          Forgot password?
        </Link>
        <Link to={ROUTES.register} className="hover:text-primary">
          Create account
        </Link>
      </div>
    </form>
  );
};
