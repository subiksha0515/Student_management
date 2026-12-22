import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  AuthLayout,
  STUDENT_ILLUSTRATION_URL,
} from '@/src/layouts/AuthLayout';
import { RegisterForm } from '@/src/components/forms/RegisterForm';
import { useAuth } from '@/src/hooks/useAuth';
import { AuthError } from '@/src/services/authService';
import type { RegisterFormValues } from '@/src/utils/validation';

export function RegisterPage() {
  const navigate = useNavigate();
  const { registerStudent } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const handleSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const user = await registerStudent({
        fullName: values.fullName,
        email: values.email,
        department: values.department,
        password: values.password,
      });
      toast.success('Student account created', {
        description: `Assigned ID ${user.studentId}. Welcome, ${user.name}.`,
      });
      navigate('/student', { replace: true });
    } catch (error) {
      const message =
        error instanceof AuthError
          ? error.message
          : 'Unable to create your account right now.';
      setServerError(message);
      toast.error('Registration failed', { description: message });
    }
  };

  return (
    <AuthLayout
      illustrationSrc={STUDENT_ILLUSTRATION_URL}
      illustrationAlt="Minimalist navy and white academic illustration showing open textbook, notebook, calendar, compass, and upward progress line"
      panelTitle="Begin your academic assessment workspace."
      panelDescription="Create a verified student profile to track deadlines, review rubrics, and receive structured feedback throughout the semester."
      title="Student registration"
      subtitle="Enroll with your institutional email to access the Student Portal."
      footer={
        <>
          Already registered?{' '}
          <Link
            to="/student/login"
            className="font-medium text-[#0F2544] hover:text-[#1D4ED8] hover:underline"
          >
            Student Sign In
          </Link>
        </>
      }
    >
      <RegisterForm
        onSubmit={handleSubmit}
        serverError={serverError}
        onClearServerError={() => setServerError(null)}
      />
    </AuthLayout>
  );
}
