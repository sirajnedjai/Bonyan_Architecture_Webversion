import { Navigate, Outlet } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/context/auth-context';
import { dashboardRouteFor } from '@/lib/dashboard-route';

export const OfficeRoute = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  if (isLoading) return <div className="grid min-h-screen place-items-center">Restoring your session…</div>;
  if (!isAuthenticated) return <Navigate to={ROUTES.login} replace />;
  return user?.role === 'office' ? <Outlet /> : <Navigate to={dashboardRouteFor(user) ?? ROUTES.login} replace />;
};
