import { motion } from 'framer-motion';
import { Star } from 'lucide-react';

interface TestimonialCardProps {
  name: string;
  company: string;
  project: string;
  review: string;
}

export const TestimonialCard = ({ name, company, project, review }: TestimonialCardProps) => {
  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      className="rounded-[28px] border border-slate-200 bg-white p-7 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.18)]"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF8E8] text-lg font-semibold text-[#D4A63F]">
          {name
            .split(' ')
            .map((word) => word[0])
            .join('')}
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">{name}</h3>
          <p className="text-sm text-slate-500">{company}</p>
        </div>
      </div>
      <div className="mt-5 flex gap-1 text-[#D4A63F]">
        {Array.from({ length: 5 }).map((_, index) => (
          <Star key={index} className="h-4 w-4 fill-[#D4A63F]" />
        ))}
      </div>
      <p className="mt-4 text-sm font-medium text-slate-600">Project: {project}</p>
      <p className="mt-3 text-sm leading-7 text-slate-600">“{review}”</p>
    </motion.article>
  );
};
