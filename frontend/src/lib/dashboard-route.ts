import type { AuthUser } from '@/types';
import { ROUTES } from '@/constants/routes';

export const dashboardRouteFor = (user: AuthUser | null | undefined): string | null => {
  if (!user) return null;
  if (user.role === 'admin') return ROUTES.adminDashboard;
  if (user.role === 'office') return ROUTES.officeDashboard;
  if (user.role === 'client') return ROUTES.clientDashboard;
  if (user.role !== 'engineer') return null;
  if (user.engineer_workspace === 'office') return ROUTES.officeEngineerDashboard;
  if (user.engineer_workspace === 'independent') return ROUTES.independentEngineerDashboard;
  return null;
};

export const publicDashboardRouteFor = (user: AuthUser | null | undefined): string | null => {
  if (!user) return null;
  if (user.role === 'client') return '/client/dashboard';
  return dashboardRouteFor(user);
};
