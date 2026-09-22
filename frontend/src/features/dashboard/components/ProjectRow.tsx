import { motion } from 'framer-motion';
import { MoreHorizontal } from 'lucide-react';

interface ProjectRowProps {
  name: string;
  office: string;
  engineer: string;
  status: string;
  progress: number;
  deadline: string;
  budget: string;
}

const statusStyles: Record<string, string> = {
  Planning: 'bg-sky-50 text-sky-700',
  Quotation: 'bg-amber-50 text-amber-700',
  Execution: 'bg-violet-50 text-violet-700',
  Completed: 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-rose-50 text-rose-700',
};

export const ProjectRow = ({ name, office, engineer, status, progress, deadline, budget }: ProjectRowProps) => {
  return (
    <motion.tr
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="border-b border-slate-100 text-sm text-slate-600"
    >
      <td className="px-4 py-4 font-semibold text-slate-900">{name}</td>
      <td className="px-4 py-4">{office}</td>
      <td className="px-4 py-4">{engineer}</td>
      <td className="px-4 py-4">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status] || 'bg-slate-100 text-slate-700'}`}>
          {status}
        </span>
      </td>
      <td className="px-4 py-4">
        <div className="w-24 rounded-full bg-slate-100">
          <div className="h-2 rounded-full bg-[#D4A63F]" style={{ width: `${progress}%` }} />
        </div>
      </td>
      <td className="px-4 py-4">{deadline}</td>
      <td className="px-4 py-4">{budget}</td>
      <td className="px-4 py-4">
        <button className="rounded-full border border-slate-200 p-2 text-slate-500 hover:bg-slate-50">
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </td>
    </motion.tr>
  );
};
