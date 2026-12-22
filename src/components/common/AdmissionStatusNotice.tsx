import { CheckCircle2, Clock, ShieldBan } from 'lucide-react';
import {
  ADMISSION_MESSAGES,
  type AdmissionStatus,
} from '@/src/services/participantAuthService';

interface AdmissionStatusBadgeProps {
  status: AdmissionStatus;
}

export function AdmissionStatusBadge({ status }: AdmissionStatusBadgeProps) {
  if (status === 'admitted') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
        Admitted
      </span>
    );
  }
  if (status === 'revoked') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-300">
        <ShieldBan className="h-3 w-3 shrink-0" aria-hidden="true" />
        Revoked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
      <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
      Not Admitted
    </span>
  );
}

interface AdmissionStatusNoticeProps {
  status: AdmissionStatus;
  message?: string;
  compact?: boolean;
}

export function AdmissionStatusNotice({
  status,
  message,
  compact = false,
}: AdmissionStatusNoticeProps) {
  const text = message || ADMISSION_MESSAGES[status];
  const styles =
    status === 'admitted'
      ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-800 dark:text-emerald-300'
      : status === 'revoked'
        ? 'border-rose-500/25 bg-rose-500/5 text-rose-800 dark:text-rose-300'
        : 'border-amber-500/25 bg-amber-500/5 text-amber-800 dark:text-amber-300';

  const Icon =
    status === 'admitted'
      ? CheckCircle2
      : status === 'revoked'
        ? ShieldBan
        : Clock;

  return (
    <div
      className={`flex items-start gap-2 rounded-lg border ${styles} ${
        compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'
      } leading-relaxed`}
    >
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
