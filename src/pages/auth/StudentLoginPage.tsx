import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AuthLayout,
  STUDENT_ILLUSTRATION_URL,
} from '@/src/layouts/AuthLayout';
import { StudentLoginForm } from '@/src/components/forms/StudentLoginForm';
import { AuthPortalSwitch } from './AuthPortalSwitch';
import { useAuth } from '@/src/hooks/useAuth';
import { AuthError } from '@/src/services/authService';
import type { StudentLoginFormValues } from '@/src/utils/validation';

export function StudentLoginPage() {
  const navigate = useNavigate();
  const { loginStudent } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (values: StudentLoginFormValues) => {
    setServerError(null);
    try {
      const user = await loginStudent({
        identifier: values.identifier,
        password: values.password,
        rememberMe: values.rememberMe,
      });
      toast.success('Signed in to Student Portal', {
        description: `Welcome back, ${user.name}.`,
      });
      navigate('/student', { replace: true });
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
      illustrationSrc={STUDENT_ILLUSTRATION_URL}
      illustrationAlt="Minimalist navy and white academic illustration showing open textbook, notebook, calendar, compass, and upward progress line"
      panelTitle="Stay on top of every assessment and milestone."
      panelDescription="Check upcoming exam dates, read grading rubrics, track course progress, and review detailed instructor feedback in one place."
      title="Student Sign In"
      subtitle="Use your Student ID or registered institutional email to access your coursework."
      portalSwitch={<AuthPortalSwitch active="student" />}
      footer={
        <>
          New student?{' '}
          <Link to="/register" className="font-medium text-[#0F2544] hover:text-[#1D4ED8] hover:underline">
            Create student account
          </Link>
        </>
      }
    >
      <StudentLoginForm
        onSubmit={handleSubmit}
        serverError={serverError}
        onClearServerError={() => setServerError(null)}
      />
    </AuthLayout>
  );
}
