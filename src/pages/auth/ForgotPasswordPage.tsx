import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  ADMIN_ILLUSTRATION_URL,
  AuthLayout,
  STUDENT_ILLUSTRATION_URL,
} from '@/src/layouts/AuthLayout';
import { ForgotPasswordForm } from '@/src/components/forms/ForgotPasswordForm';
import { Button } from '@/src/components/ui/button';
import { useAuth } from '@/src/hooks/useAuth';
import type { ForgotPasswordFormValues } from '@/src/utils/validation';

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const portalParam = searchParams.get('portal');
  const isAdminContext = portalParam === 'admin';
  const backPath = isAdminContext ? '/admin/login' : '/student/login';
  const backLabel = isAdminContext ? 'Back to Admin Login' : 'Back to Student Login';

  const { requestPasswordReset } = useAuth();
  const [maskedTarget, setMaskedTarget] = useState<string | null>(null);

  const handleSubmit = async (values: ForgotPasswordFormValues) => {
    try {
      const result = await requestPasswordReset(values.identifier);
      setMaskedTarget(result.maskedTarget);
      toast.success('Reset instructions sent', {
        description: `Check ${result.maskedTarget} for your mock reset link.`,
      });
    } catch {
      toast.error('Could not process reset request. Please try again.');
    }
  };

  return (
    <AuthLayout
      illustrationSrc={isAdminContext ? ADMIN_ILLUSTRATION_URL : STUDENT_ILLUSTRATION_URL}
      illustrationAlt="Minimalist navy and white academic illustration"
      panelTitle="Account recovery, handled securely."
      panelDescription="Reset links are verified against your institutional record and expire automatically to protect assessment integrity."
      title={maskedTarget ? 'Check your inbox' : 'Reset your password'}
      subtitle={
        maskedTarget
          ? `If an account matches your request, we have sent password reset instructions to ${maskedTarget}.`
          : isAdminContext
            ? 'Enter the institutional email tied to your administrator account.'
            : 'Enter your Student ID or registered email address to receive a reset link.'
      }
      footer={
        <div className="flex flex-col items-center gap-2">
          <Link
            to={backPath}
            className="inline-flex items-center gap-1.5 font-medium text-[#0F2544] hover:text-[#1D4ED8] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {backLabel}
          </Link>
          <span className="text-xs text-muted-foreground">
            Need the other portal?{' '}
            <Link
              to={isAdminContext ? '/student/login' : '/admin/login'}
              className="font-medium text-foreground hover:underline"
            >
              {isAdminContext ? 'Student Login' : 'Admin Login'}
            </Link>
          </span>
        </div>
      }
    >
      {maskedTarget ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-md border border-[#bbf7d0] bg-[#f0fdf4] p-4 text-sm text-[#166534]">
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <div className="font-medium">Reset link queued (demo)</div>
              <p className="text-xs text-[#166534]/90 leading-relaxed">
                This frontend stage simulates email delivery. When the backend API is connected, a signed one-time token will be emailed to the verified address.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full h-10"
            onClick={() => setMaskedTarget(null)}
          >
            Send another request
          </Button>
        </div>
      ) : (
        <ForgotPasswordForm
          isAdminContext={isAdminContext}
          onSubmit={handleSubmit}
        />
      )}
    </AuthLayout>
  );
}
