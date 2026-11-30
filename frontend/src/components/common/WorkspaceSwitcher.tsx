import { Link } from 'react-router-dom';
import { useAuth } from '@/context/auth-context';
import { ROUTES } from '@/constants/routes';

export const WorkspaceSwitcher = ({ current, noticeOnly = false }: { current: 'office' | 'personal'; noticeOnly?: boolean }) => {
  const { user } = useAuth();
  if (user?.engineer_workspace !== 'office' || !user.has_personal_workspace) return null;
  if (noticeOnly) return <p role="status" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">Personal workspace: you can continue existing independent work. New independent opportunities and proposals are unavailable while you belong to an office.</p>;
  return <div className="mb-3 text-sm"><span className="block px-3 py-1 text-slate-400">Switch workspace</span><Link className="block rounded-lg px-3 py-2 text-amber-300 hover:bg-white/10" to={current === 'office' ? ROUTES.independentEngineerDashboard : ROUTES.officeEngineerDashboard}>{current === 'office' ? 'Personal Workspace' : 'Engineering Office'}</Link></div>;
};
