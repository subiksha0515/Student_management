import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Calendar,
  Clock,
  Edit3,
  Info,
  Loader2,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  participantAuthService,
  type AssessmentParticipantsPayload,
  type ManagedAssessmentType,
} from '@/src/services/participantAuthService';
import { StudentAdmissionTab } from '@/src/components/participants/StudentAdmissionTab';
import { LiveAdmissionDashboardTab } from '@/src/components/participants/LiveAdmissionDashboardTab';

function formatDateTime(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function getBackLink(type: string | undefined): { to: string; label: string } {
  switch ((type ?? '').toLowerCase()) {
    case 'coding':
      return { to: '/admin/coding-assessments', label: 'Back to Coding Assessments' };
    case 'project':
      return { to: '/admin/projects', label: 'Back to Project Management' };
    case 'mcq':
    default:
      return { to: '/admin/mcq-assessments', label: 'Back to MCQ Assessments' };
  }
}

function getEditLink(type: ManagedAssessmentType, id: string): string {
  if (type === 'Coding') return `/admin/coding-assessments/edit/${id}`;
  if (type === 'Project') return '/admin/projects';
  return `/admin/mcq-assessments/edit/${id}`;
}

export function AdminAssessmentDetailPage() {
  const { assessmentType, assessmentId } = useParams<{
    assessmentType: string;
    assessmentId: string;
  }>();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'admission' | 'live' | 'overview'>('admission');
  const [data, setData] = useState<AssessmentParticipantsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!assessmentId) return;
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const payload = await participantAuthService.getAdmissionDetails(assessmentId);
      setData(payload);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : 'Unable to load assessment details.'
        );
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [assessmentId]);

  useEffect(() => {
    void load(false);
  }, [load]);

  const handleRefreshSilent = useCallback(async () => {
    await load(true);
  }, [load]);

  const handlePublish = async () => {
    if (!data) return;
    setPublishing(true);
    try {
      const updated = await participantAuthService.publishAssessment(
        data.assessment.id
      );
      setData(updated);
      toast.success(
        'Assessment published. It is now visible to all students; admit participants in the Student Admission tab.'
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to publish assessment.'
      );
    } finally {
      setPublishing(false);
    }
  };

  const back = getBackLink(data?.assessment.assessmentType ?? assessmentType);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        Loading assessment details...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link
          to={back.to}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {back.label}
        </Link>
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-8 text-center text-sm text-rose-700 dark:text-rose-300">
          {error ?? 'Assessment not found.'}
        </div>
      </div>
    );
  }

  const { assessment, summary, admissionClosed } = data;
  const isDraft = assessment.status === 'Draft';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Link
            to={back.to}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {back.label}
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {assessment.title}
            </h1>
            <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
              {assessment.code}
            </span>
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isDraft
                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : assessment.status === 'Closed'
                    ? 'bg-muted text-muted-foreground'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {assessment.status}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {assessment.assessmentType} Assessment
            </span>
            <span>{assessment.subject}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {assessment.durationMinutes} min
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatDateTime(assessment.startDate)} – {formatDateTime(assessment.endDate)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              navigate(getEditLink(assessment.assessmentType, assessment.id))
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            Edit Assessment
          </button>
          {isDraft && (
            <button
              type="button"
              disabled={publishing}
              onClick={handlePublish}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F2544] px-4 text-sm font-medium text-white transition-colors hover:bg-[#173663] disabled:opacity-50 dark:bg-primary dark:text-primary-foreground"
            >
              {publishing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Publish Assessment
            </button>
          )}
        </div>
      </div>

      {/* Publishing vs Admission Separation Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-sky-500/25 bg-sky-500/5 px-4 py-3 text-xs leading-relaxed text-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
        <p>
          {isDraft ? (
            <>
              <span className="font-semibold">Draft mode:</span> Students cannot see this
              assessment yet. Clicking <span className="font-semibold">Publish Assessment</span>{' '}
              makes the details visible to all registered students without admitting anyone.
              Use <span className="font-semibold">Student Admission</span> below to manually
              approve who can attend.
            </>
          ) : (
            <>
              <span className="font-semibold">Published to all students:</span> Every
              registered student can view this assessment&apos;s schedule and instructions,
              but only students marked <span className="font-semibold">Admitted</span> (
              {summary.totalAdmitted} of {summary.totalRegistered}) can start it.
            </>
          )}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-border">
        <button
          type="button"
          onClick={() => setTab('admission')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === 'admission'
              ? 'border-[#0F2544] text-foreground dark:border-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <UserCheck className="h-4 w-4" aria-hidden="true" />
          Student Admission ({summary.totalAdmitted}/{summary.totalRegistered})
        </button>
        <button
          type="button"
          onClick={() => setTab('live')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === 'live'
              ? 'border-[#0F2544] text-foreground dark:border-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Activity className="h-4 w-4" aria-hidden="true" />
          Live Monitoring
        </button>
        <button
          type="button"
          onClick={() => setTab('overview')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
            tab === 'overview'
              ? 'border-[#0F2544] text-foreground dark:border-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Overview & Policy
        </button>
      </div>

      {tab === 'admission' ? (
        <StudentAdmissionTab data={data} onDataChange={setData} />
      ) : tab === 'live' ? (
        <LiveAdmissionDashboardTab data={data} onRefresh={handleRefreshSilent} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-4 rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Manual Student Admission Policy
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Publishing and admission are enforced as separate server-side operations.
              Every published assessment is visible to all registered students along with
              their personal admission status (<span className="font-medium text-foreground">Not Admitted</span>,{' '}
              <span className="font-medium text-foreground">Admitted</span>, or{' '}
              <span className="font-medium text-foreground">Revoked</span>). Starting an
              assessment requires authentication, published status, manual admission, an
              active schedule window, and no prior submission.
            </p>
            {assessment.instructions && (
              <div className="rounded-lg border border-border bg-muted/40 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Student Instructions
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-foreground">
                  {assessment.instructions}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-foreground">
              Schedule & Admission Summary
            </h2>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-muted-foreground">Assessment Type</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {assessment.assessmentType}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Publication Status</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {assessment.status}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Window Starts</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDateTime(assessment.startDate)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Window Ends</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {formatDateTime(assessment.endDate)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Admission Deadline</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {assessment.admissionDeadline
                    ? `${formatDateTime(assessment.admissionDeadline)}${admissionClosed ? ' (Closed)' : ''}`
                    : 'Not set'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Duration</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {assessment.durationMinutes} minutes
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Registered Students</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {summary.totalRegistered}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Admitted / Revoked</dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {summary.totalAdmitted} admitted · {summary.totalRevoked} revoked
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
