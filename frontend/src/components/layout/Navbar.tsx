import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { publicNavigation } from '@/config/navigation';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/context/auth-context';
import { publicDashboardRouteFor } from '@/lib/dashboard-route';
import { Button } from '@/components/ui';
import { ThemeToggle } from '@/components/common';
import { cn } from '@/utils/cn';

export const Navbar = () => {
  const { isAuthenticated, user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const dashboardRoute = publicDashboardRouteFor(user) ?? ROUTES.login;
  const closeMenu = () => setIsOpen(false);
  const linkClass = ({ isActive }: { isActive: boolean }) => cn('text-sm font-medium text-slate-600 transition hover:text-primary dark:text-slate-300', isActive && 'text-primary');

  return <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
    <div className="container-shell flex min-h-20 items-center justify-between gap-4 py-3">
      <NavLink to={ROUTES.home} onClick={closeMenu} className="shrink-0 text-xl font-bold tracking-wide text-primary">BONYAN</NavLink>
      <nav aria-label="Primary navigation" className="hidden items-center gap-4 xl:flex">
        {publicNavigation.map((item) => <NavLink key={item.href} to={item.href} className={linkClass}>{item.label}</NavLink>)}
      </nav>
      <div className="hidden items-center gap-2 sm:flex">
        <ThemeToggle />
        {isAuthenticated ? <NavLink to={dashboardRoute}><Button size="sm">Dashboard</Button></NavLink> : <><NavLink to={ROUTES.login}><Button size="sm" variant="ghost">Login</Button></NavLink><NavLink to={ROUTES.register}><Button size="sm">Create Account</Button></NavLink></>}
      </div>
      <div className="flex items-center gap-2 sm:hidden"><ThemeToggle /><button type="button" aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={isOpen} onClick={() => setIsOpen((open) => !open)} className="grid size-10 place-items-center rounded-lg border border-slate-200 text-primary transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4a63f] dark:border-slate-700 dark:hover:bg-slate-800">{isOpen ? <X size={20} /> : <Menu size={20} />}</button></div>
    </div>
    {isOpen && <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg dark:border-slate-800 dark:bg-slate-950 xl:hidden"><nav aria-label="Mobile navigation" className="container-shell grid gap-1">{publicNavigation.map((item) => <NavLink key={item.href} to={item.href} onClick={closeMenu} className={({ isActive }) => cn('rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800', isActive && 'bg-[#fff8e8] text-primary dark:bg-slate-800')}>{item.label}</NavLink>)}<div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">{isAuthenticated ? <NavLink to={dashboardRoute} onClick={closeMenu} className="col-span-2"><Button fullWidth>Dashboard</Button></NavLink> : <><NavLink to={ROUTES.login} onClick={closeMenu}><Button fullWidth variant="outline">Login</Button></NavLink><NavLink to={ROUTES.register} onClick={closeMenu}><Button fullWidth>Create Account</Button></NavLink></>}</div></nav></div>}
  </header>;
};
