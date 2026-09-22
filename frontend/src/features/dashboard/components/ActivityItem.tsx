import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface ActivityItemProps {
  icon: LucideIcon;
  title: string;
  time: string;
  description: string;
}

export const ActivityItem = ({ icon: Icon, title, time, description }: ActivityItemProps) => {
  return (
    <motion.li
      initial={{ opacity: 0, x: 12 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      className="flex gap-3 rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="mt-1 flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF8E8] text-[#D4A63F]">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-slate-900">{title}</h3>
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-slate-400">{time}</span>
        </div>
        <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
      </div>
    </motion.li>
  );
};
