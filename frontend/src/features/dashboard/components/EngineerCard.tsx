import { motion } from 'framer-motion';
import { Briefcase, MessageCircle, Star } from 'lucide-react';
import { Button } from '@/components/ui';

interface EngineerCardProps {
  name: string;
  specialization: string;
  rating: string;
  experience: string;
  projects: string;
  availability: string;
  initials: string;
}

export const EngineerCard = ({ name, specialization, rating, experience, projects, availability, initials }: EngineerCardProps) => {
  return (
    <motion.article
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className="rounded-[24px] border border-slate-200 bg-white p-5 shadow-[0_18px_48px_-28px_rgba(15,23,42,0.22)]"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FFF8E8] text-lg font-semibold text-[#D4A63F]">
          {initials}
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">{name}</h3>
          <p className="text-sm text-slate-500">{specialization}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
        <Star className="h-4 w-4 fill-[#D4A63F] text-[#D4A63F]" />
        <span>{rating}</span>
        <span>•</span>
        <span>{experience}</span>
      </div>
      <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
        <Briefcase className="h-4 w-4 text-[#D4A63F]" />
        <span>{projects} active projects</span>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 text-sm text-slate-600">
        <span>{availability}</span>
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
      </div>
      <div className="mt-5 flex gap-3">
        <Button variant="outline" size="sm" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
          <MessageCircle className="mr-2 h-4 w-4" />
          Message
        </Button>
        <Button size="sm" className="rounded-full bg-[#1E2A47] px-4 text-white hover:bg-[#24364F]">
          Profile
        </Button>
      </div>
    </motion.article>
  );
};
