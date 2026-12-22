import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  ShieldBan,
} from 'lucide-react';
import type { AccessDenialCode } from '@/src/services/participantAuthService';

interface AssessmentAccessGateProps {
  code: AccessDenialCode | 'SUBMITTED';
  message: string;
  assessmentTitle?: string;
  startDate?: string;
  endDate?: string;
  backTo: string;
  backLabel: string;
  onViewResult?: () => void;
}

function formatDateTime(iso?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function AssessmentAccessGate({
  code,
  message,
  assessmentTitle,
  startDate,
  endDate,
  backTo,
  backLabel,
  onViewResult,
}: AssessmentAccessGateProps) {
  const meta = (() => {
    switch (code) {
      case 'NOT_ADMITTED':
        return {
          heading: 'Admission Pending',
          icon: Clock,
          iconWrap: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        };
      case 'REVOKED':
        return {
          heading: 'Admission Revoked',
          icon: ShieldBan,
          iconWrap: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
        };
      case 'NOT_STARTED':
        return {
          heading: 'Assessment Not Started',
          icon: CalendarClock,
          iconWrap: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
        };
      case 'EXPIRED':
        return {
          heading: 'Assessment Window Closed',
          icon: Clock,
          iconWrap: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        };
      case 'ALREADY_SUBMITTED':
      case 'SUBMITTED':
        return {
          heading: 'Already Submitted',
          icon: CheckCircle2,
          iconWrap:
            'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        };
      case 'UNAUTHENTICATED':
        return {
          heading: 'Sign In Required',
          icon: Lock,
          iconWrap: 'bg-muted text-foreground border-border',
        };
      case 'NOT_ASSIGNED':
      case 'UNPUBLISHED':
      case 'NOT_FOUND':
      default:
        return {
          heading: 'Access Restricted',
          icon: ShieldAlert,
          iconWrap: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
        };
    }
  })();

  const Icon = meta.icon;
  const formattedStart = formatDateTime(startDate);
  const formattedEnd = formatDateTime(endDate);

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-8 text-center shadow-sm">
        <div
          className={`mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border ${meta.iconWrap}`}
        >
          <Icon className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {meta.heading}
        </h1>

        {assessmentTitle && (
          <p className="mt-1.5 text-sm font-medium text-muted-foreground">
            {assessmentTitle}
          </p>
        )}

        <p
          role="alert"
          className="mt-4 rounded-lg border border-border bg-muted/50 px-4 py-3 text-sm leading-relaxed text-foreground"
        >
          {message}
        </p>

        {(formattedStart || formattedEnd) && (
          <div className="mt-5 grid grid-cols-1 gap-2 rounded-lg border border-border bg-background/60 p-3 text-left text-xs sm:grid-cols-2">
            {formattedStart && (
              <div>
                <p className="font-medium uppercase tracking-wider text-muted-foreground">
                  Start Window
                </p>
                <p className="mt-0.5 font-medium text-foreground">{formattedStart}</p>
              </div>
            )}
            {formattedEnd && (
              <div>
                <p className="font-medium uppercase tracking-wider text-muted-foreground">
                  End Window
                </p>
                <p className="mt-0.5 font-medium text-foreground">{formattedEnd}</p>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={backTo}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {backLabel}
          </Link>

          {code === 'ALREADY_SUBMITTED' && onViewResult && (
            <button
              type="button"
              onClick={onViewResult}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0F2544] px-4 text-sm font-medium text-white transition-colors hover:bg-[#173663] dark:bg-primary dark:text-primary-foreground"
            >
              View Result
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
