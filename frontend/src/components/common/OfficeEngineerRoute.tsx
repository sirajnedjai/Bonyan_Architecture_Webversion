import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/auth-context';
import { ROUTES } from '@/constants/routes';
import { dashboardRouteFor } from '@/lib/dashboard-route';

export const OfficeEngineerRoute = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <div className="grid min-h-screen place-items-center">Restoring your Office workspace…</div>;
  if (!isAuthenticated) return <Navigate to={ROUTES.login} state={{ from: location }} replace />;
  if (user?.role !== 'engineer') return <Navigate to={dashboardRouteFor(user) ?? ROUTES.login} replace />;
  if (user.engineer_workspace === 'independent') return <Navigate to={ROUTES.independentEngineerDashboard} replace />;
  if (user.engineer_workspace !== 'office') return <div className="grid min-h-screen place-items-center p-6 text-center">Your engineer workspace is still being configured. Please contact your Office administrator.</div>;
  return <Outlet />;
};
