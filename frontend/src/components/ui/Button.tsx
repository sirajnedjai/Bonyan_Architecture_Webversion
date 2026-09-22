import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
import { cn } from '@/utils/cn';

type Variant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'dark'
  | 'outlineDark'
  | 'link';
type Size = 'default' | 'sm' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
}

const variantMap: Record<Variant, string> = {
  primary: 'bg-secondary text-secondary-foreground hover:bg-bonyan-gold-600',
  secondary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  outline: 'border border-slate-300 bg-white text-foreground hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800',
  ghost: 'bg-transparent text-foreground hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
  danger: 'bg-danger text-white hover:bg-danger/90',
  dark: 'bg-primary text-primary-foreground hover:bg-bonyan-navy-800',
  outlineDark: 'border border-white/25 bg-transparent text-white hover:bg-white/10',
  link: 'h-auto rounded-none p-0 text-secondary underline-offset-4 hover:underline',
};

const sizeMap: Record<Size, string> = {
  default: 'h-11 px-6',
  sm: 'h-9 px-4 text-sm',
  lg: 'h-12 px-8 text-base',
  icon: 'h-10 w-10',
};

export const Button = ({
  children,
  className,
  fullWidth,
  size = 'default',
  type = 'button',
  variant = 'primary',
  ...props
}: PropsWithChildren<ButtonProps>) => {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60',
        variantMap[variant],
        variant !== 'link' && sizeMap[size],
        fullWidth && 'w-full',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
};
