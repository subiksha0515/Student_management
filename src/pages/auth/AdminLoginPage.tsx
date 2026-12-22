import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ADMIN_ILLUSTRATION_URL,
  AuthLayout,
} from '@/src/layouts/AuthLayout';
import { AdminLoginForm } from '@/src/components/forms/AdminLoginForm';
import { AuthPortalSwitch } from './AuthPortalSwitch';
import { useAuth } from '@/src/hooks/useAuth';
import { AuthError } from '@/src/services/authService';
import type { AdminLoginFormValues } from '@/src/utils/validation';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginAdmin } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (values: AdminLoginFormValues) => {
    setServerError(null);
    try {
      const user = await loginAdmin({
        email: values.email,
        password: values.password,
        rememberMe: values.rememberMe,
      });
      toast.success('Signed in to Admin Portal', {
        description: `Welcome back, ${user.name}.`,
      });
      navigate('/admin', { replace: true });
    } catch (error) {
      const message =
        error instanceof AuthError
          ? error.message
          : 'Unable to sign in right now. Please try again.';
      setServerError(message);
      toast.error('Sign-in failed', { description: message });
    }
  };

  return (
    <AuthLayout
      illustrationSrc={ADMIN_ILLUSTRATION_URL}
      illustrationAlt="Minimalist navy and white academic illustration showing assessment sheets, library arches, and performance charts"
      panelTitle="Coordinate assessments with clarity and precision."
      panelDescription="Publish exams, manage rubric-based grading queues, oversee student rosters, and review cohort analytics from the administrative workspace."
      title="Admin Sign In"
      subtitle="Enter your institutional administrator email and password to continue."
      portalSwitch={<AuthPortalSwitch active="admin" />}
      footer={
        <span className="text-xs text-muted-foreground">
          Administrator accounts are provisioned by the Office of the Registrar.
        </span>
      }
    >
      <AdminLoginForm
        onSubmit={handleSubmit}
        serverError={serverError}
        onClearServerError={() => setServerError(null)}
      />
    </AuthLayout>
  );
}
