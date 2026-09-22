import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  trend: string;
  icon: LucideIcon;
  accent: string;
}

export const StatCard = ({ title, value, trend, icon: Icon, accent }: StatCardProps) => {
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.22)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-semibold text-[#1E2A47]">{value}</p>
        </div>
        <div className="rounded-2xl p-3" style={{ background: accent }}>
          <Icon className="h-5 w-5 text-[#1E2A47]" />
        </div>
      </div>
      <p className="mt-4 text-sm font-medium text-emerald-600">{trend}</p>
    </motion.article>
  );
};
