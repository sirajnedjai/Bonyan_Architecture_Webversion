import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface FeatureCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
}

export const FeatureCard = ({ title, description, icon: Icon }: FeatureCardProps) => {
  return (
    <motion.article
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="rounded-[24px] border border-slate-200 bg-white p-7 shadow-[0_20px_50px_-28px_rgba(15,23,42,0.22)]"
    >
      <div className="mb-5 inline-flex rounded-2xl bg-[#FFF8E8] p-3 text-[#D4A63F]">
        <Icon className="h-7 w-7" strokeWidth={1.8} />
      </div>
      <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
      <p className="mt-3 text-sm leading-6 text-slate-600">{description}</p>
    </motion.article>
  );
};
