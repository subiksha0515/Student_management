import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors',
  {
    variants: {
      variant: {
        default: 'border-primary/20 bg-accent text-accent-foreground',
        secondary: 'border-border bg-muted text-foreground',
        outline: 'border-border bg-transparent text-muted-foreground',
        success: 'border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]',
        warning: 'border-[#fde68a] bg-[#fffbeb] text-[#92400e]',
        destructive: 'border-[#fecaca] bg-[#fef2f2] text-[#991b1b]',
        info: 'border-[#bfdbfe] bg-[#eff6ff] text-[#1e40af]',
      },
    },
    defaultVariants: {
      variant: 'secondary',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
