import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '@/src/layouts/admin/AdminLayout';
import { StudentLayout } from '@/src/layouts/student/StudentLayout';
import { AdminLoginPage } from '@/src/pages/auth/AdminLoginPage';
import { StudentLoginPage } from '@/src/pages/auth/StudentLoginPage';
import { ForgotPasswordPage } from '@/src/pages/auth/ForgotPasswordPage';
import { RegisterPage } from '@/src/pages/auth/RegisterPage';
import { AdminDashboardPage } from '@/src/pages/admin/AdminDashboardPage';
import { AdminStudentsPage } from '@/src/pages/admin/AdminStudentsPage';
import { AdminStudentDetailPage } from '@/src/pages/admin/AdminStudentDetailPage';
import { AdminMcqPage } from '@/src/pages/admin/AdminMcqPage';
import { AdminMcqCreatePage } from '@/src/pages/admin/AdminMcqCreatePage';
import { AdminCodingPage } from '@/src/pages/admin/AdminCodingPage';
import { AdminCodingEditorPage } from '@/src/pages/admin/AdminCodingEditorPage';
import { AdminQuestionBankPage } from '@/src/pages/admin/AdminQuestionBankPage';
import { AdminSchedulePage } from '@/src/pages/admin/AdminSchedulePage';
import { AdminProjectsPage } from '@/src/pages/admin/AdminProjectsPage';
import { AdminResultsPage } from '@/src/pages/admin/AdminResultsPage';
import { AdminSettingsPage } from '@/src/pages/admin/AdminSettingsPage';
import { AdminAssessmentDetailPage } from '@/src/pages/admin/AdminAssessmentDetailPage';
import { StudentDashboardPage } from '@/src/pages/student/StudentDashboardPage';
import { StudentAssessmentsPage } from '@/src/pages/student/StudentAssessmentsPage';
import { StudentUpcomingExamsPage } from '@/src/pages/student/StudentUpcomingExamsPage';
import { StudentActiveExamPage } from '@/src/pages/student/StudentActiveExamPage';
import { StudentMcqResultPage } from '@/src/pages/student/StudentMcqResultPage';
import { StudentCodingExamsPage } from '@/src/pages/student/StudentCodingExamsPage';
import { StudentCodingWorkspacePage } from '@/src/pages/student/StudentCodingWorkspacePage';
import { StudentGradesPage } from '@/src/pages/student/StudentGradesPage';
import { StudentProjectsPage } from '@/src/pages/student/StudentProjectsPage';
import { StudentSchedulePage } from '@/src/pages/student/StudentSchedulePage';
import { StudentProfilePage } from '@/src/pages/student/StudentProfilePage';
import { NotificationsPage } from '@/src/pages/common/NotificationsPage';
import { useAuth } from '@/src/hooks/useAuth';
import { UserRole } from '@/src/types';
import { ProtectedRoute } from './ProtectedRoute';

function HomeRedirect() {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated || !user) return <Navigate to="/student/login" replace />;
  return (
    <Navigate
      to={user.role === UserRole.STUDENT ? '/student' : '/admin'}
      replace
    />
  );
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />

        {/* Dedicated public authentication routes */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/student/login" element={<StudentLoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<Navigate to="/student/login" replace />} />

        {/* Protected Admin Portal */}
        <Route
          element={
            <ProtectedRoute
              allowedRole={UserRole.ADMIN}
              loginPath="/admin/login"
            />
          }
        >
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="students" element={<AdminStudentsPage />} />
            <Route path="students/:studentId" element={<AdminStudentDetailPage />} />
            <Route path="mcq-assessments" element={<AdminMcqPage />} />
            <Route path="mcq-assessments/create" element={<AdminMcqCreatePage />} />
            <Route path="mcq-assessments/edit/:assessmentId" element={<AdminMcqCreatePage />} />
            <Route path="coding-assessments" element={<AdminCodingPage />} />
            <Route path="coding-assessments/create" element={<AdminCodingEditorPage />} />
            <Route path="coding-assessments/edit/:questionId" element={<AdminCodingEditorPage />} />
            <Route path="question-bank" element={<AdminQuestionBankPage />} />
            <Route path="schedule" element={<AdminSchedulePage />} />
            <Route path="projects" element={<AdminProjectsPage />} />
            <Route path="results" element={<AdminResultsPage />} />
            <Route path="assessments/:assessmentType/:assessmentId" element={<AdminAssessmentDetailPage />} />
            <Route path="notifications" element={<NotificationsPage role="admin" />} />
            <Route path="settings" element={<AdminSettingsPage />} />

            {/* Clean redirects for legacy/alias paths */}
            <Route path="assessments" element={<Navigate to="/admin/mcq-assessments" replace />} />
            <Route path="submissions" element={<Navigate to="/admin/projects" replace />} />
            <Route path="analytics" element={<Navigate to="/admin/results" replace />} />
            <Route path="components" element={<Navigate to="/admin" replace />} />
          </Route>
        </Route>

        {/* Protected Student Portal */}
        <Route
          element={
            <ProtectedRoute
              allowedRole={UserRole.STUDENT}
              loginPath="/student/login"
            />
          }
        >
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<StudentDashboardPage />} />
            <Route path="mcq-exams" element={<StudentUpcomingExamsPage />} />
            <Route path="mcq-exams/:assessmentId/result" element={<StudentMcqResultPage />} />
            <Route path="coding-exams" element={<StudentCodingExamsPage />} />
            <Route path="projects" element={<StudentProjectsPage />} />
            <Route path="assessments" element={<StudentAssessmentsPage />} />
            <Route path="grades" element={<StudentGradesPage />} />
            <Route path="schedule" element={<StudentSchedulePage />} />
            <Route path="notifications" element={<NotificationsPage role="student" />} />
            <Route path="profile" element={<StudentProfilePage defaultTab="profile" />} />
            <Route path="settings" element={<StudentProfilePage defaultTab="appearance" />} />
          </Route>

          {/* Full-screen distraction-free active exam interfaces */}
          <Route
            path="/student/mcq-exams/:assessmentId/take"
            element={<StudentActiveExamPage />}
          />
          <Route
            path="/student/coding-exams/:questionId"
            element={<StudentCodingWorkspacePage />}
          />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}
