import { Outlet } from 'react-router-dom';

export const AuthLayout = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/10 via-background to-secondary/10 px-4 py-12 dark:from-slate-950 dark:via-slate-900 dark:to-primary/20">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-soft dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">BONYAN</p>
          <h1 className="mt-2 text-3xl font-bold text-text dark:text-white">Access your workspace</h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Sign in securely to continue to your BONYAN workspace.
          </p>
        </div>
        <Outlet />
      </div>
    </div>
  );
};
