import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface SettingsLayoutProps {
  children: ReactNode;
  sidebar: ReactNode;
  summary: ReactNode;
}

export const SettingsLayout = ({ children, sidebar, summary }: SettingsLayoutProps) => {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
      <section className="rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.18)] lg:p-8">
        <div className="flex flex-col gap-6 xl:flex-row xl:gap-8">
          <aside className="w-full xl:max-w-[280px]">{sidebar}</aside>
          <div className="min-w-0 flex-1 space-y-6">{children}</div>
          <div className="w-full xl:max-w-[280px]">{summary}</div>
        </div>
      </section>
    </motion.div>
  );
};
