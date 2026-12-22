import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarDays,
  Code2,
  Database,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Users,
} from 'lucide-react';
import { BrandMark } from '@/src/components/common/BrandMark';
import { settingsService, subscribePortalSettings } from '@/src/services/settingsService';
import { cn } from '@/src/utils/cn';

export const ADMIN_SIDEBAR_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/students', label: 'Student Management', icon: Users },
  { to: '/admin/mcq-assessments', label: 'MCQ Assessments', icon: ListChecks },
  { to: '/admin/coding-assessments', label: 'Coding Assessments', icon: Code2 },
  { to: '/admin/question-bank', label: 'Question Bank', icon: Database },
  { to: '/admin/schedule', label: 'Assessment Schedule', icon: CalendarDays },
  { to: '/admin/projects', label: 'Project Management', icon: FolderKanban },
  { to: '/admin/results', label: 'Results & Reports', icon: BarChart3 },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

interface AdminSidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}

export function AdminSidebar({
  collapsed = false,
  onToggleCollapse,
  onNavigate,
}: AdminSidebarProps) {
  const [term, setTerm] = useState(() => settingsService.getInstitutionSettings().academicTerm);

  useEffect(() => {
    return subscribePortalSettings(() => {
      setTerm(settingsService.getInstitutionSettings().academicTerm);
    });
  }, []);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center rounded-md text-sm font-medium transition-colors duration-150 whitespace-nowrap',
      collapsed ? 'justify-center h-10 w-10 mx-auto' : 'gap-3 px-3 py-2',
      isActive
        ? 'bg-[#0F2544] text-white dark:bg-primary dark:text-primary-foreground'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
    );

  return (
    <div className="flex h-full flex-col bg-sidebar">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-16 items-center border-b border-sidebar-border',
          collapsed ? 'justify-center px-2' : 'justify-between px-4'
        )}
      >
        <NavLink
          to="/admin"
          onClick={onNavigate}
          className="rounded-md overflow-hidden"
          title="Meridian Admin"
        >
          {collapsed ? (
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-label="Meridian"
            >
              <rect width="24" height="24" rx="6" className="fill-[#0F2544] dark:fill-primary" />
              <path
                d="M6.5 16.5V7.5L12 12.25L17.5 7.5V16.5"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <BrandMark />
          )}
        </NavLink>

        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden lg:inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer shrink-0"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation links */}
      <nav
        className={cn(
          'flex-1 overflow-y-auto py-4 space-y-1',
          collapsed ? 'px-2' : 'px-3'
        )}
        aria-label="Admin navigation"
      >
        {!collapsed && (
          <p className="px-3 pb-2 text-xs font-medium text-muted-foreground">
            Navigation
          </p>
        )}
        {ADMIN_SIDEBAR_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={linkClass}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {!collapsed && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Expand button when collapsed / term label when expanded */}
      <div className="border-t border-sidebar-border p-3">
        {collapsed && onToggleCollapse ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="hidden lg:flex mx-auto h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <div className="px-2 py-1 text-xs text-muted-foreground leading-relaxed">
            <div className="font-medium text-foreground">{term}</div>
            <div>Admin Assessment Portal</div>
          </div>
        )}
      </div>
    </div>
  );
}
