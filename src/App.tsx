import { ErrorBoundary } from '@/src/components/common/ErrorBoundary';
import { Toaster } from '@/src/components/ui/sonner';
import { AuthProvider } from '@/src/hooks/useAuth';
import { ThemeProvider } from '@/src/hooks/useTheme';
import { AppRoutes } from '@/src/routes/AppRoutes';

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
          <Toaster />
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
