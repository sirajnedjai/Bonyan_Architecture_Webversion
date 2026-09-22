import { motion } from 'framer-motion';

interface StatisticCardProps {
  value: string;
  label: string;
  suffix?: string;
}

export const StatisticCard = ({ value, label, suffix = '' }: StatisticCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="rounded-[24px] border border-slate-200 bg-white p-7 text-center shadow-[0_20px_50px_-28px_rgba(15,23,42,0.2)]"
    >
      <p className="text-4xl font-semibold text-[#1E2A47] sm:text-5xl">
        {value}
        {suffix}
      </p>
      <p className="mt-3 text-sm font-medium uppercase tracking-[0.25em] text-slate-500">{label}</p>
    </motion.div>
  );
};
