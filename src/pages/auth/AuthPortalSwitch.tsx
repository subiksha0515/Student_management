import { Link } from 'react-router-dom';
import { cn } from '@/src/utils/cn';

interface AuthPortalSwitchProps {
  active: 'admin' | 'student';
}

export function AuthPortalSwitch({ active }: AuthPortalSwitchProps) {
  return (
    <div
      role="tablist"
      aria-label="Choose login portal"
      className="grid grid-cols-2 gap-1 rounded-md border border-border bg-[#f1f5f9] p-1"
    >
      <Link
        to="/student/login"
        role="tab"
        aria-selected={active === 'student'}
        className={cn(
          'flex items-center justify-center rounded-sm px-3 py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
          active === 'student'
            ? 'bg-white text-[#0F2544] shadow-xs'
            : 'text-muted-foreground hover:text-[#0F2544]'
        )}
      >
        Student Login
      </Link>
      <Link
        to="/admin/login"
        role="tab"
        aria-selected={active === 'admin'}
        className={cn(
          'flex items-center justify-center rounded-sm px-3 py-1.5 text-sm font-medium transition-colors duration-150 whitespace-nowrap',
          active === 'admin'
            ? 'bg-white text-[#0F2544] shadow-xs'
            : 'text-muted-foreground hover:text-[#0F2544]'
        )}
      >
        Admin Login
      </Link>
    </div>
  );
}
