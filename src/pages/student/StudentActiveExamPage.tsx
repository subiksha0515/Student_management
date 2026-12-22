import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Flag,
  LayoutGrid,
  Loader2,
  RotateCcw,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { AssessmentAccessGate } from '@/src/components/common/AssessmentAccessGate';
import { BrandMark } from '@/src/components/common/BrandMark';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ExamQuestionPalette } from '@/src/components/mcq/ExamQuestionPalette';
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/src/components/ui/sheet';
import { useAuth } from '@/src/hooks/useAuth';
import {
  participantAuthService,
  type StudentAccessResponse,
} from '@/src/services/participantAuthService';
import {
  formatCountdown,
  studentExamService,
} from '@/src/services/studentExamService';
import {
  AssessmentStatus,
  QuestionType,
  type StudentExamSession,
} from '@/src/types';
import { cn } from '@/src/utils/cn';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function StudentActiveExamPage() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const studentId = user?.id ?? 'stu-1001';

  const assessment = useMemo(
    () => (assessmentId ? studentExamService.getAssessmentById(assessmentId) : undefined),
    [assessmentId]
  );

  // Project questions into a student-safe view with NO answer keys or explanations
  const questions = useMemo(
    () => (assessment ? studentExamService.toStudentQuestions(assessment.questions) : []),
    [assessment]
  );

  const existingAttempt = useMemo(
    () =>
      assessment
        ? studentExamService.getAttemptForAssessment(assessment.id, studentId)
        : undefined,
    [assessment, studentId]
  );

  const isLockedUpcoming = useMemo(() => {
    if (!assessment) return false;
    if (assessment.status !== AssessmentStatus.SCHEDULED) return false;
    const startMs = new Date(assessment.startDate).getTime();
    return !Number.isNaN(startMs) && startMs > Date.now();
  }, [assessment]);

  const [accessCheck, setAccessCheck] = useState<StudentAccessResponse | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [session, setSession] = useState<StudentExamSession | null>(null);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [paletteDrawerOpen, setPaletteDrawerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasAutoSubmittedRef = useRef(false);

  // Server-side participant authorization verification before rendering any exam content
  useEffect(() => {
    if (!assessmentId) {
      setCheckingAccess(false);
      return;
    }
    let active = true;
    setCheckingAccess(true);
    participantAuthService
      .checkStudentAccess(assessmentId)
      .then((res) => {
        if (!active) return;
        setAccessCheck(res);
        if (res.allowed && assessment && !existingAttempt && !isLockedUpcoming) {
          void participantAuthService.startStudentAssessment(assessmentId);
          const started = studentExamService.startOrResumeSession(assessment, studentId);
          setSession(started);
          setRemainingSeconds(
            Math.max(0, Math.ceil((started.endTimeMs - Date.now()) / 1000))
          );
        }
      })
      .catch(() => {
        if (!active) return;
        setAccessCheck({
          allowed: false,
          code: 'NOT_ASSIGNED',
          message:
            'Access Denied. You are not authorized to attend this assessment. Please contact your administrator.',
        });
      })
      .finally(() => {
        if (active) setCheckingAccess(false);
      });
    return () => {
      active = false;
    };
  }, [assessmentId, assessment, studentId, existingAttempt, isLockedUpcoming]);

  const finalizeSubmission = useCallback(
    (autoSubmitted = false) => {
      if (!assessment || !session || isSubmitting) return;
      setIsSubmitting(true);
      const attempt = studentExamService.submitAttempt(assessment, session, autoSubmitted);
      void participantAuthService.submitStudentAssessment(
        assessment.id,
        attempt.marksObtained,
        attempt.totalMarks
      );
      if (autoSubmitted) {
        toast.info('Time expired — your assessment was submitted automatically.');
      } else {
        toast.success('Assessment submitted successfully.');
      }
      navigate(`/student/mcq-exams/${assessment.id}/result`, { replace: true });
    },
    [assessment, session, isSubmitting, navigate]
  );

  // Live countdown timer synced against session.endTimeMs
  useEffect(() => {
    if (!session || isSubmitting) return;

    const tick = () => {
      const next = Math.max(0, Math.ceil((session.endTimeMs - Date.now()) / 1000));
      setRemainingSeconds(next);
      if (next <= 0 && !hasAutoSubmittedRef.current) {
        hasAutoSubmittedRef.current = true;
        finalizeSubmission(true);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [session, isSubmitting, finalizeSubmission]);

  // Persist every session update locally
  const updateSession = useCallback(
    (updater: (prev: StudentExamSession) => StudentExamSession) => {
      setSession((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        studentExamService.saveSession(next);
        return next;
      });
    },
    []
  );

  if (checkingAccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="inline-flex items-center gap-2.5 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          Verifying assessment authorization...
        </div>
      </div>
    );
  }

  if (accessCheck && !accessCheck.allowed && accessCheck.code !== 'ALLOWED') {
    return (
      <div className="min-h-screen bg-background">
        <AssessmentAccessGate
          code={accessCheck.code}
          message={accessCheck.message}
          assessmentTitle={accessCheck.assessment?.title}
          startDate={accessCheck.assessment?.startDate}
          endDate={accessCheck.assessment?.endDate}
          backTo="/student/mcq-exams"
          backLabel="Back to MCQ Examinations"
          onViewResult={
            accessCheck.code === 'ALREADY_SUBMITTED' && assessmentId
              ? () => navigate(`/student/mcq-exams/${assessmentId}/result`)
              : undefined
          }
        />
      </div>
    );
  }

  if (!assessment || questions.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-lg w-full">
          <EmptyState
            title="Assessment unavailable"
            description="The requested examination could not be found or contains no published questions."
            action={
              <Button asChild variant="outline">
                <Link to="/student/mcq-exams">Back to MCQ Examinations</Link>
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  if (isLockedUpcoming) {
    return (
      <div className="min-h-screen bg-background">
        <AssessmentAccessGate
          code="NOT_STARTED"
          message="This assessment has not started yet."
          assessmentTitle={assessment.title}
          startDate={assessment.startDate}
          endDate={assessment.endDate}
          backTo="/student/mcq-exams"
          backLabel="Back to MCQ Examinations"
        />
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const currentIndex = Math.min(session.currentIndex, questions.length - 1);
  const currentQuestion = questions[currentIndex];
  const isMultiple = currentQuestion.type === QuestionType.MULTIPLE_CHOICE;
  const selectedIds = session.answers[currentQuestion.id] ?? [];
  const isMarked = session.markedForReview.includes(currentQuestion.id);

  const answeredCount = questions.filter((q) => (session.answers[q.id]?.length ?? 0) > 0).length;
  const unansweredCount = questions.length - answeredCount;
  const markedCount = questions.filter((q) => session.markedForReview.includes(q.id)).length;
  const progressPercent = Math.round((answeredCount / questions.length) * 100);

  const isWarningTime = remainingSeconds > 60 && remainingSeconds <= 300;
  const isCriticalTime = remainingSeconds <= 60;

  const handleToggleOption = (optionId: string) => {
    updateSession((prev) => {
      const existing = prev.answers[currentQuestion.id] ?? [];
      let nextSelected: string[];
      if (isMultiple) {
        nextSelected = existing.includes(optionId)
          ? existing.filter((id) => id !== optionId)
          : [...existing, optionId];
      } else {
        nextSelected = [optionId];
      }
      return {
        ...prev,
        answers: {
          ...prev.answers,
          [currentQuestion.id]: nextSelected,
        },
      };
    });
  };

  const handleClearSelection = () => {
    updateSession((prev) => {
      const nextAnswers = { ...prev.answers };
      delete nextAnswers[currentQuestion.id];
      return { ...prev, answers: nextAnswers };
    });
  };

  const handleToggleMark = () => {
    updateSession((prev) => {
      const exists = prev.markedForReview.includes(currentQuestion.id);
      return {
        ...prev,
        markedForReview: exists
          ? prev.markedForReview.filter((id) => id !== currentQuestion.id)
          : [...prev.markedForReview, currentQuestion.id],
      };
    });
  };

  const handleJump = (index: number) => {
    const safe = Math.max(0, Math.min(questions.length - 1, index));
    updateSession((prev) => ({ ...prev, currentIndex: safe }));
    setPaletteDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Focused exam header */}
      <header className="sticky top-0 z-30 border-b border-border bg-card">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setExitModalOpen(true)}
              className="hidden sm:inline-flex items-center rounded-md cursor-pointer shrink-0"
              aria-label="Save and exit to assessments list"
            >
              <BrandMark />
            </button>
            <div className="hidden sm:block h-6 w-px bg-border shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h1 className="text-sm font-semibold text-foreground truncate">
                {assessment.title}
              </h1>
              <div className="text-xs text-muted-foreground truncate">
                {assessment.subject} · Question {currentIndex + 1} of {questions.length}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Live countdown timer */}
            <div
              role="timer"
              aria-live="off"
              aria-label={`Time remaining: ${formatCountdown(remainingSeconds)}`}
              className={cn(
                'inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-sm font-semibold tabular-nums',
                isCriticalTime
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : isWarningTime
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-border bg-muted/50 text-foreground'
              )}
            >
              <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{formatCountdown(remainingSeconds)}</span>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setPaletteDrawerOpen(true)}
              aria-label="Open question palette"
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden sm:inline">Palette</span>
            </Button>

            <Button
              size="sm"
              onClick={() => setSubmitModalOpen(true)}
              className="bg-[#0F2544] text-white hover:bg-[#173661] whitespace-nowrap shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Submit</span>
            </Button>
          </div>
        </div>

        {/* Thin progress line */}
        <div className="h-0.5 w-full bg-muted" aria-hidden="true">
          <div
            className="h-full bg-[#1D4ED8] transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </header>

      {/* Main two-column examination stage */}
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Active question card */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-5">
            <Card>
              <CardContent className="p-5 sm:p-8 space-y-6">
                {/* Question meta header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground text-sm tabular-nums">
                      Question {currentIndex + 1} of {questions.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuestion.type}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums font-medium text-foreground">
                      {currentQuestion.marks}{' '}
                      {currentQuestion.marks === 1 ? 'mark' : 'marks'}
                    </span>
                    {currentQuestion.negativeMarking && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-red-700 tabular-nums">
                          -{currentQuestion.negativeMarksValue} for incorrect
                        </span>
                      </>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant={isMarked ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={handleToggleMark}
                    className={cn(
                      'whitespace-nowrap shrink-0',
                      isMarked && 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    )}
                  >
                    <Flag
                      className={cn('h-3.5 w-3.5', isMarked && 'fill-amber-600 text-amber-700')}
                      aria-hidden="true"
                    />
                    {isMarked ? 'Marked for Review' : 'Mark for Review'}
                  </Button>
                </div>

                {/* Question prompt */}
                <div className="space-y-4">
                  <p className="text-base sm:text-lg font-medium text-foreground leading-relaxed">
                    {currentQuestion.prompt}
                  </p>

                  {currentQuestion.imageUrl && (
                    <figure className="overflow-hidden rounded-lg border border-border bg-slate-50 p-3">
                      <img
                        src={currentQuestion.imageUrl}
                        alt={currentQuestion.imageCaption ?? 'Question reference diagram'}
                        referrerPolicy="no-referrer"
                        className="mx-auto max-h-72 w-auto object-contain rounded"
                      />
                      {currentQuestion.imageCaption && (
                        <figcaption className="mt-2.5 text-center text-xs text-muted-foreground">
                          {currentQuestion.imageCaption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  <p className="text-xs text-muted-foreground">
                    {isMultiple
                      ? 'Multiple selections allowed. Choose all options that apply.'
                      : 'Select one option.'}
                  </p>
                </div>

                {/* Answer options */}
                <div
                  className="space-y-3"
                  role={isMultiple ? 'group' : 'radiogroup'}
                  aria-label="Answer options"
                >
                  {currentQuestion.options.map((option, idx) => {
                    const checked = selectedIds.includes(option.id);
                    const letter = OPTION_LETTERS[idx] ?? String(idx + 1);

                    return (
                      <button
                        key={option.id}
                        type="button"
                        role={isMultiple ? 'checkbox' : 'radio'}
                        aria-checked={checked}
                        onClick={() => handleToggleOption(option.id)}
                        className={cn(
                          'flex w-full min-h-[52px] items-center gap-3.5 rounded-lg border px-4 py-3.5 text-left transition-colors cursor-pointer',
                          checked
                            ? 'border-[#0F2544] bg-[#EFF4FF] text-foreground'
                            : 'border-border bg-card text-foreground hover:border-slate-300 hover:bg-muted/40'
                        )}
                      >
                        {/* Radio/checkbox indicator */}
                        <span
                          aria-hidden="true"
                          className={cn(
                            'flex h-5 w-5 shrink-0 items-center justify-center border transition-colors',
                            isMultiple ? 'rounded' : 'rounded-full',
                            checked
                              ? 'border-[#0F2544] bg-[#0F2544] text-white'
                              : 'border-slate-300 bg-white'
                          )}
                        >
                          {checked &&
                            (isMultiple ? (
                              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                            ) : (
                              <span className="h-2 w-2 rounded-full bg-white" />
                            ))}
                        </span>

                        <span className="font-mono text-xs font-semibold text-muted-foreground w-5 shrink-0">
                          {letter}.
                        </span>

                        <span className="text-sm sm:text-[15px] leading-snug flex-1">
                          {option.text}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Footer navigation controls */}
                <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={currentIndex === 0}
                      onClick={() => handleJump(currentIndex - 1)}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={selectedIds.length === 0}
                      onClick={handleClearSelection}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Clear
                    </Button>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {currentIndex < questions.length - 1 ? (
                      <Button
                        type="button"
                        onClick={() => handleJump(currentIndex + 1)}
                        className="bg-[#0F2544] text-white hover:bg-[#173661]"
                      >
                        Next Question
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        onClick={() => setSubmitModalOpen(true)}
                        className="bg-[#0F2544] text-white hover:bg-[#173661]"
                      >
                        Review & Submit
                        <Send className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quiet save status row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground px-1">
              <span>
                Answers are saved automatically in this browser while the timer runs.
              </span>
              <button
                type="button"
                onClick={() => setExitModalOpen(true)}
                className="underline underline-offset-4 hover:text-foreground cursor-pointer"
              >
                Save and exit exam
              </button>
            </div>
          </div>

          {/* Desktop sticky question navigation palette */}
          <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-24">
            <Card>
              <CardContent className="p-5">
                <ExamQuestionPalette
                  questions={questions}
                  currentIndex={currentIndex}
                  answers={session.answers}
                  markedForReview={session.markedForReview}
                  onJump={handleJump}
                  onRequestSubmit={() => setSubmitModalOpen(true)}
                />
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>

      {/* Mobile palette drawer */}
      <Sheet open={paletteDrawerOpen} onOpenChange={setPaletteDrawerOpen}>
        <SheetContent side="right" className="w-[300px] sm:w-[340px] p-5 overflow-y-auto">
          <SheetHeader className="mb-4 pr-6">
            <SheetTitle>Exam Navigation</SheetTitle>
          </SheetHeader>
          <ExamQuestionPalette
            questions={questions}
            currentIndex={currentIndex}
            answers={session.answers}
            markedForReview={session.markedForReview}
            onJump={handleJump}
            onRequestSubmit={() => {
              setPaletteDrawerOpen(false);
              setSubmitModalOpen(true);
            }}
          />
        </SheetContent>
      </Sheet>

      {/* Submit Confirmation Modal */}
      <Dialog open={submitModalOpen} onOpenChange={setSubmitModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Submit Assessment?</DialogTitle>
            <DialogDescription>
              Once submitted, you will not be able to change your answers.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-muted/40 p-3.5 text-center">
              <div>
                <div className="text-lg font-semibold font-mono tabular-nums text-foreground">
                  {answeredCount}
                </div>
                <div className="text-xs text-muted-foreground">Answered</div>
              </div>
              <div className="border-x border-border">
                <div
                  className={cn(
                    'text-lg font-semibold font-mono tabular-nums',
                    unansweredCount > 0 ? 'text-red-700' : 'text-foreground'
                  )}
                >
                  {unansweredCount}
                </div>
                <div className="text-xs text-muted-foreground">Unanswered</div>
              </div>
              <div>
                <div
                  className={cn(
                    'text-lg font-semibold font-mono tabular-nums',
                    markedCount > 0 ? 'text-amber-700' : 'text-foreground'
                  )}
                >
                  {markedCount}
                </div>
                <div className="text-xs text-muted-foreground">For review</div>
              </div>
            </div>

            {unansweredCount > 0 && (
              <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
                <span>
                  You still have {unansweredCount} unanswered{' '}
                  {unansweredCount === 1 ? 'question' : 'questions'}. Unanswered questions receive
                  0 marks with no negative deduction.
                </span>
              </div>
            )}

            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Time remaining</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {formatCountdown(remainingSeconds)}
              </span>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSubmitModalOpen(false)}>
              Return to Exam
            </Button>
            <Button
              disabled={isSubmitting}
              onClick={() => finalizeSubmission(false)}
              className="bg-[#0F2544] text-white hover:bg-[#173661]"
            >
              <Send className="h-4 w-4" />
              Confirm Submission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Exit warning modal */}
      <Dialog open={exitModalOpen} onOpenChange={setExitModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Leave active examination?</DialogTitle>
            <DialogDescription>
              Your answers are saved, but the countdown timer will continue running in the background until time expires.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setExitModalOpen(false)}>
              Stay in Exam
            </Button>
            <Button
              variant="secondary"
              onClick={() => navigate('/student/mcq-exams')}
            >
              Save & Exit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
