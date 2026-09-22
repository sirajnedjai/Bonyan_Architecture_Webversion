import type { HTMLAttributes, PropsWithChildren, ReactNode } from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends HTMLAttributes<HTMLElement> {
  title?: string;
  description?: string;
  action?: ReactNode;
}

export const Card = ({
  action,
  children,
  className,
  description,
  title,
  ...props
}: PropsWithChildren<CardProps>) => {
  return (
    <article
      className={cn(
        'rounded-2xl border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-slate-900',
        className,
      )}
      {...props}
    >
      {(title || description || action) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            {title ? <h3 className="text-lg font-semibold text-text dark:text-white">{title}</h3> : null}
            {description ? (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
            ) : null}
          </div>
          {action}
        </div>
      )}
      {children}
    </article>
  );
};
