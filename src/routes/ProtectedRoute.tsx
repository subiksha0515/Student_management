import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/src/hooks/useAuth';
import { UserRole } from '@/src/types';

interface ProtectedRouteProps {
  allowedRole: UserRole;
  loginPath: string;
}

export function ProtectedRoute({ allowedRole, loginPath }: ProtectedRouteProps) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated || !user) {
    return <Navigate to={loginPath} replace />;
  }

  if (user.role !== allowedRole) {
    return (
      <Navigate
        to={user.role === UserRole.ADMIN ? '/admin' : '/student'}
        replace
      />
    );
  }

  return <Outlet />;
}
