import { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  FileEdit,
  List,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { ScheduleCalendar } from '@/src/components/schedule/ScheduleCalendar';
import { ScheduleFormModal } from '@/src/components/schedule/ScheduleFormModal';
import { DataTable } from '@/src/components/tables/DataTable';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { studentService } from '@/src/services/portalDataService';
import { scheduleService } from '@/src/services/scheduleService';
import {
  ScheduleStatus,
  type AssessmentSchedule,
  type TableColumn,
} from '@/src/types';
import { cn } from '@/src/utils/cn';
import { formatDateTime } from '@/src/utils/format';

type DisplayMode = 'calendar' | 'table';

const STATUS_DISPLAY: Record<
  ScheduleStatus,
  { className: string; icon: typeof Clock }
> = {
  [ScheduleStatus.UPCOMING]: { className: 'text-blue-700', icon: CalendarDays },
  [ScheduleStatus.ACTIVE]: { className: 'text-emerald-700', icon: CheckCircle2 },
  [ScheduleStatus.COMPLETED]: { className: 'text-slate-600', icon: CheckCircle2 },
  [ScheduleStatus.DRAFT]: { className: 'text-amber-700', icon: FileEdit },
};

export function AdminSchedulePage() {
  const [schedules, setSchedules] = useState<AssessmentSchedule[]>(() =>
    scheduleService.getSchedules()
  );
  const [activeTab, setActiveTab] = useState<ScheduleStatus>(ScheduleStatus.UPCOMING);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('calendar');
  const [filterCalendarByTab, setFilterCalendarByTab] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssessmentSchedule | null>(null);
  const [defaultStartDate, setDefaultStartDate] = useState<string | undefined>(undefined);
  const [inspectTarget, setInspectTarget] = useState<AssessmentSchedule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssessmentSchedule | null>(null);

  const counts = useMemo(() => {
    return schedules.reduce(
      (acc, item) => {
        acc[item.status] += 1;
        return acc;
      },
      {
        [ScheduleStatus.UPCOMING]: 0,
        [ScheduleStatus.ACTIVE]: 0,
        [ScheduleStatus.COMPLETED]: 0,
        [ScheduleStatus.DRAFT]: 0,
      }
    );
  }, [schedules]);

  const tabFiltered = useMemo(
    () => schedules.filter((item) => item.status === activeTab),
    [schedules, activeTab]
  );

  const calendarSchedules = filterCalendarByTab ? tabFiltered : schedules;

  const refreshSchedules = () => {
    setSchedules(scheduleService.getSchedules());
  };

  const openCreateModal = (dateIso?: string) => {
    setEditing(null);
    setDefaultStartDate(dateIso);
    setFormOpen(true);
  };

  const openEditModal = (schedule: AssessmentSchedule) => {
    setInspectTarget(null);
    setEditing(schedule);
    setDefaultStartDate(undefined);
    setFormOpen(true);
  };

  const handleDelete = (item: AssessmentSchedule) => {
    const updated = scheduleService.deleteSchedule(item.id);
    setSchedules(updated);
    if (inspectTarget?.id === item.id) setInspectTarget(null);
    toast.success('Assessment schedule deleted', {
      description: `${item.code} · ${item.title}`,
    });
  };

  const columns: TableColumn<AssessmentSchedule>[] = [
    {
      key: 'code',
      header: 'Code',
      sortable: true,
      sortValue: (row) => row.code,
      cell: (row) => (
        <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
          {row.code}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Assessment',
      sortable: true,
      sortValue: (row) => row.title,
      cell: (row) => (
        <div className="min-w-[220px]">
          <div className="font-medium text-foreground">{row.title}</div>
          <div className="text-xs text-muted-foreground">
            {row.subject} · {row.assessmentType}
          </div>
        </div>
      ),
    },
    {
      key: 'window',
      header: 'Window',
      sortable: true,
      sortValue: (row) => new Date(row.startDate).getTime(),
      cell: (row) => (
        <div className="text-xs tabular-nums whitespace-nowrap space-y-0.5">
          <div className="text-foreground">{formatDateTime(row.startDate)}</div>
          <div className="text-muted-foreground">to {formatDateTime(row.endDate)}</div>
        </div>
      ),
    },
    {
      key: 'duration',
      header: 'Duration / Attempts',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.durationMinutes,
      cell: (row) => (
        <div className="text-xs tabular-nums whitespace-nowrap">
          <div className="font-mono text-foreground">{row.durationMinutes} min</div>
          <div className="text-muted-foreground">
            {row.attemptLimit === 0
              ? 'Unlimited'
              : `${row.attemptLimit} ${row.attemptLimit === 1 ? 'attempt' : 'attempts'}`}
          </div>
        </div>
      ),
    },
    {
      key: 'assigned',
      header: 'Assigned',
      align: 'right',
      sortable: true,
      sortValue: (row) => scheduleService.getAssignedStudentCount(row),
      cell: (row) => {
        const count = scheduleService.getAssignedStudentCount(row);
        return (
          <div className="text-xs tabular-nums whitespace-nowrap">
            <div className="font-mono text-foreground">{count} students</div>
            <div className="text-muted-foreground">
              {row.assignedBatches.length}{' '}
              {row.assignedBatches.length === 1 ? 'batch' : 'batches'}
            </div>
          </div>
        );
      },
    },
    {
      key: 'late',
      header: 'Late Policy',
      cell: (row) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {row.lateSubmission.allowed
            ? `-${row.lateSubmission.penaltyPercent}% (${row.lateSubmission.gracePeriodMinutes}m grace)`
            : 'No late entry'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (row) => (
        <div
          className="inline-flex items-center justify-end gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="ghost"
            size="icon-sm"
            title="Edit schedule"
            onClick={() => openEditModal(row)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Delete schedule"
            className="text-muted-foreground hover:text-destructive"
            onClick={() => setDeleteTarget(row)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const assignedStudentNames = useMemo(() => {
    if (!inspectTarget) return [];
    const students = studentService.getStudents();
    return inspectTarget.assignedStudentIds
      .map((id) => students.find((s) => s.id === id)?.name ?? id);
  }, [inspectTarget]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assessment Schedule"
        description="Plan exam windows across MCQ, coding, lab, project, and viva assessments with batch assignment and late submission rules."
        actions={
          <Button
            onClick={() => openCreateModal()}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Schedule
          </Button>
        }
      />

      {/* Status summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Upcoming"
          value={counts[ScheduleStatus.UPCOMING]}
          helper="Scheduled for future windows"
        />
        <StatCard
          label="Active"
          value={counts[ScheduleStatus.ACTIVE]}
          helper="Currently open to students"
          trend={{ label: 'Live', tone: 'positive' }}
        />
        <StatCard
          label="Completed"
          value={counts[ScheduleStatus.COMPLETED]}
          helper="Closed examination windows"
        />
        <StatCard
          label="Draft"
          value={counts[ScheduleStatus.DRAFT]}
          helper="Pending assignment or release"
        />
      </div>

      {/* Controls: Separate status tabs + Calendar/Table switch */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as ScheduleStatus)}
        >
          <TabsList className="w-full sm:w-auto overflow-x-auto justify-start">
            <TabsTrigger value={ScheduleStatus.UPCOMING}>
              Upcoming ({counts[ScheduleStatus.UPCOMING]})
            </TabsTrigger>
            <TabsTrigger value={ScheduleStatus.ACTIVE}>
              Active ({counts[ScheduleStatus.ACTIVE]})
            </TabsTrigger>
            <TabsTrigger value={ScheduleStatus.COMPLETED}>
              Completed ({counts[ScheduleStatus.COMPLETED]})
            </TabsTrigger>
            <TabsTrigger value={ScheduleStatus.DRAFT}>
              Draft ({counts[ScheduleStatus.DRAFT]})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
          {displayMode === 'calendar' && (
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={filterCalendarByTab}
                onChange={(e) => setFilterCalendarByTab(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-input accent-[#0F2544]"
              />
              <span>Only show {activeTab}</span>
            </label>
          )}

          <div className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 p-0.5">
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
              onClick={() => setDisplayMode('table')}
              aria-pressed={displayMode === 'table'}
              className={cn(
                'inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap',
                displayMode === 'table'
                  ? 'bg-card text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              Table
            </button>
          </div>
        </div>
      </div>

      {/* Main Content View */}
      {displayMode === 'calendar' ? (
        <ScheduleCalendar
          schedules={calendarSchedules}
          onSelectSchedule={(schedule) => setInspectTarget(schedule)}
          onCreateOnDate={(isoDate) => openCreateModal(isoDate)}
        />
      ) : (
        <DataTable
          data={tabFiltered}
          columns={columns}
          onRowClick={(row) => setInspectTarget(row)}
          searchPlaceholder={`Search ${activeTab.toLowerCase()} schedules…`}
          searchFilter={(row, q) =>
            row.code.toLowerCase().includes(q) ||
            row.title.toLowerCase().includes(q) ||
            row.subject.toLowerCase().includes(q) ||
            row.assessmentType.toLowerCase().includes(q)
          }
          emptyTitle={`No ${activeTab.toLowerCase()} schedules`}
          emptyDescription="Create a new assessment schedule or switch to another status tab."
        />
      )}

      {/* Schedule Detail Inspection Dialog */}
      <Dialog
        open={Boolean(inspectTarget)}
        onOpenChange={(open) => !open && setInspectTarget(null)}
      >
        <DialogContent className="max-w-lg">
          {inspectTarget && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground mb-1">
                  <span className="font-mono">{inspectTarget.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{inspectTarget.assessmentType}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 font-medium',
                      STATUS_DISPLAY[inspectTarget.status].className
                    )}
                  >
                    {inspectTarget.status}
                  </span>
                </div>
                <DialogTitle>{inspectTarget.title}</DialogTitle>
                <DialogDescription>{inspectTarget.subject}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 text-sm py-1">
                {inspectTarget.instructions && (
                  <p className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
                    {inspectTarget.instructions}
                  </p>
                )}

                <div className="divide-y divide-border rounded-md border border-border text-xs">
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Start</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {formatDateTime(inspectTarget.startDate)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">End</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {formatDateTime(inspectTarget.endDate)}
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Duration · Marks</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {inspectTarget.durationMinutes} min · {inspectTarget.totalMarks} pts
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Attempt limit</span>
                    <span className="text-foreground font-medium">
                      {inspectTarget.attemptLimit === 0
                        ? 'Unlimited'
                        : `${inspectTarget.attemptLimit} ${
                            inspectTarget.attemptLimit === 1 ? 'attempt' : 'attempts'
                          }`}
                    </span>
                  </div>
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-muted-foreground">Late submission</span>
                    <span className="text-foreground text-right">
                      {inspectTarget.lateSubmission.allowed
                        ? `Allowed · ${inspectTarget.lateSubmission.gracePeriodMinutes}m grace · -${inspectTarget.lateSubmission.penaltyPercent}% penalty · max ${inspectTarget.lateSubmission.maxLateHours}h`
                        : 'Not permitted'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-4 px-3.5 py-2.5">
                    <span className="inline-flex items-center gap-1.5 text-muted-foreground shrink-0">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Assigned ({scheduleService.getAssignedStudentCount(inspectTarget)})
                    </span>
                    <div className="text-right text-foreground space-y-0.5">
                      <div>
                        Batches:{' '}
                        {inspectTarget.assignedBatches.length > 0
                          ? inspectTarget.assignedBatches.join(', ')
                          : 'None'}
                      </div>
                      {assignedStudentNames.length > 0 && (
                        <div className="text-muted-foreground">
                          Students: {assignedStudentNames.join(', ')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setDeleteTarget(inspectTarget)}
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
                <Button
                  onClick={() => openEditModal(inspectTarget)}
                  className="bg-[#0F2544] text-white hover:bg-[#173663]"
                >
                  <Pencil className="h-4 w-4" />
                  Edit Schedule
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Create / Edit Modal */}
      <ScheduleFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        editingSchedule={editing}
        defaultStartDate={defaultStartDate}
        onSaved={() => refreshSchedules()}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete assessment schedule?"
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.title}" (${deleteTarget.code}) from both admin and student schedules.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleteTarget) handleDelete(deleteTarget);
        }}
      />
    </div>
  );
}
