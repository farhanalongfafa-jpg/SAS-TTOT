import type { HTMLAttributes } from 'react';
import { cn } from '../lib/cn';

type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'outline';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantStyles: Record<BadgeVariant, string> = {
  default: 'bg-background text-text border border-border',
  success: 'bg-emerald-primary/10 text-emerald-hover border border-emerald-primary/20',
  warning: 'bg-warning/10 text-warning border border-warning/25',
  danger: 'bg-danger/10 text-danger border border-danger/25',
  outline: 'bg-transparent text-muted border border-border',
};

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide',
        variantStyles[variant],
        className,
      )}
      {...props}
    />
  );
}
