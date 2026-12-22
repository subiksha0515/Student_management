import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  UserCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { NotificationBell } from '@/src/components/common/NotificationBell';
import { UserAvatar } from '@/src/components/common/UserAvatar';
import { useAuth } from '@/src/hooks/useAuth';
import { UserRole } from '@/src/types';

const ROUTE_LABELS: Record<string, string> = {
  '/student': 'Dashboard',
  '/student/mcq-exams': 'MCQ Exams',
  '/student/coding-exams': 'Coding Exams',
  '/student/projects': 'My Projects',
  '/student/assessments': 'My Assessments',
  '/student/grades': 'Reports & Grades',
  '/student/schedule': 'Schedule',
  '/student/notifications': 'Notifications',
  '/student/profile': 'Profile',
  '/student/settings': 'Settings',
};

interface StudentHeaderProps {
  onOpenMobileMenu: () => void;
}

export function StudentHeader({ onOpenMobileMenu }: StudentHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, switchRole, logout } = useAuth();
  const currentLabel = location.pathname.endsWith('/result')
    ? 'Assessment Results'
    : ROUTE_LABELS[location.pathname] ?? 'Dashboard';

  const handleSwitchToAdmin = async () => {
    try {
      await switchRole(UserRole.ADMIN);
      toast.info('Switched to Admin Portal view');
      navigate('/admin');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to switch portal.');
    }
  };

  const handleSignOut = () => {
    logout();
    toast.success('Signed out of Student Portal');
    navigate('/student/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onOpenMobileMenu}
          className="lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-muted-foreground hidden sm:inline whitespace-nowrap">
            Student Portal
          </span>
          <span className="text-muted-foreground hidden sm:inline" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-foreground truncate">{currentLabel}</span>
        </nav>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <NotificationBell role="student" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted cursor-pointer shrink-0"
            >
              <UserAvatar name={user?.name ?? 'Student'} src={user?.avatarUrl} size="sm" />
              <div className="hidden sm:block leading-tight">
                <div className="text-sm font-medium text-foreground whitespace-nowrap">
                  {user?.name ?? 'Maya Patel'}
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">Student</div>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0 hidden sm:block" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="font-normal">
              <div className="text-sm font-medium text-foreground">{user?.name}</div>
              <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/student/profile')}>
              <UserCircle className="h-4 w-4" />
              My profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/student/settings')}>
              <Settings className="h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleSwitchToAdmin}>
              <ArrowLeftRight className="h-4 w-4" />
              Switch to Admin Portal
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          className="hidden sm:inline-flex"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Logout
        </Button>
      </div>
    </header>
  );
}
