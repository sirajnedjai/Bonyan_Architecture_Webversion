import { Link } from 'react-router-dom';
import { Button, Input } from '@/components/ui';
import { ROUTES } from '@/constants/routes';

export const ForgotPasswordPage = () => {
  return (
    <form className="space-y-4">
      <Input name="email" label="Email" type="email" placeholder="Enter your account email" required />
      <Button type="submit" fullWidth>
        Request reset link
      </Button>
      <div className="text-right text-sm text-slate-500">
        <Link to={ROUTES.login} className="hover:text-primary">
          Back to login
        </Link>
      </div>
    </form>
  );
};
