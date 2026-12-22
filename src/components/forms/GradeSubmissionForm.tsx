import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import type { Submission } from '@/src/types';
import {
  gradeSubmissionSchema,
  type GradeSubmissionFormValues,
} from '@/src/utils/validation';

interface GradeSubmissionFormProps {
  submission: Submission;
  onSubmit: (values: GradeSubmissionFormValues) => void;
  onCancel?: () => void;
}

export function GradeSubmissionForm({
  submission,
  onSubmit,
  onCancel,
}: GradeSubmissionFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<GradeSubmissionFormValues>({
    resolver: zodResolver(gradeSubmissionSchema) as never,
    defaultValues: {
      score: submission.score ?? Math.round(submission.maxScore * 0.85),
      feedback: submission.feedback || '',
    },
  });

  const handleValidatedSubmit = (values: GradeSubmissionFormValues) => {
    if (values.score > submission.maxScore) {
      setError('score', {
        message: `Score cannot exceed ${submission.maxScore} points.`,
      });
      return;
    }
    onSubmit(values);
  };

  return (
    <form onSubmit={handleSubmit(handleValidatedSubmit)} className="space-y-4" noValidate>
      <div className="rounded-md bg-muted/70 px-4 py-3 text-sm space-y-0.5">
        <div className="font-medium text-foreground">{submission.studentName}</div>
        <div className="text-xs text-muted-foreground">
          {submission.courseCode} · {submission.assessmentTitle}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="grade-score">
          Score (out of <span className="tabular-nums">{submission.maxScore}</span>)
        </Label>
        <Input
          id="grade-score"
          type="number"
          min={0}
          max={submission.maxScore}
          step="0.5"
          className="max-w-[160px] font-mono tabular-nums"
          {...register('score')}
        />
        {errors.score && (
          <p className="text-xs text-destructive">{errors.score.message}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="grade-feedback">Reviewer feedback</Label>
        <Textarea
          id="grade-feedback"
          rows={4}
          placeholder="Highlight strengths and specific areas for improvement."
          {...register('feedback')}
        />
        {errors.feedback && (
          <p className="text-xs text-destructive">{errors.feedback.message}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit">Save grade</Button>
      </div>
    </form>
  );
}
