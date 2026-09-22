import { Outlet, NavLink } from 'react-router-dom';
import { BarChart3, Bell, BriefcaseBusiness, Building2, CalendarDays, FileText, Landmark, MessageSquare, Settings, ShieldCheck, Users, UserRoundCog } from 'lucide-react';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/context/auth-context';
import { Avatar } from '@/components/ui';
import { cn } from '@/utils/cn';
import { LogoutAction } from '@/components/common/LogoutAction';

const navigation = [
  ['Dashboard', ROUTES.officeDashboard, Building2], ['Office Profile', ROUTES.officeProfile, Building2], ['Verification', ROUTES.officeVerification, ShieldCheck], ['Engineers', ROUTES.officeEngineers, Users], ['Projects', ROUTES.officeProjects, BriefcaseBusiness], ['Project Requests', ROUTES.officeRequests, FileText], ['Clients', ROUTES.officeClients, Users], ['Calendar', ROUTES.officeCalendar, CalendarDays], ['Messages', ROUTES.officeMessages, MessageSquare], ['Notifications', ROUTES.officeNotifications, Bell], ['Documents', ROUTES.officeDocuments, FileText], ['Financial', ROUTES.officeFinancial, Landmark], ['Analytics', ROUTES.officeAnalytics, BarChart3], ['Roles & Permissions', ROUTES.officeTeamRoles, UserRoundCog], ['Security', ROUTES.officeSecurity, ShieldCheck], ['Settings', ROUTES.officeSettings, Settings],
] as const;

export const OfficeLayout = () => {
  const { user } = useAuth();
  return <div className="min-h-screen bg-[#f7f8fa] lg:grid lg:grid-cols-[304px_minmax(0,1fr)]">
    <aside className="flex min-h-screen flex-col bg-[#10243e] px-5 py-7 text-slate-300"><div className="mb-9 flex items-center gap-3 px-2"><div className="grid h-11 w-11 place-items-center rounded-lg bg-[#ffd36a] text-lg font-black text-[#10243e]">B</div><div><p className="font-bold tracking-[.08em] text-white">BONYAN</p><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Engineering Office</p></div></div><nav className="grid grid-cols-2 gap-1 lg:grid-cols-1">{navigation.map(([label, to, Icon]) => <NavLink key={to} to={to} className={({isActive}) => cn('flex items-center gap-3 rounded-lg border-l-4 border-transparent px-4 py-3 text-sm font-medium transition hover:bg-white/10', isActive && 'border-[#ffd36a] bg-[#07182d] text-[#ffd36a]')}><Icon className="h-[19px] w-[19px]" />{label}</NavLink>)}</nav><div className="mt-auto border-t border-white/10 pt-3"><LogoutAction /></div></aside>
    <main className="min-w-0"><header className="flex min-h-[84px] items-center justify-end border-b border-slate-200 bg-white px-5 md:px-8"><div className="flex items-center gap-3"><Avatar name={user?.name ?? 'Office'} /><div className="hidden text-right text-sm sm:block"><p className="font-semibold text-[#10243e]">{user?.name}</p><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Office Admin</p></div></div></header><section className="mx-auto max-w-[1540px] p-5 md:p-8"><Outlet /></section></main>
  </div>;
};
