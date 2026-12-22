import { cn } from '@/src/utils/cn';

interface StatCardProps {
  label: string;
  value: string | number;
  helper?: string;
  trend?: {
    label: string;
    tone: 'positive' | 'negative' | 'neutral';
  };
  className?: string;
}

export function StatCard({ label, value, helper, trend, className }: StatCardProps) {
  const trendClass =
    trend?.tone === 'positive'
      ? 'text-[#15803d]'
      : trend?.tone === 'negative'
        ? 'text-[#b91c1c]'
        : 'text-muted-foreground';

  return (
    <div
      className={cn(
        'rounded-lg border border-border bg-card p-5 flex flex-col justify-between gap-2.5',
        className
      )}
    >
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="font-display text-2xl font-semibold tracking-tight text-foreground tabular-nums leading-none">
        {value}
      </div>
      {(helper || trend) && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
          {trend && <span className={cn('font-medium tabular-nums', trendClass)}>{trend.label}</span>}
          {trend && helper && <span aria-hidden="true">·</span>}
          {helper && <span>{helper}</span>}
        </div>
      )}
    </div>
  );
}
