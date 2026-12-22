import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  NOTIFICATION_TYPE_LABELS,
  NotificationTypeIcon,
} from '@/src/components/common/NotificationBell';
import { Button } from '@/src/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { settingsService, subscribePortalSettings } from '@/src/services/settingsService';
import type { NotificationType, PortalNotification } from '@/src/types';
import { formatDateTime } from '@/src/utils/format';

interface NotificationsPageProps {
  role: 'admin' | 'student';
}

const CATEGORY_FILTERS: Array<{ value: 'all' | NotificationType; label: string }> = [
  { value: 'all', label: 'All types' },
  { value: 'assessment_published', label: 'New Assessment' },
  { value: 'assessment_reminder', label: 'Reminders' },
  { value: 'assessment_deadline', label: 'Deadlines' },
  { value: 'results_published', label: 'Results' },
  { value: 'project_feedback', label: 'Project Feedback' },
  { value: 'account', label: 'Account' },
];

export function NotificationsPage({ role }: NotificationsPageProps) {
  const navigate = useNavigate();
  const [items, setItems] = useState<PortalNotification[]>(() =>
    settingsService.getNotificationsForRole(role)
  );
  const [readFilter, setReadFilter] = useState<'all' | 'unread'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | NotificationType>('all');

  useEffect(() => {
    const sync = () => setItems(settingsService.getNotificationsForRole(role));
    sync();
    return subscribePortalSettings(sync);
  }, [role]);

  const unreadCount = items.filter((n) => !n.read).length;

  const filtered = useMemo(() => {
    return items.filter((n) => {
      if (readFilter === 'unread' && n.read) return false;
      if (typeFilter !== 'all' && n.type !== typeFilter) return false;
      return true;
    });
  }, [items, readFilter, typeFilter]);

  const handleMarkAllRead = () => {
    settingsService.markAllNotificationsRead(role);
    toast.success('All notifications marked as read');
  };

  const handleReset = () => {
    settingsService.resetNotifications();
    toast.success('Sample notifications restored');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Notifications"
        description={`Track assessment publications, reminders, deadlines, published results, project feedback, and account alerts. ${unreadCount} unread.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={handleReset}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Restore sample
            </Button>
            <Button
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="bg-[#0F2544] text-white hover:bg-[#173663] dark:bg-primary dark:text-primary-foreground"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              Mark all read
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={readFilter}
          onValueChange={(v) => setReadFilter(v as 'all' | 'unread')}
        >
          <TabsList>
            <TabsTrigger value="all">All ({items.length})</TabsTrigger>
            <TabsTrigger value="unread">Unread ({unreadCount})</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORY_FILTERS.map((cat) => {
            const active = typeFilter === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                onClick={() => setTypeFilter(cat.value)}
                className={
                  active
                    ? 'rounded-md border border-primary bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground cursor-pointer'
                    : 'rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer'
                }
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <section className="rounded-lg border border-border bg-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Bell className="h-5 w-5" aria-hidden="true" />}
              title="No matching notifications"
              description={
                readFilter === 'unread'
                  ? 'You have read all notifications in this category.'
                  : 'There are no notifications matching the selected filter.'
              }
              className="border-0 bg-transparent py-10"
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between hover:bg-muted/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    settingsService.markNotificationRead(item.id);
                    navigate(item.href);
                  }}
                  className="flex items-start gap-3 text-left min-w-0 flex-1 cursor-pointer"
                >
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-muted">
                    <NotificationTypeIcon type={item.type} />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={
                          item.read
                            ? 'text-sm font-medium text-muted-foreground'
                            : 'text-sm font-semibold text-foreground'
                        }
                      >
                        {item.title}
                      </span>
                      {!item.read && (
                        <span className="text-[11px] font-semibold text-primary">Unread</span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                    <div className="text-[11px] text-muted-foreground/80 tabular-nums">
                      {NOTIFICATION_TYPE_LABELS[item.type]} · {formatDateTime(item.createdAt)}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 shrink-0 sm:pl-3">
                  {!item.read && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        settingsService.markNotificationRead(item.id);
                        toast.success('Marked as read');
                      }}
                    >
                      Mark read
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Delete notification"
                    onClick={() => {
                      settingsService.deleteNotification(item.id);
                      toast.success('Notification removed');
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
