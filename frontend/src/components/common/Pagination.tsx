import { Button } from '@/components/ui';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
}

export const Pagination = ({ currentPage, totalPages }: PaginationProps) => {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <span className="text-sm text-slate-500 dark:text-slate-400">
        Page {currentPage} of {totalPages}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" disabled={currentPage <= 1}>
          Previous
        </Button>
        <Button variant="outline" disabled={currentPage >= totalPages}>
          Next
        </Button>
      </div>
    </div>
  );
};
