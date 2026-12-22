import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import { Input } from '@/src/components/ui/input';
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
import { studentService } from '@/src/services/portalDataService';
import { assessmentService } from '@/src/services/assessmentService';
import { AssessmentType, UserRole } from '@/src/types';
import { ADMIN_SIDEBAR_ITEMS } from './AdminSidebar';

const ROUTE_LABELS: Record<string, string> = {
  '/admin': 'Overview',
  '/admin/students': 'Student Management',
  '/admin/mcq-assessments': 'MCQ Assessments',
  '/admin/coding-assessments': 'Coding Assessments',
  '/admin/question-bank': 'Question Bank',
  '/admin/schedule': 'Assessment Schedule',
  '/admin/projects': 'Project Management',
  '/admin/results': 'Results & Reports',
  '/admin/notifications': 'Notifications',
  '/admin/settings': 'Settings',
};

interface AdminHeaderProps {
  onOpenMobileMenu: () => void;
}

export function AdminHeader({ onOpenMobileMenu }: AdminHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, switchRole, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  const currentLabel = location.pathname.startsWith('/admin/students/')
    ? 'Student Profile'
    : location.pathname.startsWith('/admin/assessments/')
      ? 'Assessment Participants'
      : location.pathname === '/admin/mcq-assessments/create'
      ? 'Create MCQ Assessment'
      : location.pathname.startsWith('/admin/mcq-assessments/edit/')
        ? 'Edit MCQ Assessment'
        : location.pathname === '/admin/coding-assessments/create'
          ? 'Create Coding Question'
          : location.pathname.startsWith('/admin/coding-assessments/edit/')
            ? 'Edit Coding Question'
            : (ROUTE_LABELS[location.pathname] ?? 'Overview');

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { pages: [], students: [], assessments: [] };

    const pages = ADMIN_SIDEBAR_ITEMS.filter((item) =>
      item.label.toLowerCase().includes(q)
    ).slice(0, 3);

    const students = studentService
      .getStudents()
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.studentId ?? '').toLowerCase().includes(q)
      )
      .slice(0, 3);

    const assessments = assessmentService
      .getAssessments()
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.courseCode.toLowerCase().includes(q)
      )
      .slice(0, 3);

    return { pages, students, assessments };
  }, [searchQuery]);

  const hasResults =
    searchResults.pages.length > 0 ||
    searchResults.students.length > 0 ||
    searchResults.assessments.length > 0;

  const handleSwitchToStudent = async () => {
    try {
      await switchRole(UserRole.STUDENT);
      toast.info('Switched to Student Portal view');
      navigate('/student');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to switch portal.');
    }
  };

  const handleSignOut = () => {
    logout();
    toast.success('Signed out of Admin Portal');
    navigate('/admin/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6">
      {/* Left: mobile menu + breadcrumb */}
      <div className="flex items-center gap-3 min-w-0 shrink-0">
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
          <span className="font-medium text-foreground truncate">{currentLabel}</span>
        </nav>
      </div>

      {/* Center: global search */}
      <div ref={searchRef} className="relative hidden md:block flex-1 max-w-md mx-4">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={searchQuery}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchOpen(true);
          }}
          placeholder="Search students, assessments, or modules…"
          aria-label="Search portal"
          className="pl-9 h-9 bg-muted/50"
        />
        {searchOpen && searchQuery.trim() !== '' && (
          <div className="absolute left-0 right-0 top-11 z-50 rounded-md border border-border bg-card shadow-lg overflow-hidden">
            {!hasResults ? (
              <div className="px-4 py-3 text-xs text-muted-foreground">
                No matching results for &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              <div className="divide-y divide-border max-h-80 overflow-y-auto">
                {searchResults.pages.length > 0 && (
                  <div className="p-1.5">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                      Pages
                    </div>
                    {searchResults.pages.map((p) => (
                      <button
                        key={p.to}
                        type="button"
                        onClick={() => {
                          navigate(p.to);
                          setSearchQuery('');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer"
                      >
                        <p.icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.students.length > 0 && (
                  <div className="p-1.5">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                      Students
                    </div>
                    {searchResults.students.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          navigate(`/admin/students/${s.id}`);
                          setSearchQuery('');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer"
                      >
                        <span className="truncate">{s.name}</span>
                        <span className="font-mono text-xs text-muted-foreground ml-2">
                          {s.studentId}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.assessments.length > 0 && (
                  <div className="p-1.5">
                    <div className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                      Assessments
                    </div>
                    {searchResults.assessments.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => {
                          const target =
                            a.type === AssessmentType.PROJECT
                              ? '/admin/projects'
                              : a.type === AssessmentType.LAB
                                ? '/admin/coding-assessments'
                                : '/admin/mcq-assessments';
                          navigate(target);
                          setSearchQuery('');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer"
                      >
                        <span className="truncate">{a.title}</span>
                        <span className="font-mono text-xs text-muted-foreground ml-2">
                          {a.courseCode}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: notifications, profile, logout */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <NotificationBell role="admin" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-muted cursor-pointer shrink-0"
            >
              <UserAvatar name={user?.name ?? 'Admin'} src={user?.avatarUrl} size="sm" />
              <div className="hidden sm:block leading-tight">
                <div className="text-sm font-medium text-foreground whitespace-nowrap">
                  {user?.name ?? 'Dr. Evelyn Carter'}
                </div>
                <div className="text-xs text-muted-foreground whitespace-nowrap">Admin</div>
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
            <DropdownMenuItem onClick={() => navigate('/admin/settings')}>
              <Settings className="h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleSwitchToStudent}>
              <ArrowLeftRight className="h-4 w-4" />
              Preview Student Portal
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleSignOut}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="h-4 w-4" />
              Logout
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
