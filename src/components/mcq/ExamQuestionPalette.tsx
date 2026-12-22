import { Flag } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import type { StudentExamQuestion } from '@/src/types';
import { cn } from '@/src/utils/cn';

interface ExamQuestionPaletteProps {
  questions: StudentExamQuestion[];
  currentIndex: number;
  answers: Record<string, string[]>;
  markedForReview: string[];
  onJump: (index: number) => void;
  onRequestSubmit: () => void;
}

export function ExamQuestionPalette({
  questions,
  currentIndex,
  answers,
  markedForReview,
  onJump,
  onRequestSubmit,
}: ExamQuestionPaletteProps) {
  const answeredCount = questions.filter((q) => (answers[q.id]?.length ?? 0) > 0).length;
  const markedCount = questions.filter((q) => markedForReview.includes(q.id)).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <h2 className="text-sm font-semibold text-foreground">Question Palette</h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {answeredCount} / {questions.length} answered
        </span>
      </div>

      {/* Numbered navigation grid */}
      <div
        className="grid grid-cols-5 gap-2"
        role="navigation"
        aria-label="Question navigation palette"
      >
        {questions.map((question, index) => {
          const isCurrent = index === currentIndex;
          const isAnswered = (answers[question.id]?.length ?? 0) > 0;
          const isMarked = markedForReview.includes(question.id);

          const statusLabel = isMarked && isAnswered
            ? 'answered and marked for review'
            : isMarked
              ? 'marked for review'
              : isAnswered
                ? 'answered'
                : 'unanswered';

          return (
            <button
              key={question.id}
              type="button"
              onClick={() => onJump(index)}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Question ${index + 1}, ${statusLabel}`}
              className={cn(
                'relative flex h-11 items-center justify-center rounded-md border text-sm font-medium font-mono tabular-nums transition-colors cursor-pointer',
                isCurrent && 'ring-2 ring-[#0F2544] ring-offset-2 ring-offset-card',
                isMarked && isAnswered
                  ? 'bg-amber-50 border-amber-400 text-amber-900 hover:bg-amber-100'
                  : isMarked
                    ? 'bg-amber-50/70 border-amber-400 text-amber-800 hover:bg-amber-100'
                    : isAnswered
                      ? 'bg-[#0F2544] border-[#0F2544] text-white hover:bg-[#173661]'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              )}
            >
              <span>{index + 1}</span>
              {isMarked && (
                <Flag
                  className={cn(
                    'h-2.5 w-2.5 absolute top-1 right-1',
                    isAnswered ? 'text-amber-700 fill-amber-700' : 'text-amber-600'
                  )}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Live counts summary */}
      <div className="grid grid-cols-3 gap-2 rounded-lg border border-border bg-muted/40 p-3 text-center">
        <div>
          <div className="text-base font-semibold font-mono tabular-nums text-foreground">
            {answeredCount}
          </div>
          <div className="text-xs text-muted-foreground">Answered</div>
        </div>
        <div className="border-x border-border">
          <div className="text-base font-semibold font-mono tabular-nums text-foreground">
            {unansweredCount}
          </div>
          <div className="text-xs text-muted-foreground">Unanswered</div>
        </div>
        <div>
          <div className="text-base font-semibold font-mono tabular-nums text-amber-700">
            {markedCount}
          </div>
          <div className="text-xs text-muted-foreground">Review</div>
        </div>
      </div>

      {/* Legend */}
      <div className="space-y-2 text-xs text-muted-foreground border-t border-border pt-4">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#0F2544] bg-[#0F2544] text-[10px] font-mono text-white"
            aria-hidden="true"
          >
            1
          </span>
          <span>Answered</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded border border-slate-200 bg-white text-[10px] font-mono text-slate-700"
            aria-hidden="true"
          >
            2
          </span>
          <span>Unanswered</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className="relative inline-flex h-5 w-5 items-center justify-center rounded border border-amber-400 bg-amber-50 text-[10px] font-mono text-amber-800"
            aria-hidden="true"
          >
            3
            <Flag className="h-2 w-2 absolute -top-0.5 -right-0.5 text-amber-600" />
          </span>
          <span>Marked for review</span>
        </div>
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded border border-slate-300 bg-white ring-2 ring-[#0F2544] ring-offset-1 text-[10px] font-mono text-foreground"
            aria-hidden="true"
          >
            4
          </span>
          <span>Current question</span>
        </div>
      </div>

      <Button
        onClick={onRequestSubmit}
        className="w-full bg-[#0F2544] text-white hover:bg-[#173661] h-11"
      >
        Finish & Submit Exam
      </Button>
    </div>
  );
}
