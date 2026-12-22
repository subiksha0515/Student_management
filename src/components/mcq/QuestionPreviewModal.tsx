import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import { Checkbox } from '@/src/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { QuestionType, type McqQuestion } from '@/src/types';
import { cn } from '@/src/utils/cn';

interface QuestionPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  question: McqQuestion | null;
}

export function QuestionPreviewModal({
  open,
  onOpenChange,
  question,
}: QuestionPreviewModalProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedIds([]);
      setShowAnswer(false);
    }
  }, [open, question]);

  if (!question) return null;

  const isMulti = question.type === QuestionType.MULTIPLE_CHOICE;

  const toggleOption = (id: string) => {
    if (isMulti) {
      setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    } else {
      setSelectedIds([id]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mb-1">
            <span>{question.category}</span>
            <span aria-hidden="true">·</span>
            <span>{question.type}</span>
            <span aria-hidden="true">·</span>
            <span>{question.difficulty}</span>
          </div>
          <DialogTitle>Question preview</DialogTitle>
          <DialogDescription>
            Student-facing rendering with interactive option selection.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="info">{question.marks} marks</Badge>
            {question.negativeMarking && (
              <Badge variant="warning">-{question.negativeMarksValue} negative marking</Badge>
            )}
          </div>

          <p className="text-sm font-medium text-foreground leading-relaxed">
            {question.prompt}
          </p>

          {question.imageUrl && (
            <figure className="overflow-hidden rounded-md border border-border bg-[#f8fafc] p-3">
              <img
                src={question.imageUrl}
                alt={question.imageCaption ?? 'Question diagram'}
                referrerPolicy="no-referrer"
                className="mx-auto max-h-56 object-contain"
              />
              {question.imageCaption && (
                <figcaption className="mt-2 text-center text-xs text-muted-foreground">
                  {question.imageCaption}
                </figcaption>
              )}
            </figure>
          )}

          <div className="space-y-2">
            {question.options.map((opt, idx) => {
              const isSelected = selectedIds.includes(opt.id);
              const highlightCorrect = showAnswer && opt.isCorrect;

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleOption(opt.id)}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer',
                    highlightCorrect
                      ? 'border-[#15803d] bg-[#f0fdf4] text-[#166534]'
                      : isSelected
                        ? 'border-[#0F2544] bg-[#0F2544]/5 text-[#0F2544]'
                        : 'border-border bg-card text-foreground hover:bg-muted/60'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isMulti ? (
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => toggleOption(opt.id)}
                        onClick={(e) => e.stopPropagation()}
                      />
                    ) : (
                      <span
                        className={cn(
                          'flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                          isSelected ? 'border-[#0F2544] bg-[#0F2544]' : 'border-input bg-card'
                        )}
                      >
                        {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    )}
                    <span className="font-mono text-xs text-muted-foreground shrink-0">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <span className="min-w-0">{opt.text}</span>
                  </div>
                  {highlightCorrect && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803d]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {showAnswer && question.explanation && (
            <div className="rounded-md border border-[#bfdbfe] bg-[#eff6ff] px-3.5 py-3 text-xs text-[#1e3a8a] leading-relaxed">
              <span className="font-semibold">Explanation: </span>
              {question.explanation}
            </div>
          )}
        </div>

        <DialogFooter className="sm:justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAnswer((prev) => !prev)}
          >
            {showAnswer ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Hide answer key
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                Reveal answer key
              </>
            )}
          </Button>
          <Button onClick={() => onOpenChange(false)}>Close preview</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
