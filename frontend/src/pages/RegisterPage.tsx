import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Input } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/context/auth-context';
import { dashboardRouteFor } from '@/lib/dashboard-route';
import type { UserRole } from '@/types';

interface RegistrationError extends Error {
  errors?: Record<string, string[]>;
}

export const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setErrors({});
    setSubmitError('');
    const formData = new FormData(event.currentTarget);
    try {
      const authenticatedUser = await register({
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        password: String(formData.get('password') ?? ''),
        password_confirmation: String(formData.get('password_confirmation') ?? ''),
        role: String(formData.get('role') ?? 'client') as UserRole,
      });
      const destination = dashboardRouteFor(authenticatedUser);
      if (!destination) {
        setSubmitError('Your account was created, but its workspace could not be resolved. Please contact support.');
        return;
      }
      navigate(destination, { replace: true });
    } catch (error) {
      const registrationError = error as RegistrationError;
      setErrors(registrationError.errors ?? {});
      setSubmitError(registrationError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <Input name="name" label="Full name" placeholder="Your full name" error={errors.name?.[0]} required />
      <Input name="email" label="Email" type="email" placeholder="you@example.com" error={errors.email?.[0]} required />
      <div className="space-y-2">
        <label htmlFor="registration-role" className="text-sm font-medium text-slate-700 dark:text-slate-200">Account type</label>
        <select
          id="registration-role"
          name="role"
          defaultValue="client"
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="client">Client</option>
          <option value="office">Engineering Office</option>
          <option value="engineer">Independent Engineer</option>
        </select>
      </div>
      <Input name="password" label="Password" type="password" placeholder="••••••••" error={errors.password?.[0]} required />
      <Input
        name="password_confirmation"
        label="Confirm password"
        type="password"
        placeholder="••••••••"
        error={errors.password_confirmation?.[0]}
        required
      />
      {submitError && !Object.keys(errors).length ? <p className="text-sm text-danger">{submitError}</p> : null}
      <Button type="submit" fullWidth disabled={loading}>
        {loading ? 'Creating account...' : 'Register'}
      </Button>
      <div className="text-right text-sm text-slate-500">
        <Link to={ROUTES.login} className="hover:text-primary">
          Already have an account?
        </Link>
      </div>
    </form>
  );
};
