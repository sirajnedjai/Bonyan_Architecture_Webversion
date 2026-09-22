import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui';

interface ContractorCardProps {
  company: string;
  category: string;
  experience: string;
  rating: string;
  completedProjects: string;
  workers: string;
  location: string;
  responseTime: string;
  priceRange: string;
  verified: boolean;
  cover: string;
  logo: string;
}

export const ContractorCard = ({
  company,
  category,
  experience,
  rating,
  completedProjects,
  workers,
  location,
  responseTime,
  priceRange,
  verified,
  cover,
  logo,
}: ContractorCardProps) => {
  return (
    <motion.article
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ duration: 0.2 }}
      className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_20px_55px_-30px_rgba(15,23,42,0.28)]"
    >
      <div className="relative h-36 overflow-hidden">
        <img src={cover} alt={company} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1E2A47]/70 via-transparent to-transparent" />
        <div className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#1E2A47]">
          {category}
        </div>
        {verified ? (
          <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-[#D4A63F] px-3 py-1 text-xs font-semibold text-[#1E2A47]">
            <BadgeCheck className="h-3.5 w-3.5" />
            Verified
          </div>
        ) : null}
      </div>

      <div className="p-6">
        <div className="flex items-center gap-3">
          <img src={logo} alt={`${company} logo`} className="h-12 w-12 rounded-2xl border border-slate-200 object-cover" />
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{company}</h3>
            <p className="text-sm text-slate-500">{experience}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
          <Star className="h-4 w-4 fill-[#D4A63F] text-[#D4A63F]" />
          <span className="font-semibold text-slate-900">{rating}</span>
          <span>• {completedProjects} projects</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 text-sm text-slate-500">
          <span className="rounded-full bg-slate-50 px-3 py-1">{workers} workers</span>
          <span className="rounded-full bg-slate-50 px-3 py-1">{location}</span>
          <span className="rounded-full bg-slate-50 px-3 py-1">{responseTime}</span>
        </div>

        <div className="mt-5 rounded-[20px] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          <div className="flex items-center justify-between">
            <span>Price range</span>
            <span className="font-semibold text-[#1E2A47]">{priceRange}</span>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/execution-services" className="inline-flex">
            <Button variant="outline" size="sm" className="rounded-full border-slate-200 bg-white text-slate-700 hover:bg-slate-50">
              Contact
            </Button>
          </Link>
          <Link to="/execution-services" className="inline-flex">
            <Button size="sm" className="rounded-full bg-[#D4A63F] px-4 text-[#1E2A47] hover:bg-[#c08f2f]">
              Hire Now
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </motion.article>
  );
};
