import { motion } from 'framer-motion';
import { ArrowUpRight, Building2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';

interface ProjectCardProps {
  title: string;
  category: string;
  client: string;
  location: string;
  budget: string;
  timeline: string;
  progress: number;
  status: string;
  engineer: string;
  office: string;
  image: string;
}

const statusStyles: Record<string, string> = {
  Planning: 'bg-[#FFF8E8] text-[#A97813]',
  Quotation: 'bg-[#E8F0FF] text-[#34558B]',
  'In Progress': 'bg-[#EAF7EE] text-[#2E7D32]',
  'Under Review': 'bg-[#FFF3E0] text-[#B76C00]',
  Completed: 'bg-[#E8F5E9] text-[#287D3A]',
};

export const ProjectCard = ({
  title,
  category,
  client,
  location,
  budget,
  timeline,
  progress,
  status,
  engineer,
  office,
  image,
}: ProjectCardProps) => {
  return (
    <motion.article
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className="group overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_20px_55px_-30px_rgba(15,23,42,0.28)]"
    >
      <div className="relative h-44 overflow-hidden">
        <img src={image} alt={title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E2A47]/70 via-transparent to-transparent" />
        <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#1E2A47]">
          {category}
        </div>
        <div className={`absolute right-4 top-4 rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status] || 'bg-slate-100 text-slate-700'}`}>
          {status}
        </div>
      </div>

      <div className="space-y-4 p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
            <p className="mt-1 text-sm text-slate-500">{client}</p>
          </div>
          <div className="rounded-full border border-slate-200 p-2 text-[#D4A63F]">
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-sm text-slate-500">
          <span className="rounded-full bg-slate-50 px-3 py-1">{location}</span>
          <span className="rounded-full bg-slate-50 px-3 py-1">{budget}</span>
          <span className="rounded-full bg-slate-50 px-3 py-1">{timeline}</span>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="font-medium text-slate-600">Progress</span>
            <span className="font-semibold text-[#1E2A47]">{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-[#D4A63F]" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-slate-50 p-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1E2A47] text-sm font-semibold text-white">
              {engineer
                .split(' ')
                .map((part) => part[0])
                .join('')}
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">{engineer}</p>
              <p className="text-xs text-slate-500">{office}</p>
            </div>
          </div>
          <Building2 className="h-5 w-5 text-[#D4A63F]" />
        </div>

        <Link to="/projects" className="inline-flex">
          <Button variant="outline" size="sm" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
            View Details
          </Button>
        </Link>
      </div>
    </motion.article>
  );
};
