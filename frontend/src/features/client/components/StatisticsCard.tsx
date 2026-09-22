import type { LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';

interface StatisticsCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
}

export const StatisticsCard = ({ detail, icon: Icon, label, value }: StatisticsCardProps) => {
  return (
    <motion.article
      whileHover={{ y: -6, scale: 1.01 }}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_24px_70px_-36px_rgba(15,23,42,0.18)]"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#D4A63F]">{label}</p>
          <p className="mt-3 text-3xl font-semibold text-[#1E2A47]">{value}</p>
          <p className="mt-2 text-sm text-slate-500">{detail}</p>
        </div>
        <div className="rounded-2xl bg-[#FFF8E8] p-3 text-[#D4A63F]">
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </motion.article>
  );
};
