import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  ScheduleStatus,
  type AssessmentSchedule,
} from '@/src/types';
import { cn } from '@/src/utils/cn';

export type CalendarGranularity = 'month' | 'week';

interface ScheduleCalendarProps {
  schedules: AssessmentSchedule[];
  onSelectSchedule: (schedule: AssessmentSchedule) => void;
  onCreateOnDate?: (isoDate: string) => void;
  /** Optional anchor date; defaults to Dec 21, 2026 to align with seeded schedule data. */
  initialDate?: Date;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_STYLE: Record<ScheduleStatus, string> = {
  [ScheduleStatus.ACTIVE]: 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100',
  [ScheduleStatus.UPCOMING]: 'bg-blue-50 border-blue-200 text-blue-900 hover:bg-blue-100',
  [ScheduleStatus.COMPLETED]: 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/80',
  [ScheduleStatus.DRAFT]: 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100',
};

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatTimeShort(isoLocal: string): string {
  const date = new Date(isoLocal);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function startOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}

export function ScheduleCalendar({
  schedules,
  onSelectSchedule,
  onCreateOnDate,
  initialDate,
}: ScheduleCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);

  const [viewMode, setViewMode] = useState<CalendarGranularity>('month');
  const [cursorDate, setCursorDate] = useState<Date>(
    () => initialDate ?? new Date(2026, 11, 21)
  );

  // Map schedules onto every calendar day they span (startDate .. endDate)
  const schedulesByDay = useMemo(() => {
    const map = new Map<string, AssessmentSchedule[]>();
    schedules.forEach((schedule) => {
      const start = new Date(schedule.startDate);
      const end = new Date(schedule.endDate);
      if (Number.isNaN(start.getTime())) return;
      const safeEnd = Number.isNaN(end.getTime()) || end < start ? start : end;

      const dayCursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const endDay = new Date(safeEnd.getFullYear(), safeEnd.getMonth(), safeEnd.getDate());

      // Guard against accidentally huge ranges
      let guard = 0;
      while (dayCursor <= endDay && guard < 45) {
        const key = toDateKey(dayCursor);
        const list = map.get(key) ?? [];
        list.push(schedule);
        map.set(key, list);
        dayCursor.setDate(dayCursor.getDate() + 1);
        guard += 1;
      }
    });

    map.forEach((list) => {
      list.sort(
        (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
      );
    });

    return map;
  }, [schedules]);

  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const gridStart = startOfWeek(firstOfMonth);
    const days: Date[] = [];
    for (let i = 0; i < 42; i += 1) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      days.push(d);
    }
    return days;
  }, [cursorDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(cursorDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursorDate]);

  const headerTitle = useMemo(() => {
    if (viewMode === 'month') {
      return cursorDate.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    }
    const first = weekDays[0];
    const last = weekDays[6];
    const startStr = first.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const endStr = last.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${startStr} – ${endStr}`;
  }, [viewMode, cursorDate, weekDays]);

  const handleNavigate = (direction: -1 | 1) => {
    setCursorDate((prev) => {
      const next = new Date(prev);
      if (viewMode === 'month') {
        next.setMonth(prev.getMonth() + direction);
      } else {
        next.setDate(prev.getDate() + direction * 7);
      }
      return next;
    });
  };

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      {/* Interactive toolbar */}
      <div className="flex flex-col gap-3 border-b border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-md border border-border bg-background p-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => handleNavigate(-1)}
              aria-label={viewMode === 'month' ? 'Previous month' : 'Previous week'}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={() => setCursorDate(new Date())}
            >
              Today
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => handleNavigate(1)}
              aria-label={viewMode === 'month' ? 'Next month' : 'Next week'}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <h2 className="text-base font-semibold text-foreground ml-1 whitespace-nowrap">
            {headerTitle}
          </h2>
        </div>

        {/* Monthly / Weekly toggle */}
        <div className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 p-0.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('month')}
            aria-pressed={viewMode === 'month'}
            className={cn(
              'rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              viewMode === 'month'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setViewMode('week')}
            aria-pressed={viewMode === 'week'}
            className={cn(
              'rounded px-3 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              viewMode === 'week'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Weekly
          </button>
        </div>
      </div>

      {/* Status legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 border border-emerald-400" aria-hidden="true" />
          Active
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-blue-200 border border-blue-400" aria-hidden="true" />
          Upcoming
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-200 border border-slate-400" aria-hidden="true" />
          Completed
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amber-200 border border-amber-400" aria-hidden="true" />
          Draft
        </span>
      </div>

      {/* Monthly Grid */}
      {viewMode === 'month' ? (
        <div className="overflow-x-auto">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-7 border-b border-border bg-muted/20">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="px-3 py-2 text-xs font-medium text-muted-foreground border-r border-border last:border-r-0"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {monthDays.map((day) => {
                const key = toDateKey(day);
                const isCurrentMonth = day.getMonth() === cursorDate.getMonth();
                const isToday = key === todayKey;
                const daySchedules = schedulesByDay.get(key) ?? [];

                return (
                  <div
                    key={key}
                    className={cn(
                      'group min-h-[112px] border-b border-r border-border p-1.5 flex flex-col gap-1 last:border-r-0',
                      !isCurrentMonth && 'bg-muted/30'
                    )}
                  >
                    <div className="flex items-center justify-between px-1">
                      <span
                        className={cn(
                          'inline-flex h-6 min-w-[24px] items-center justify-center rounded-md px-1 text-xs font-mono tabular-nums',
                          isToday
                            ? 'bg-[#0F2544] font-semibold text-white'
                            : isCurrentMonth
                              ? 'font-medium text-foreground'
                              : 'text-muted-foreground/70'
                        )}
                      >
                        {day.getDate()}
                      </span>

                      {onCreateOnDate && isCurrentMonth && (
                        <button
                          type="button"
                          onClick={() => onCreateOnDate(`${key}T10:00`)}
                          aria-label={`Schedule assessment on ${key}`}
                          title="Add schedule on this day"
                          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-opacity cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1 flex-1 overflow-y-auto">
                      {daySchedules.slice(0, 3).map((item) => (
                        <button
                          key={`${key}-${item.id}`}
                          type="button"
                          onClick={() => onSelectSchedule(item)}
                          className={cn(
                            'w-full rounded border px-1.5 py-1 text-left text-[11px] leading-tight transition-colors cursor-pointer',
                            STATUS_STYLE[item.status]
                          )}
                          title={`${item.title} (${item.assessmentType} · ${item.status})`}
                        >
                          <div className="font-medium truncate">{item.title}</div>
                          <div className="text-[10px] opacity-80 tabular-nums truncate">
                            {formatTimeShort(item.startDate)} · {item.assessmentType}
                          </div>
                        </button>
                      ))}
                      {daySchedules.length > 3 && (
                        <div className="px-1 text-[10px] font-medium text-muted-foreground tabular-nums">
                          +{daySchedules.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Weekly View */
        <div className="overflow-x-auto">
          <div className="grid grid-cols-1 md:grid-cols-7 md:min-w-[780px] divide-y md:divide-y-0 md:divide-x divide-border">
            {weekDays.map((day) => {
              const key = toDateKey(day);
              const isToday = key === todayKey;
              const daySchedules = schedulesByDay.get(key) ?? [];

              return (
                <div key={key} className="min-h-[220px] flex flex-col">
                  <div
                    className={cn(
                      'flex items-center justify-between border-b border-border px-3 py-2.5',
                      isToday ? 'bg-[#EFF4FF]' : 'bg-muted/20'
                    )}
                  >
                    <div>
                      <div className="text-[11px] font-medium text-muted-foreground">
                        {WEEKDAYS[day.getDay()]}
                      </div>
                      <div
                        className={cn(
                          'text-sm font-semibold font-mono tabular-nums',
                          isToday ? 'text-[#0F2544]' : 'text-foreground'
                        )}
                      >
                        {day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </div>
                    </div>

                    {onCreateOnDate && (
                      <button
                        type="button"
                        onClick={() => onCreateOnDate(`${key}T10:00`)}
                        aria-label={`Schedule assessment on ${key}`}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="p-2 space-y-2 flex-1">
                    {daySchedules.length === 0 ? (
                      <div className="py-6 text-center text-[11px] text-muted-foreground">
                        No assessments
                      </div>
                    ) : (
                      daySchedules.map((item) => (
                        <button
                          key={`${key}-${item.id}`}
                          type="button"
                          onClick={() => onSelectSchedule(item)}
                          className={cn(
                            'w-full rounded-md border p-2.5 text-left space-y-1 transition-colors cursor-pointer',
                            STATUS_STYLE[item.status]
                          )}
                        >
                          <div className="text-[10px] font-medium opacity-80">
                            {item.assessmentType} · {item.status}
                          </div>
                          <div className="text-xs font-semibold leading-snug">
                            {item.title}
                          </div>
                          <div className="flex items-center gap-1 text-[10px] tabular-nums opacity-85 pt-0.5">
                            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>
                              {formatTimeShort(item.startDate)} · {item.durationMinutes}m
                            </span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
