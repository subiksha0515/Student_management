import {
  CheckCircle2,
  CircleDashed,
  Clock,
  RotateCcw,
  SearchCheck,
  UploadCloud,
} from 'lucide-react';
import { ProjectStatus } from '@/src/types';
import { cn } from '@/src/utils/cn';

const STATUS_META: Record<
  ProjectStatus,
  { className: string; icon: typeof CheckCircle2 }
> = {
  [ProjectStatus.NOT_STARTED]: {
    className: 'text-slate-600',
    icon: CircleDashed,
  },
  [ProjectStatus.IN_PROGRESS]: {
    className: 'text-blue-700',
    icon: Clock,
  },
  [ProjectStatus.SUBMITTED]: {
    className: 'text-indigo-700',
    icon: UploadCloud,
  },
  [ProjectStatus.UNDER_REVIEW]: {
    className: 'text-amber-700',
    icon: SearchCheck,
  },
  [ProjectStatus.EVALUATED]: {
    className: 'text-emerald-700',
    icon: CheckCircle2,
  },
  [ProjectStatus.RESUBMISSION_REQUIRED]: {
    className: 'text-red-700',
    icon: RotateCcw,
  },
};

export function ProjectStatusLabel({
  status,
  className,
}: {
  status: ProjectStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap',
        meta.className,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {status}
    </span>
  );
}
