import type { PropsWithChildren } from 'react';
import { cn } from '@/utils/cn';

interface BadgeProps {
  tone?: 'primary' | 'success' | 'warning';
  variant?: 'gold' | 'navy' | 'light' | 'success' | 'warning' | 'destructive' | 'outline';
  className?: string;
}

export const Badge = ({
  children,
  className,
  tone = 'primary',
  variant,
}: PropsWithChildren<BadgeProps>) => {
  const toneStyles = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/15 text-warning-foreground',
  };

  const variantStyles = {
    gold: 'bg-secondary/15 text-bonyan-gold-600',
    navy: 'bg-primary/10 text-primary',
    light: 'border border-white/20 bg-white/10 text-white backdrop-blur-sm',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/15 text-warning-foreground',
    destructive: 'bg-destructive/10 text-destructive',
    outline: 'border border-border text-foreground',
  };

  return (
    <span
      className={cn(
        'inline-flex rounded-full px-3 py-1 text-xs font-semibold',
        variant ? variantStyles[variant] : toneStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
};
