import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  List,
} from 'lucide-react';
import { EmptyState } from '@/src/components/common/EmptyState';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { ScheduleCalendar } from '@/src/components/schedule/ScheduleCalendar';
import { Button } from '@/src/components/ui/button';
import { Card } from '@/src/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { useAuth } from '@/src/hooks/useAuth';
import { scheduleService } from '@/src/services/scheduleService';
import {
  ScheduleAssessmentType,
  ScheduleStatus,
  type AssessmentSchedule,
} from '@/src/types';
import { cn } from '@/src/utils/cn';
import { formatDateTime } from '@/src/utils/format';

type StudentScheduleTab =
  | ScheduleStatus.UPCOMING
  | ScheduleStatus.ACTIVE
  | ScheduleStatus.COMPLETED;

type DisplayMode = 'calendar' | 'list';

const STATUS_STYLE: Record<
  ScheduleStatus,
  { className: string; icon: typeof Clock }
> = {
  [ScheduleStatus.ACTIVE]: { className: 'text-emerald-700', icon: CheckCircle2 },
  [ScheduleStatus.UPCOMING]: { className: 'text-blue-700', icon: CalendarDays },
  [ScheduleStatus.COMPLETED]: { className: 'text-slate-600', icon: CheckCircle2 },
  [ScheduleStatus.DRAFT]: { className: 'text-amber-700', icon: Clock },
};

export function StudentSchedulePage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [activeTab, setActiveTab] = useState<StudentScheduleTab>(ScheduleStatus.UPCOMING);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('calendar');
  const [selected, setSelected] = useState<AssessmentSchedule | null>(null);

  // Strictly returns ONLY published/non-draft schedules assigned to this student or their batch
  const assignedSchedules = useMemo(
    () => scheduleService.getAssignedSchedulesForStudent(user),
    [user]
  );

  const counts = useMemo(
    () => ({
      [ScheduleStatus.UPCOMING]: assignedSchedules.filter(
        (s) => s.status === ScheduleStatus.UPCOMING
      ).length,
      [ScheduleStatus.ACTIVE]: assignedSchedules.filter(
        (s) => s.status === ScheduleStatus.ACTIVE
      ).length,
      [ScheduleStatus.COMPLETED]: assignedSchedules.filter(
        (s) => s.status === ScheduleStatus.COMPLETED
      ).length,
    }),
    [assignedSchedules]
  );

  const tabItems = useMemo(
    () => assignedSchedules.filter((item) => item.status === activeTab),
    [assignedSchedules, activeTab]
  );

  const getLaunchPath = (item: AssessmentSchedule): string | null => {
    if (item.assessmentType === ScheduleAssessmentType.MCQ) {
      return '/student/mcq-exams';
    }
    if (item.assessmentType === ScheduleAssessmentType.CODING) {
      return '/student/coding-exams';
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assessment Schedule"
        description={
          user?.batch
            ? `Showing only assessments assigned to you or Batch ${user.batch}.`
            : 'Showing only assessments assigned to your student account.'
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Active Now"
          value={counts[ScheduleStatus.ACTIVE]}
          helper="Open for submission"
          trend={
            counts[ScheduleStatus.ACTIVE] > 0
              ? { label: 'Action open', tone: 'positive' }
              : undefined
          }
        />
        <StatCard
          label="Upcoming"
          value={counts[ScheduleStatus.UPCOMING]}
          helper="Scheduled for upcoming dates"
        />
        <StatCard
          label="Completed"
          value={counts[ScheduleStatus.COMPLETED]}
          helper="Closed assessment windows"
        />
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as StudentScheduleTab)}
        >
          <TabsList>
            <TabsTrigger value={ScheduleStatus.ACTIVE}>
              Active ({counts[ScheduleStatus.ACTIVE]})
            </TabsTrigger>
            <TabsTrigger value={ScheduleStatus.UPCOMING}>
              Upcoming ({counts[ScheduleStatus.UPCOMING]})
            </TabsTrigger>
            <TabsTrigger value={ScheduleStatus.COMPLETED}>
              Completed ({counts[ScheduleStatus.COMPLETED]})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 p-0.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setDisplayMode('calendar')}
            aria-pressed={displayMode === 'calendar'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              displayMode === 'calendar'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            Calendar
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode('list')}
            aria-pressed={displayMode === 'list'}
            className={cn(
              'inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
              displayMode === 'list'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            List
          </button>
        </div>
      </div>

      {assignedSchedules.length === 0 ? (
        <EmptyState
          title="No assigned assessments yet"
          description="Once an instructor assigns an assessment to you or your batch, it will appear on this schedule."
        />
      ) : displayMode === 'calendar' ? (
        <ScheduleCalendar
          schedules={assignedSchedules}
          onSelectSchedule={(schedule) => setSelected(schedule)}
        />
      ) : tabItems.length === 0 ? (
        <EmptyState
          title={`No ${activeTab.toLowerCase()} assessments`}
          description="Switch to another status tab or view the full calendar to see all assigned windows."
        />
      ) : (
        <Card className="divide-y divide-border overflow-hidden">
          {tabItems.map((item) => {
            const meta = STATUS_STYLE[item.status];
            const StatusIcon = meta.icon;
            const launchPath =
              item.status === ScheduleStatus.ACTIVE ? getLaunchPath(item) : null;

            return (
              <div
                key={item.id}
                className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/30 transition-colors"
              >
                <div className="min-w-0 space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-mono font-medium text-foreground">
                      {item.code}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.assessmentType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{item.totalMarks} marks</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 font-medium',
                        meta.className
                      )}
                    >
                      <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.status}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelected(item)}
                    className="text-left text-base font-semibold text-foreground hover:underline cursor-pointer"
                  >
                    {item.title}
                  </button>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
                    <span>
                      {formatDateTime(item.startDate)} – {formatDateTime(item.endDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.durationMinutes} min
                    </span>
                    <span>
                      {item.attemptLimit === 0
                        ? 'Unlimited attempts'
                        : `${item.attemptLimit} ${
                            item.attemptLimit === 1 ? 'attempt' : 'attempts'
                          }`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => setSelected(item)}>
                    Details
                  </Button>
                  {launchPath && (
                    <Button
                      size="sm"
                      onClick={() => navigate(launchPath)}
                      className="bg-[#0F2544] text-white hover:bg-[#173663]"
                    >
                      Open
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* Read-only Student Schedule Details Dialog */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-md">
          {selected && (
            <>
              <DialogHeader>
                <div className="text-xs text-muted-foreground font-mono mb-1">
                  {selected.code} · {selected.assessmentType} · {selected.status}
                </div>
                <DialogTitle>{selected.title}</DialogTitle>
                <DialogDescription>{selected.subject}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm py-1">
                {selected.instructions && (
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {selected.instructions}
                  </p>
                )}

                <div className="divide-y divide-border rounded-md border border-border text-xs">
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Starts</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {formatDateTime(selected.startDate)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Ends</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {formatDateTime(selected.endDate)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Duration</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {selected.durationMinutes} min
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Attempts allowed</span>
                    <span className="text-foreground font-medium">
                      {selected.attemptLimit === 0 ? 'Unlimited' : selected.attemptLimit}
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Late submission</span>
                    <span className="text-foreground text-right">
                      {selected.lateSubmission.allowed
                        ? `Up to ${selected.lateSubmission.maxLateHours}h late (-${selected.lateSubmission.penaltyPercent}%)`
                        : 'Not permitted'}
                    </span>
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button variant="outline" onClick={() => setSelected(null)}>
                  Close
                </Button>
                {selected.status === ScheduleStatus.ACTIVE && getLaunchPath(selected) && (
                  <Button
                    onClick={() => {
                      const target = getLaunchPath(selected);
                      setSelected(null);
                      if (target) navigate(target);
                    }}
                    className="bg-[#0F2544] text-white hover:bg-[#173663]"
                  >
                    Go to Exam
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
