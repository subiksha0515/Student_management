import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import {
  STUDENT_BATCHES,
  STUDENT_DEPARTMENTS,
  STUDENT_SECTIONS,
  STUDENT_YEARS,
} from '@/src/data/mockUsers';
import { AccountStatus, type User } from '@/src/types';
import { studentFormSchema, type StudentFormValues } from '@/src/utils/validation';

interface StudentFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  student?: User | null;
  onSave: (values: StudentFormValues, existingId?: string) => void;
}

const DEFAULT_VALUES: StudentFormValues = {
  studentId: '',
  name: '',
  email: '',
  department: STUDENT_DEPARTMENTS[0],
  year: '1st Year',
  section: 'A',
  batch: '2026–2030',
  accountStatus: AccountStatus.ACTIVE,
  phone: '',
};

export function StudentFormModal({
  open,
  onOpenChange,
  student,
  onSave,
}: StudentFormModalProps) {
  const isEditing = Boolean(student);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<StudentFormValues>({
    resolver: zodResolver(studentFormSchema) as never,
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (student) {
      reset({
        studentId: student.studentId ?? '',
        name: student.name,
        email: student.email,
        department: student.department,
        year: student.year ?? '1st Year',
        section: student.section ?? 'A',
        batch: student.batch ?? '2026–2030',
        accountStatus: student.accountStatus ?? AccountStatus.ACTIVE,
        phone: student.phone ?? '',
      });
    } else {
      reset(DEFAULT_VALUES);
    }
  }, [open, student, reset]);

  const handleFormSubmit = (values: StudentFormValues) => {
    setFormError(null);
    try {
      onSave(values, student?.id);
      onOpenChange(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to save student record.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit student details' : 'Add new student'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update academic enrollment and account status information.'
              : 'Enter the student profile details to add them to the institutional roster.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stu-form-id">Student ID</Label>
              <Input
                id="stu-form-id"
                placeholder="MRD-2026-0512"
                className="font-mono"
                {...register('studentId')}
              />
              {errors.studentId && (
                <p className="text-xs text-destructive">{errors.studentId.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-form-status">Account Status</Label>
              <Controller
                name="accountStatus"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="stu-form-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={AccountStatus.ACTIVE}>Active</SelectItem>
                      <SelectItem value={AccountStatus.INACTIVE}>Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stu-form-name">Full Name</Label>
              <Input
                id="stu-form-name"
                placeholder="Jordan Patel"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-form-email">Email</Label>
              <Input
                id="stu-form-email"
                type="email"
                placeholder="j.patel@meridian.edu"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="stu-form-dept">Department</Label>
              <Controller
                name="department"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="stu-form-dept">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STUDENT_DEPARTMENTS.map((dept) => (
                        <SelectItem key={dept} value={dept}>
                          {dept}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-form-phone">Phone (optional)</Label>
              <Input
                id="stu-form-phone"
                type="tel"
                placeholder="+1 (555) 201-4490"
                {...register('phone')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="stu-form-year">Year</Label>
              <Controller
                name="year"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="stu-form-year">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STUDENT_YEARS.map((year) => (
                        <SelectItem key={year} value={year}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-form-section">Section</Label>
              <Controller
                name="section"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="stu-form-section">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STUDENT_SECTIONS.map((section) => (
                        <SelectItem key={section} value={section}>
                          Section {section}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="stu-form-batch">Batch</Label>
              <Controller
                name="batch"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="stu-form-batch">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STUDENT_BATCHES.map((batch) => (
                        <SelectItem key={batch} value={batch}>
                          {batch}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-[#0F2544] text-white hover:bg-[#173663]"
            >
              {isEditing ? 'Save changes' : 'Add student'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
