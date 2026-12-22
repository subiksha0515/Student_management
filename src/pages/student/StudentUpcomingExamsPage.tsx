import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  Lock,
  Play,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AdmissionStatusBadge,
  AdmissionStatusNotice,
} from '@/src/components/common/AdmissionStatusNotice';
import { EmptyState } from '@/src/components/common/EmptyState';
import { PageHeader } from '@/src/components/common/PageHeader';
import { SearchInput } from '@/src/components/common/SearchInput';
import { StatCard } from '@/src/components/common/StatCard';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { useAuth } from '@/src/hooks/useAuth';
import {
  participantAuthService,
  type StudentAssignedAssessment,
} from '@/src/services/participantAuthService';
import {
  studentExamService,
  type StudentExamAvailability,
} from '@/src/services/studentExamService';
import type { McqAssessment } from '@/src/types';
import { formatDate, formatDateTime } from '@/src/utils/format';

type ExamFilterTab = 'all' | StudentExamAvailability;

const STATUS_META: Record<
  StudentExamAvailability,
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  available: {
    label: 'Available',
    className: 'text-emerald-700',
    icon: CheckCircle2,
  },
  in_progress: {
    label: 'In Progress',
    className: 'text-blue-700',
    icon: RotateCcw,
  },
  upcoming: {
    label: 'Upcoming',
    className: 'text-amber-700',
    icon: CalendarClock,
  },
  completed: {
    label: 'Completed',
    className: 'text-slate-600',
    icon: CheckCircle2,
  },
};

export function StudentUpcomingExamsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const studentId = user?.id ?? 'stu-1001';

  const [tab, setTab] = useState<ExamFilterTab>('all');
  const [search, setSearch] = useState('');
  const [startTarget, setStartTarget] = useState<McqAssessment | null>(null);
  const [starting, setStarting] = useState(false);
  const [authorizedMap, setAuthorizedMap] = useState<
    Record<string, StudentAssignedAssessment>
  >({});
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingAuth(true);
    setAuthError(null);
    participantAuthService
      .getStudentAssignedAssessments('MCQ')
      .then((rows) => {
        if (!active) return;
        const next: Record<string, StudentAssignedAssessment> = {};
        rows.forEach((row) => {
          next[row.id] = row;
        });
        setAuthorizedMap(next);
      })
      .catch((err) => {
        if (active) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Unable to load assigned assessments.'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  const items = useMemo(() => {
    const assessments = studentExamService.getStudentAssessments();
    return assessments
      .filter((a) => Boolean(authorizedMap[a.id]))
      .map((assessment) => {
        const authRecord = authorizedMap[assessment.id];
        const availability: StudentExamAvailability =
          authRecord.participationStatus === 'submitted'
            ? 'completed'
            : authRecord.access.code === 'NOT_STARTED'
              ? 'upcoming'
              : authRecord.participationStatus === 'in_progress'
                ? 'in_progress'
                : studentExamService.getAvailability(assessment, studentId);
        const attempt = studentExamService.getAttemptForAssessment(
          assessment.id,
          studentId
        );
        const session = studentExamService.getSession(assessment.id, studentId);
        const releaseStatus = studentExamService.getResultReleaseStatus(assessment);
        return { assessment, authRecord, availability, attempt, session, releaseStatus };
      });
  }, [studentId, authorizedMap]);

  const counts = useMemo(() => {
    return items.reduce(
      (acc, item) => {
        acc[item.availability] += 1;
        return acc;
      },
      { available: 0, in_progress: 0, upcoming: 0, completed: 0 }
    );
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(({ assessment, availability }) => {
      const matchesTab = tab === 'all' || availability === tab;
      const matchesSearch =
        !q ||
        assessment.title.toLowerCase().includes(q) ||
        assessment.subject.toLowerCase().includes(q) ||
        assessment.code.toLowerCase().includes(q);
      return matchesTab && matchesSearch;
    });
  }, [items, tab, search]);

  const handleConfirmStart = async () => {
    if (!startTarget) return;
    setStarting(true);
    try {
      const access = await participantAuthService.startStudentAssessment(startTarget.id);
      if (!access.allowed) {
        toast.error(access.message);
        setStartTarget(null);
        return;
      }
      studentExamService.startOrResumeSession(startTarget, studentId);
      navigate(`/student/mcq-exams/${startTarget.id}/take`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to start assessment.');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="MCQ Examinations"
        description="View all published MCQ assessments, check your admission status, start admitted exams during the scheduled window, and inspect released results."
      />

      {/* Summary metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Ready to start"
          value={counts.available}
          helper="Open assessment windows"
        />
        <StatCard
          label="In progress"
          value={counts.in_progress}
          helper="Saved sessions ready to resume"
        />
        <StatCard
          label="Upcoming"
          value={counts.upcoming}
          helper="Scheduled for a later start time"
        />
        <StatCard
          label="Completed"
          value={counts.completed}
          helper="Submitted exam attempts"
        />
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={(v) => setTab(v as ExamFilterTab)}>
          <TabsList className="w-full sm:w-auto overflow-x-auto justify-start">
            <TabsTrigger value="all">All ({items.length})</TabsTrigger>
            <TabsTrigger value="available">Available ({counts.available})</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming ({counts.upcoming})</TabsTrigger>
            <TabsTrigger value="in_progress">In Progress ({counts.in_progress})</TabsTrigger>
            <TabsTrigger value="completed">Completed ({counts.completed})</TabsTrigger>
          </TabsList>
        </Tabs>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search title, subject, or code…"
          className="sm:w-72"
        />
      </div>

      {/* Assessment list */}
      {loadingAuth ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading your authorized assessments...
        </div>
      ) : authError ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-700 dark:text-rose-300">
          {authError}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No assigned assessments found"
          description="Only assessments assigned to your account by an administrator appear here."
          action={
            items.length > 0 ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setTab('all');
                }}
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map(({ assessment, authRecord, availability, attempt, session, releaseStatus }) => {
            const meta = STATUS_META[availability];
            const StatusIcon = meta.icon;
            const totalMarks =
              assessment.questions.reduce((sum, q) => sum + q.marks, 0) || assessment.totalMarks;
            const canStart = authRecord.access.allowed;

            return (
              <Card key={assessment.id} className="transition-colors hover:border-slate-300">
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                        <span className="font-mono">{assessment.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{assessment.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`inline-flex items-center gap-1 font-medium ${meta.className}`}>
                          <StatusIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {meta.label}
                        </span>
                        <AdmissionStatusBadge status={authRecord.admissionStatus} />
                      </div>

                      <div>
                        <h2 className="text-lg font-semibold tracking-tight text-foreground">
                          {assessment.title}
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground max-w-3xl leading-relaxed">
                          {authRecord.instructions || assessment.description}
                        </p>
                      </div>

                      <AdmissionStatusNotice
                        status={authRecord.admissionStatus}
                        message={authRecord.admissionMessage}
                      />

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <HelpCircle className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {assessment.questions.length}{' '}
                          {assessment.questions.length === 1 ? 'question' : 'questions'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {assessment.durationMinutes} min duration
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <CalendarClock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          Starts {formatDateTime(authRecord.startDate)}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          Ends {formatDateTime(authRecord.endDate)}
                        </span>
                        <span className="tabular-nums font-medium text-foreground">
                          Type: MCQ
                        </span>
                        <span className="tabular-nums">
                          {totalMarks} total marks
                        </span>
                        {!releaseStatus.answerKeyAllowed && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Answer key released after grading
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-2.5 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-border">
                      {availability === 'completed' && attempt && (
                        <>
                          <div className="text-left sm:text-right">
                            <div className="text-sm font-semibold tabular-nums text-foreground">
                              {attempt.marksObtained} / {attempt.totalMarks} marks ({attempt.percentage}%)
                            </div>
                            <div
                              className={`text-xs font-medium ${
                                attempt.passed ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {attempt.passed ? 'Passed' : 'Did not pass'} · Submitted{' '}
                              {formatDate(attempt.submittedAt)}
                            </div>
                          </div>
                          <Button
                            variant="outline"
                            onClick={() => navigate(`/student/mcq-exams/${assessment.id}/result`)}
                            className="whitespace-nowrap shrink-0"
                          >
                            View Results
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </>
                      )}

                      {availability === 'in_progress' && session && (
                        <>
                          <div className="text-xs text-muted-foreground tabular-nums sm:text-right">
                            {Object.values(session.answers).filter((a) => a.length > 0).length} of{' '}
                            {assessment.questions.length} answered
                          </div>
                          <Button
                            disabled={!canStart}
                            onClick={() => navigate(`/student/mcq-exams/${assessment.id}/take`)}
                            className="bg-[#0F2544] text-white hover:bg-[#173661] whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            {canStart ? (
                              <RotateCcw className="h-4 w-4" />
                            ) : (
                              <Lock className="h-4 w-4" />
                            )}
                            Resume Assessment
                          </Button>
                        </>
                      )}

                      {availability === 'available' && (
                        <div className="flex flex-col items-end gap-1">
                          <Button
                            disabled={!canStart}
                            onClick={() => setStartTarget(assessment)}
                            className="bg-[#0F2544] text-white hover:bg-[#173661] whitespace-nowrap shrink-0 disabled:opacity-50"
                          >
                            {canStart ? <Play className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
                            Start Assessment
                          </Button>
                          {!canStart && authRecord.admissionStatus === 'admitted' && (
                            <span className="text-[11px] text-amber-700 dark:text-amber-400">
                              {authRecord.access.message}
                            </span>
                          )}
                        </div>
                      )}

                      {availability === 'upcoming' && (
                        <Button
                          variant="outline"
                          disabled
                          className="whitespace-nowrap shrink-0"
                        >
                          <Lock className="h-4 w-4" />
                          Opens {formatDate(authRecord.startDate)}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pre-exam instruction confirmation modal */}
      <Dialog
        open={Boolean(startTarget)}
        onOpenChange={(open) => !open && setStartTarget(null)}
      >
        <DialogContent className="max-w-lg">
          {startTarget && (
            <>
              <DialogHeader>
                <div className="text-xs text-muted-foreground font-mono mb-1">
                  {startTarget.code} · {startTarget.subject}
                </div>
                <DialogTitle>{startTarget.title}</DialogTitle>
                <DialogDescription>
                  Review the exam rules below before starting the countdown timer.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-1 text-sm">
                <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-muted/40 p-3.5 text-center">
                  <div>
                    <div className="text-xs text-muted-foreground">Questions</div>
                    <div className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                      {startTarget.questions.length}
                    </div>
                  </div>
                  <div className="border-x border-border">
                    <div className="text-xs text-muted-foreground">Duration</div>
                    <div className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                      {startTarget.durationMinutes} min
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Total Marks</div>
                    <div className="mt-0.5 text-base font-semibold tabular-nums text-foreground">
                      {startTarget.questions.reduce((s, q) => s + q.marks, 0) ||
                        startTarget.totalMarks}
                    </div>
                  </div>
                </div>

                <ul className="space-y-2 text-muted-foreground text-xs sm:text-sm list-disc pl-5 leading-relaxed">
                  <li>
                    The countdown timer begins immediately and submits automatically when time expires.
                  </li>
                  <li>
                    Questions are displayed one at a time. You can jump between questions using the navigation palette.
                  </li>
                  <li>
                    Some questions allow multiple correct selections and may carry negative marking for incorrect attempts.
                  </li>
                  <li>
                    Pass threshold is{' '}
                    <span className="font-medium text-foreground tabular-nums">
                      {startTarget.passPercentage ?? 60}%
                    </span>
                    .{' '}
                    {studentExamService.getResultReleaseStatus(startTarget).answerKeyAllowed
                      ? 'Correct answers will be available for review after submission.'
                      : 'Correct answers remain withheld until released per assessment policy.'}
                  </li>
                </ul>
              </div>

              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setStartTarget(null)}>
                  Cancel
                </Button>
                <Button
                  disabled={starting}
                  onClick={handleConfirmStart}
                  className="bg-[#0F2544] text-white hover:bg-[#173661]"
                >
                  {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  Begin Exam Now
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
