import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlarmClock,
  Award,
  Bell,
  Clock,
  FilePlus2,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/src/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/src/components/ui/dropdown-menu';
import { settingsService, subscribePortalSettings } from '@/src/services/settingsService';
import type { NotificationType, PortalNotification } from '@/src/types';
import { formatDateTime } from '@/src/utils/format';

export function NotificationTypeIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case 'assessment_published':
      return <FilePlus2 className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />;
    case 'assessment_reminder':
      return <Clock className="h-3.5 w-3.5 text-[#0f766e]" aria-hidden="true" />;
    case 'assessment_deadline':
      return <AlarmClock className="h-3.5 w-3.5 text-[#b45309]" aria-hidden="true" />;
    case 'results_published':
      return <Award className="h-3.5 w-3.5 text-[#15803d]" aria-hidden="true" />;
    case 'project_feedback':
      return <MessageSquare className="h-3.5 w-3.5 text-[#1d4ed8]" aria-hidden="true" />;
    case 'account':
    default:
      return <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />;
  }
}

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  assessment_published: 'New Assessment',
  assessment_reminder: 'Reminder',
  assessment_deadline: 'Deadline',
  results_published: 'Results',
  project_feedback: 'Project Feedback',
  account: 'Account',
};

interface NotificationBellProps {
  role: 'admin' | 'student';
}

export function NotificationBell({ role }: NotificationBellProps) {
  const navigate = useNavigate();
  const [items, setItems] = useState<PortalNotification[]>(() =>
    settingsService.getNotificationsForRole(role)
  );

  useEffect(() => {
    const sync = () => setItems(settingsService.getNotificationsForRole(role));
    sync();
    return subscribePortalSettings(sync);
  }, [role]);

  const unreadCount = items.filter((n) => !n.read).length;
  const viewAllPath = role === 'admin' ? '/admin/notifications' : '/student/notifications';

  const handleMarkAllRead = () => {
    settingsService.markAllNotificationsRead(role);
    toast.success('All notifications marked as read');
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="relative"
          aria-label={`Notifications (${unreadCount} unread)`}
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0F2544] dark:bg-primary px-1 text-[10px] font-medium text-white tabular-nums">
              {unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 sm:w-96 p-0">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <span className="text-sm font-semibold text-foreground">Notifications</span>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="text-xs font-medium text-primary hover:underline cursor-pointer"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="divide-y divide-border max-h-80 overflow-y-auto">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-xs text-muted-foreground">
              You are all caught up. No notifications right now.
            </div>
          ) : (
            items.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  settingsService.markNotificationRead(item.id);
                  navigate(item.href);
                }}
                className="flex w-full items-start gap-2.5 px-3.5 py-3 text-left transition-colors hover:bg-muted/60 cursor-pointer"
              >
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted">
                  <NotificationTypeIcon type={item.type} />
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={
                        item.read
                          ? 'text-xs font-medium text-muted-foreground truncate'
                          : 'text-xs font-semibold text-foreground truncate'
                      }
                    >
                      {item.title}
                    </span>
                    {!item.read && (
                      <span className="text-[10px] font-semibold text-primary shrink-0">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                  <span className="text-[11px] text-muted-foreground/80 tabular-nums">
                    {NOTIFICATION_TYPE_LABELS[item.type]} · {formatDateTime(item.createdAt)}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="border-t border-border px-3.5 py-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-center text-xs font-medium text-primary"
            onClick={() => navigate(viewAllPath)}
          >
            View all notifications
          </Button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
