import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { EmptyState } from '@/src/components/common/EmptyState';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { useAuth } from '@/src/hooks/useAuth';
import {
  formatDurationCompact,
  studentExamService,
} from '@/src/services/studentExamService';
import { cn } from '@/src/utils/cn';
import { formatDate } from '@/src/utils/format';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function StudentMcqResultPage() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const { user } = useAuth();
  const studentId = user?.id ?? 'stu-1001';

  const assessment = useMemo(
    () => (assessmentId ? studentExamService.getAssessmentById(assessmentId) : undefined),
    [assessmentId]
  );

  const attempt = useMemo(
    () =>
      assessmentId
        ? studentExamService.getAttemptForAssessment(assessmentId, studentId)
        : undefined,
    [assessmentId, studentId]
  );

  const releaseStatus = useMemo(
    () => (assessment ? studentExamService.getResultReleaseStatus(assessment) : null),
    [assessment]
  );

  const chartData = useMemo(() => {
    if (!attempt) return [];
    return [
      { name: 'Correct', value: attempt.correctCount, color: '#15803d' },
      { name: 'Incorrect', value: attempt.incorrectCount, color: '#b91c1c' },
      { name: 'Unanswered', value: attempt.unansweredCount, color: '#94a3b8' },
    ].filter((item) => item.value > 0);
  }, [attempt]);

  if (!assessment || !attempt || !releaseStatus) {
    return (
      <div className="space-y-6">
        <PageHeader title="Assessment Results" description="Review your completed MCQ exam score." />
        <EmptyState
          title="No result found for this assessment"
          description="You have not submitted this examination yet, or the assessment record is unavailable."
          action={
            <Button asChild variant="outline">
              <Link to="/student/mcq-exams">
                <ArrowLeft className="h-4 w-4" />
                Back to MCQ Examinations
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  const totalQuestions = assessment.questions.length;
  const accuracyBase = attempt.correctCount + attempt.incorrectCount;
  const accuracyPercent =
    accuracyBase > 0 ? Math.round((attempt.correctCount / accuracyBase) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
          <Link to="/student/mcq-exams">
            <ArrowLeft className="h-4 w-4" />
            Back to MCQ Examinations
          </Link>
        </Button>

        <PageHeader
          title={assessment.title}
          description={`${assessment.code} · ${assessment.subject} · Submitted ${formatDate(attempt.submittedAt)}${
            attempt.autoSubmitted ? ' (auto-submitted when timer ended)' : ''
          }`}
          actions={
            <div
              className={cn(
                'inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-semibold whitespace-nowrap shrink-0',
                attempt.passed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-800'
              )}
            >
              {attempt.passed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              {attempt.passed ? 'Passed' : 'Did Not Pass'}
            </div>
          }
        />
      </div>

      {/* Primary KPI metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Marks Obtained"
          value={`${attempt.marksObtained} / ${attempt.totalMarks}`}
          helper={
            attempt.negativeDeduction > 0
              ? `Includes -${attempt.negativeDeduction} negative deduction`
              : 'No negative deductions'
          }
        />
        <StatCard
          label="Percentage"
          value={`${attempt.percentage}%`}
          helper={`Pass requirement: ${attempt.passPercentage}%`}
          trend={{
            label: attempt.passed ? 'Meets passing threshold' : 'Below passing threshold',
            tone: attempt.passed ? 'positive' : 'negative',
          }}
        />
        <StatCard
          label="Attempted Questions"
          value={`${attempt.correctCount + attempt.incorrectCount} / ${totalQuestions}`}
          helper={`${attempt.unansweredCount} unanswered`}
        />
        <StatCard
          label="Time Taken"
          value={formatDurationCompact(attempt.timeTakenSeconds)}
          helper={`Out of ${assessment.durationMinutes} min allotted`}
        />
      </div>

      {/* Breakdown visual + exact counts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader className="pb-2">
            <CardTitle>Response Breakdown</CardTitle>
            <CardDescription>Distribution across all {totalQuestions} questions</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 flex flex-col items-center justify-center gap-4 pt-2">
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={86}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`${value} questions`, 'Count']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e3e6ec',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#15803d]" aria-hidden="true" />
                Correct ({attempt.correctCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#b91c1c]" aria-hidden="true" />
                Incorrect ({attempt.incorrectCount})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#94a3b8]" aria-hidden="true" />
                Unanswered ({attempt.unansweredCount})
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7 flex flex-col">
          <CardHeader>
            <CardTitle>Score Summary</CardTitle>
            <CardDescription>Verified totals recorded for this attempt</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 divide-y divide-border pt-0">
            <div className="flex items-center justify-between py-3 text-sm">
              <span className="text-muted-foreground">Total marks</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {attempt.totalMarks}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <span className="text-muted-foreground">Marks obtained</span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {attempt.marksObtained}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Correct answers
              </span>
              <span className="font-mono font-medium tabular-nums text-emerald-700">
                {attempt.correctCount}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <XCircle className="h-4 w-4 text-red-700" aria-hidden="true" />
                Incorrect answers
              </span>
              <span className="font-mono font-medium tabular-nums text-red-700">
                {attempt.incorrectCount}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <MinusCircle className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Unanswered questions
              </span>
              <span className="font-mono font-medium tabular-nums text-slate-700">
                {attempt.unansweredCount}
              </span>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <span className="text-muted-foreground">Accuracy on attempted questions</span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {accuracyPercent}%
              </span>
            </div>
            <div className="flex items-center justify-between py-3 text-sm">
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                Answer release policy
              </span>
              <span className="font-medium text-foreground">{releaseStatus.label}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gated Answer Key & Review Section */}
      <Card>
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Question Review & Answer Key</CardTitle>
          <CardDescription>{releaseStatus.reason}</CardDescription>
        </CardHeader>

        {!releaseStatus.answerKeyAllowed ? (
          <CardContent className="py-12 flex flex-col items-center text-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted text-muted-foreground">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              Correct answers are currently withheld
            </h3>
            <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
              {releaseStatus.reason} Your submitted score summary is shown above, and detailed
              answer keys will unlock automatically when permitted.
            </p>
          </CardContent>
        ) : (
          <CardContent className="divide-y divide-border p-0">
            {assessment.questions.map((question, qIndex) => {
              const outcome = attempt.questionOutcomes.find(
                (o) => o.questionId === question.id
              );
              const selectedIds = outcome?.selectedOptionIds ?? attempt.answers[question.id] ?? [];
              const status = outcome?.status ?? (selectedIds.length === 0 ? 'unanswered' : 'incorrect');
              const marksAwarded = outcome?.marksAwarded ?? 0;

              return (
                <div key={question.id} className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                        <span className="font-semibold text-foreground tabular-nums">
                          Question {qIndex + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{question.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {marksAwarded > 0 ? `+${marksAwarded}` : marksAwarded} / {question.marks} marks
                        </span>
                      </div>
                      <p className="text-sm sm:text-base font-medium text-foreground leading-relaxed">
                        {question.prompt}
                      </p>
                    </div>

                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0',
                        status === 'correct'
                          ? 'text-emerald-700'
                          : status === 'incorrect'
                            ? 'text-red-700'
                            : 'text-slate-600'
                      )}
                    >
                      {status === 'correct' && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                      {status === 'incorrect' && <XCircle className="h-4 w-4" aria-hidden="true" />}
                      {status === 'unanswered' && <MinusCircle className="h-4 w-4" aria-hidden="true" />}
                      {status === 'correct'
                        ? 'Correct'
                        : status === 'incorrect'
                          ? 'Incorrect'
                          : 'Unanswered'}
                    </span>
                  </div>

                  {question.imageUrl && (
                    <div className="overflow-hidden rounded-lg border border-border bg-slate-50 p-3">
                      <img
                        src={question.imageUrl}
                        alt={question.imageCaption ?? 'Question reference diagram'}
                        referrerPolicy="no-referrer"
                        className="mx-auto max-h-56 w-auto object-contain rounded"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {question.options.map((option, optIdx) => {
                      const wasSelected = selectedIds.includes(option.id);
                      const isCorrect = option.isCorrect;
                      const letter = OPTION_LETTERS[optIdx] ?? String(optIdx + 1);

                      return (
                        <div
                          key={option.id}
                          className={cn(
                            'flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm',
                            isCorrect
                              ? 'border-emerald-300 bg-emerald-50/70 text-emerald-950'
                              : wasSelected && !isCorrect
                                ? 'border-red-300 bg-red-50/70 text-red-950'
                                : 'border-border bg-card text-muted-foreground'
                          )}
                        >
                          <span className="font-mono text-xs font-semibold pt-0.5 shrink-0">
                            {letter}.
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="text-foreground">{option.text}</div>
                            {(isCorrect || wasSelected) && (
                              <div className="mt-1 text-xs font-medium flex flex-wrap items-center gap-x-2">
                                {isCorrect && (
                                  <span className="text-emerald-700 inline-flex items-center gap-1">
                                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                    Correct answer
                                  </span>
                                )}
                                {wasSelected && !isCorrect && (
                                  <span className="text-red-700 inline-flex items-center gap-1">
                                    <XCircle className="h-3 w-3" aria-hidden="true" />
                                    Your selection
                                  </span>
                                )}
                                {wasSelected && isCorrect && (
                                  <span className="text-emerald-700">· Your selection</span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {question.explanation && (
                    <div className="rounded-md bg-muted/60 px-4 py-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                      <span className="font-semibold text-foreground">Explanation: </span>
                      {question.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </CardContent>
        )}
      </Card>
    </div>
  );
}
