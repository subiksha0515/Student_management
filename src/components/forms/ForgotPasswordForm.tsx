import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '@/src/utils/validation';

interface ForgotPasswordFormProps {
  isAdminContext: boolean;
  onSubmit: (values: ForgotPasswordFormValues) => Promise<void>;
}

export function ForgotPasswordForm({
  isAdminContext,
  onSubmit,
}: ForgotPasswordFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema) as never,
    defaultValues: {
      identifier: '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="reset-identifier" className="text-[#0F2544]">
          {isAdminContext ? 'Registered email address' : 'Student ID or registered email'}
        </Label>
        <Input
          id="reset-identifier"
          type="text"
          autoComplete="username"
          placeholder={
            isAdminContext ? 'admin@meridian.edu' : 'MRD-2026-0412 or you@meridian.edu'
          }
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

      <Button
        type="submit"
        size="lg"
        disabled={isSubmitting}
        className="w-full h-10 bg-[#0F2544] text-white hover:bg-[#173663]"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Sending reset link…
          </>
        ) : (
          'Send reset instructions'
        )}
      </Button>
    </form>
  );
}
