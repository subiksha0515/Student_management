import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Award,
  Bell,
  CalendarDays,
  ClipboardCheck,
  Code2,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Settings,
  UserCircle,
} from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { useAuth } from '@/src/hooks/useAuth';
import { settingsService, subscribePortalSettings } from '@/src/services/settingsService';
import { cn } from '@/src/utils/cn';

export const STUDENT_NAV_ITEMS = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/mcq-exams', label: 'MCQ Exams', icon: ClipboardCheck },
  { to: '/student/coding-exams', label: 'Coding Exams', icon: Code2 },
  { to: '/student/projects', label: 'My Projects', icon: FolderKanban },
  { to: '/student/assessments', label: 'My Assessments', icon: FileText },
  { to: '/student/grades', label: 'Reports & Grades', icon: Award },
  { to: '/student/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/student/notifications', label: 'Notifications', icon: Bell },
  { to: '/student/profile', label: 'Profile', icon: UserCircle },
  { to: '/student/settings', label: 'Settings', icon: Settings },
];

interface StudentSidebarProps {
  onNavigate?: () => void;
}

export function StudentSidebar({ onNavigate }: StudentSidebarProps) {
  const { user } = useAuth();
  const [term, setTerm] = useState(() => settingsService.getInstitutionSettings().academicTerm);

  useEffect(() => {
    return subscribePortalSettings(() => {
      setTerm(settingsService.getInstitutionSettings().academicTerm);
    });
  }, []);

  const courseCount = user?.enrolledCourses?.length ?? 4;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
      isActive
        ? 'bg-[#0F2544] text-white dark:bg-primary dark:text-primary-foreground'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    );

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-16 items-center border-b border-sidebar-border px-5">
        <NavLink to="/student" onClick={onNavigate} className="rounded-md">
          <BrandMark />
        </NavLink>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Student navigation">
        <p className="px-3 pb-1.5 text-xs font-medium text-muted-foreground">
          Student Workspace
        </p>
        {STUDENT_NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} onClick={onNavigate} className={linkClass}>
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-sidebar-border px-5 py-4 text-xs text-muted-foreground">
        <div className="font-medium text-foreground">{term}</div>
        <div>{courseCount} Active Courses</div>
      </div>
    </div>
  );
}
