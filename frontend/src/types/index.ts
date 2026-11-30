export type UserRole = 'client' | 'office' | 'engineer' | 'admin';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  engineer_workspace?: 'office' | 'independent' | 'unresolved';
  has_personal_workspace?: boolean;
}

export interface NavItem {
  label: string;
  href: string;
}

export interface MetricCard {
  label: string;
  value: string;
  helper: string;
}
