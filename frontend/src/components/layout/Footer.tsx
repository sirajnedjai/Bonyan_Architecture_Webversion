import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';

const platformLinks = [
  ['About', ROUTES.about], ['Services', ROUTES.services], ['Engineering Offices', ROUTES.offices], ['Independent Engineers', ROUTES.engineers], ['Projects', ROUTES.projects], ['Execution Services', ROUTES.execution],
] as const;

export const Footer = () => <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
  <div className="container-shell grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr]">
    <section><Link to={ROUTES.home} className="text-xl font-bold tracking-wide text-primary">BONYAN</Link><p className="mt-4 max-w-sm text-sm leading-6">A professional marketplace connecting clients with engineering offices and independent specialists for considered, project-specific work.</p></section>
    <section><h2 className="text-sm font-semibold uppercase tracking-wider text-primary">Platform</h2><ul className="mt-4 space-y-2.5 text-sm">{platformLinks.map(([label, to]) => <li key={to}><Link className="transition hover:text-[#b4872c]" to={to}>{label}</Link></li>)}</ul></section>
    <section><h2 className="text-sm font-semibold uppercase tracking-wider text-primary">Support</h2><ul className="mt-4 space-y-2.5 text-sm"><li><Link className="transition hover:text-[#b4872c]" to={ROUTES.login}>Help &amp; Support</Link></li><li><span className="text-slate-500 dark:text-slate-400">Privacy Policy — coming soon</span></li><li><span className="text-slate-500 dark:text-slate-400">Terms &amp; Conditions — coming soon</span></li></ul></section>
    <section><h2 className="text-sm font-semibold uppercase tracking-wider text-primary">Contact</h2><address className="mt-4 space-y-2.5 text-sm not-italic"><a className="transition hover:text-[#b4872c]" href="mailto:support@bonyan.example">support@bonyan.example</a><p>Phone: Coming soon</p><p>LinkedIn: Coming soon</p><p>Instagram: Coming soon</p></address></section>
  </div><div className="border-t border-slate-200 dark:border-slate-800"><div className="container-shell py-5 text-xs text-slate-500 dark:text-slate-400">© 2026 BONYAN. Built for serious engineering collaboration.</div></div>
</footer>;
