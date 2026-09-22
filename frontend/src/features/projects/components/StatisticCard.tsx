import { motion } from 'framer-motion';

interface StatisticCardProps {
  value: string;
  label: string;
}

export const StatisticCard = ({ value, label }: StatisticCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.25 }}
      className="rounded-[24px] border border-slate-200 bg-white p-6 text-center shadow-[0_20px_55px_-30px_rgba(15,23,42,0.22)]"
    >
      <p className="text-3xl font-semibold text-[#1E2A47] sm:text-4xl">{value}</p>
      <p className="mt-2 text-sm font-medium uppercase tracking-[0.2em] text-slate-500">{label}</p>
    </motion.div>
  );
};
