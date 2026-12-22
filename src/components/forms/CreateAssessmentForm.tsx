import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { Textarea } from '@/src/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { AssessmentStatus, AssessmentType, type Course } from '@/src/types';
import {
  createAssessmentSchema,
  type CreateAssessmentFormValues,
} from '@/src/utils/validation';

interface CreateAssessmentFormProps {
  courses: Course[];
  onSubmit: (values: CreateAssessmentFormValues) => void;
  onCancel?: () => void;
}

export function CreateAssessmentForm({
  courses,
  onSubmit,
  onCancel,
}: CreateAssessmentFormProps) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateAssessmentFormValues>({
    resolver: zodResolver(createAssessmentSchema) as never,
    defaultValues: {
      title: '',
      courseId: courses[0]?.id ?? '',
      type: AssessmentType.ASSIGNMENT,
      status: AssessmentStatus.DRAFT,
      dueDate: '2027-01-08',
      totalPoints: 100,
      weightPercent: 15,
      durationMinutes: 60,
      instructions: '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="asm-title">Assessment title</Label>
        <Input
          id="asm-title"
          placeholder="e.g., Linear Regression Lab Evaluation"
          {...register('title')}
        />
        {errors.title && (
          <p className="text-xs text-destructive">{errors.title.message}</p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="asm-course">Course</Label>
          <Controller
            name="courseId"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="asm-course">
                  <SelectValue placeholder="Select course" />
                </SelectTrigger>
                <SelectContent>
                  {courses.map((course) => (
                    <SelectItem key={course.id} value={course.id}>
                      {course.code} — {course.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.courseId && (
            <p className="text-xs text-destructive">{errors.courseId.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="asm-type">Assessment type</Label>
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="asm-type">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {Object.values(AssessmentType).map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="asm-due">Due date</Label>
          <Input id="asm-due" type="date" {...register('dueDate')} />
          {errors.dueDate && (
            <p className="text-xs text-destructive">{errors.dueDate.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="asm-points">Total points</Label>
          <Input
            id="asm-points"
            type="number"
            min={10}
            max={500}
            className="tabular-nums"
            {...register('totalPoints')}
          />
          {errors.totalPoints && (
            <p className="text-xs text-destructive">{errors.totalPoints.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="asm-weight">Course weight (%)</Label>
          <Input
            id="asm-weight"
            type="number"
            min={1}
            max={60}
            className="tabular-nums"
            {...register('weightPercent')}
          />
          {errors.weightPercent && (
            <p className="text-xs text-destructive">{errors.weightPercent.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="asm-status">Initial status</Label>
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="asm-status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={AssessmentStatus.DRAFT}>Draft</SelectItem>
                  <SelectItem value={AssessmentStatus.SCHEDULED}>Scheduled</SelectItem>
                  <SelectItem value={AssessmentStatus.PUBLISHED}>Published</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="asm-duration">Time limit (minutes, optional)</Label>
          <Input
            id="asm-duration"
            type="number"
            min={0}
            max={360}
            placeholder="0 for untimed"
            className="tabular-nums"
            {...register('durationMinutes')}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="asm-instructions">Instructions for students</Label>
        <Textarea
          id="asm-instructions"
          rows={3}
          placeholder="Outline deliverables, formatting requirements, and evaluation criteria."
          {...register('instructions')}
        />
        {errors.instructions && (
          <p className="text-xs text-destructive">{errors.instructions.message}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={isSubmitting}>
          Create assessment
        </Button>
      </div>
    </form>
  );
}
