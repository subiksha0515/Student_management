import { Link } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Checkbox } from '@/src/components/ui/checkbox';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import { PasswordInput } from './PasswordInput';
import { studentLoginSchema, type StudentLoginFormValues } from '@/src/utils/validation';

interface StudentLoginFormProps {
  onSubmit: (values: StudentLoginFormValues) => Promise<void>;
  serverError: string | null;
  onClearServerError: () => void;
}

export function StudentLoginForm({
  onSubmit,
  serverError,
  onClearServerError,
}: StudentLoginFormProps) {
  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<StudentLoginFormValues>({
    resolver: zodResolver(studentLoginSchema) as never,
    defaultValues: {
      identifier: '',
      password: '',
      rememberMe: true,
    },
  });

  const fillDemoById = () => {
    onClearServerError();
    setValue('identifier', 'MRD-2026-0412', { shouldValidate: true });
    setValue('password', 'password123', { shouldValidate: true });
  };

  const fillDemoByEmail = () => {
    onClearServerError();
    setValue('identifier', 'm.patel@meridian.edu', { shouldValidate: true });
    setValue('password', 'password123', { shouldValidate: true });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4"
      noValidate
      onChange={onClearServerError}
    >
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-[#fecaca] bg-[#fef2f2] px-3.5 py-3 text-sm text-[#991b1b]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{serverError}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="student-identifier" className="text-[#0F2544]">
          Student ID or registered email
        </Label>
        <Input
          id="student-identifier"
          type="text"
          autoComplete="username"
          placeholder="MRD-2026-0412 or you@meridian.edu"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.identifier)}
          className={errors.identifier ? 'border-destructive focus-visible:ring-destructive' : ''}
          {...register('identifier')}
        />
        {errors.identifier && (
          <p role="alert" className="text-xs text-destructive">
            {errors.identifier.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="student-password" className="text-[#0F2544]">
          Password
        </Label>
        <PasswordInput
          id="student-password"
          autoComplete="current-password"
          placeholder="Enter your password"
          disabled={isSubmitting}
          aria-invalid={Boolean(errors.password)}
          className={errors.password ? 'border-destructive focus-visible:ring-destructive' : ''}
          {...register('password')}
        />
        {errors.password && (
          <p role="alert" className="text-xs text-destructive">
            {errors.password.message}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <Controller
          name="rememberMe"
          control={control}
          render={({ field }) => (
            <label className="inline-flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
              <Checkbox
                checked={Boolean(field.value)}
                disabled={isSubmitting}
                onCheckedChange={(checked) => field.onChange(Boolean(checked))}
              />
              <span>Remember me</span>
            </label>
          )}
        />
        <Link
          to="/forgot-password?portal=student"
          className="text-sm font-medium text-[#0F2544] hover:text-[#1D4ED8] hover:underline whitespace-nowrap"
        >
          Forgot password?
        </Link>
      </div>

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className="w-full h-10 bg-[#0F2544] text-white hover:bg-[#173663]"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          'Sign in to Student Portal'
        )}
      </Button>

      <div className="rounded-md border border-border bg-[#f8fafc] px-3.5 py-3 text-xs text-muted-foreground space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-medium text-[#0F2544]">Sample student credentials</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={fillDemoById}
              className="font-medium text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
            >
              Fill ID
            </button>
            <button
              type="button"
              onClick={fillDemoByEmail}
              className="font-medium text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
            >
              Fill Email
            </button>
          </div>
        </div>
        <div className="font-mono text-[11px] space-y-0.5">
          <div>ID: MRD-2026-0412 · Email: m.patel@meridian.edu</div>
          <div>Password: password123</div>
        </div>
      </div>
    </form>
  );
}
