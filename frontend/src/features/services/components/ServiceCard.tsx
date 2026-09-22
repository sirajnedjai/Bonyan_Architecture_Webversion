import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';

interface ServiceCardProps {
  title: string;
  description: string;
  features: string[];
  responseTime: string;
  startingPrice?: string;
  icon: LucideIcon;
  accent: string;
  href?: string;
  badge?: ReactNode;
}

export const ServiceCard = ({
  title,
  description,
  features,
  responseTime,
  startingPrice,
  icon: Icon,
  accent,
  href = '/projects',
  badge,
}: ServiceCardProps) => {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      whileHover={{ y: -6, scale: 1.01, boxShadow: '0 24px 60px -24px rgba(30, 42, 71, 0.25)' }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
      className="group flex h-full flex-col rounded-[24px] border border-slate-200 bg-white p-6 shadow-[0_20px_50px_-28px_rgba(15,23,42,0.22)]"
    >
      <div className="mb-6 flex items-start justify-between gap-3">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{ background: accent }}
        >
          <Icon className="h-7 w-7 text-[#1E2A47]" strokeWidth={1.8} />
        </div>
        {badge ? <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{badge}</span> : null}
      </div>

      <div className="space-y-3">
        <h3 className="text-xl font-semibold text-slate-900">{title}</h3>
        <p className="text-sm leading-6 text-slate-600">{description}</p>
      </div>

      <ul className="mt-5 space-y-2 text-sm text-slate-600">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <span className="mt-1 h-2 w-2 rounded-full bg-[#D4A63F]" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-slate-500">
        <span className="rounded-full bg-slate-50 px-3 py-1">{responseTime}</span>
        {startingPrice ? <span className="font-medium text-slate-700">{startingPrice}</span> : null}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-5">
        <span className="text-sm font-semibold text-slate-700">Ready to launch</span>
        <Link to={href} aria-label={`Explore ${title}`}>
          <Button variant="ghost" size="icon" className="rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50">
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </motion.article>
  );
};
