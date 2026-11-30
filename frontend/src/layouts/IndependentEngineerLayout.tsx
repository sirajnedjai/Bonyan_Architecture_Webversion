import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { LogoutAction } from '@/components/common/LogoutAction';
import { WorkspaceSwitcher } from '@/components/common/WorkspaceSwitcher';

const nav = [
  ['Dashboard', 'dashboard'], ['Profile', 'profile'], ['Verification', 'verification'], ['Portfolio', 'portfolio'], ['Project Requests', 'requests'], ['Proposals', 'proposals'], ['Projects', 'projects'], ['Contracts', 'contracts'], ['Clients', 'clients'], ['Calendar', 'calendar'], ['Messages', 'messages'], ['Notifications', 'notifications'], ['Documents', 'documents'], ['Financial', 'financial'], ['Analytics', 'analytics'], ['Ratings', 'ratings'], ['Security', 'security'], ['Settings', 'settings'],
] as const;

export const IndependentEngineerLayout = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  return <div className="min-h-screen bg-slate-100 dark:bg-slate-950 md:flex">
    <aside className={`${mobileOpen ? 'block' : 'hidden'} fixed inset-x-0 top-0 z-40 min-h-screen bg-[#10243e] text-white md:static md:flex md:w-64 md:flex-col`}>
      <div className="flex items-start justify-between p-6"><div className="text-xl font-bold tracking-widest text-[#ffd36a]">BONYAN<span className="mt-1 block text-xs font-medium tracking-normal text-slate-300">Independent Engineer</span></div><button type="button" className="md:hidden" onClick={() => setMobileOpen(false)} aria-label="Close workspace navigation"><X /></button></div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-5">{nav.map(([label, slug]) => <NavLink key={slug} to={`/engineer/independent/${slug}`} onClick={() => setMobileOpen(false)} className={({ isActive }) => `block rounded-xl px-4 py-3 text-sm font-medium transition ${isActive ? 'bg-[#ffd36a] text-[#10243e]' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}>{label}</NavLink>)}</nav>
      <div className="border-t border-white/10 p-3"><WorkspaceSwitcher current="personal" /><LogoutAction /></div>
    </aside>
    <main className="min-w-0 flex-1"><div className="flex items-center justify-between border-b bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:hidden"><span className="font-bold text-[#10243e] dark:text-white">Engineer Workspace</span><button type="button" onClick={() => setMobileOpen(true)} className="rounded-lg border p-2" aria-label="Open workspace navigation"><Menu size={20} /></button></div><div className="mx-auto max-w-7xl p-5 md:p-7"><WorkspaceSwitcher current="personal" noticeOnly /><Outlet /></div></main>
  </div>;
};
