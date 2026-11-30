import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/auth-context';
import { ROUTES } from '@/constants/routes';
import { dashboardRouteFor } from '@/lib/dashboard-route';

export const IndependentEngineerRoute = () => {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <div className="grid min-h-screen place-items-center">Restoring your workspace…</div>;
  if (!isAuthenticated) return <Navigate to={ROUTES.login} replace />;
  if (user?.role !== 'engineer') return <Navigate to={dashboardRouteFor(user) ?? ROUTES.login} replace />;
  if (user.engineer_workspace === 'office' && !user.has_personal_workspace) return <Navigate to={ROUTES.officeEngineerDashboard} replace />;
  if (user.engineer_workspace !== 'independent' && !user.has_personal_workspace) return <div className="grid min-h-screen place-items-center p-6">Your engineer profile needs onboarding before a workspace can be opened.</div>;
  return <Outlet />;
};
