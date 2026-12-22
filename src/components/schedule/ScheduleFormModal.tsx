import { useEffect, useMemo, useState } from 'react';
import { Check, Users } from 'lucide-react';
import { toast } from 'sonner';
import { SearchInput } from '@/src/components/common/SearchInput';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import { Input } from '@/src/components/ui/input';
import { Label } from '@/src/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Textarea } from '@/src/components/ui/textarea';
import { STUDENT_BATCHES } from '@/src/data/mockUsers';
import { studentService } from '@/src/services/portalDataService';
import {
  scheduleService,
  type SaveSchedulePayload,
} from '@/src/services/scheduleService';
import {
  ScheduleAssessmentType,
  ScheduleStatus,
  type AssessmentSchedule,
} from '@/src/types';
import { cn } from '@/src/utils/cn';

interface ScheduleFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingSchedule: AssessmentSchedule | null;
  defaultStartDate?: string;
  onSaved: (schedule: AssessmentSchedule) => void;
}

function addHoursToLocalIso(isoLocal: string, hours: number): string {
  const date = new Date(isoLocal);
  if (Number.isNaN(date.getTime())) return isoLocal;
  date.setHours(date.getHours() + hours);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function ScheduleFormModal({
  open,
  onOpenChange,
  editingSchedule,
  defaultStartDate,
  onSaved,
}: ScheduleFormModalProps) {
  const allStudents = useMemo(() => studentService.getStudents(), []);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [assessmentType, setAssessmentType] = useState<ScheduleAssessmentType>(
    ScheduleAssessmentType.MCQ
  );
  const [status, setStatus] = useState<ScheduleStatus>(ScheduleStatus.UPCOMING);
  const [startDate, setStartDate] = useState('2026-12-22T10:00');
  const [endDate, setEndDate] = useState('2026-12-22T12:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [attemptLimit, setAttemptLimit] = useState(1);
  const [totalMarks, setTotalMarks] = useState(50);
  const [instructions, setInstructions] = useState('');
  const [assignedBatches, setAssignedBatches] = useState<string[]>([]);
  const [assignedStudentIds, setAssignedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');

  // Late submission settings
  const [lateAllowed, setLateAllowed] = useState(false);
  const [gracePeriodMinutes, setGracePeriodMinutes] = useState(15);
  const [penaltyPercent, setPenaltyPercent] = useState(10);
  const [maxLateHours, setMaxLateHours] = useState(2);

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setStudentSearch('');
    if (editingSchedule) {
      setTitle(editingSchedule.title);
      setSubject(editingSchedule.subject);
      setAssessmentType(editingSchedule.assessmentType);
      setStatus(editingSchedule.status);
      setStartDate(editingSchedule.startDate);
      setEndDate(editingSchedule.endDate);
      setDurationMinutes(editingSchedule.durationMinutes);
      setAttemptLimit(editingSchedule.attemptLimit);
      setTotalMarks(editingSchedule.totalMarks);
      setInstructions(editingSchedule.instructions);
      setAssignedBatches(editingSchedule.assignedBatches);
      setAssignedStudentIds(editingSchedule.assignedStudentIds);
      setLateAllowed(editingSchedule.lateSubmission.allowed);
      setGracePeriodMinutes(editingSchedule.lateSubmission.gracePeriodMinutes);
      setPenaltyPercent(editingSchedule.lateSubmission.penaltyPercent);
      setMaxLateHours(editingSchedule.lateSubmission.maxLateHours);
    } else {
      const start = defaultStartDate ?? '2026-12-22T10:00';
      setTitle('');
      setSubject('');
      setAssessmentType(ScheduleAssessmentType.MCQ);
      setStatus(ScheduleStatus.UPCOMING);
      setStartDate(start);
      setEndDate(addHoursToLocalIso(start, 2));
      setDurationMinutes(60);
      setAttemptLimit(1);
      setTotalMarks(50);
      setInstructions('');
      setAssignedBatches(['2023–2027']);
      setAssignedStudentIds([]);
      setLateAllowed(false);
      setGracePeriodMinutes(15);
      setPenaltyPercent(10);
      setMaxLateHours(2);
    }
  }, [open, editingSchedule, defaultStartDate]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return allStudents;
    return allStudents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.studentId ?? '').toLowerCase().includes(q) ||
        (s.batch ?? '').toLowerCase().includes(q) ||
        (s.department ?? '').toLowerCase().includes(q)
    );
  }, [allStudents, studentSearch]);

  const uniqueAssignedCount = useMemo(
    () =>
      scheduleService.getAssignedStudentCount({
        assignedBatches,
        assignedStudentIds,
      }),
    [assignedBatches, assignedStudentIds]
  );

  const toggleBatch = (batch: string) => {
    setAssignedBatches((prev) =>
      prev.includes(batch) ? prev.filter((b) => b !== batch) : [...prev, batch]
    );
  };

  const toggleStudent = (studentId: string) => {
    setAssignedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const handleSubmit = () => {
    const nextErrors: Record<string, string> = {};
    if (!title.trim()) nextErrors.title = 'Schedule title is required.';
    if (!subject.trim()) nextErrors.subject = 'Subject or course is required.';
    if (!startDate) nextErrors.startDate = 'Start date and time are required.';
    if (!endDate) nextErrors.endDate = 'End date and time are required.';
    if (startDate && endDate && new Date(endDate) <= new Date(startDate)) {
      nextErrors.endDate = 'End date must be after start date.';
    }
    if (durationMinutes <= 0) {
      nextErrors.durationMinutes = 'Duration must be greater than 0.';
    }
    if (
      status !== ScheduleStatus.DRAFT &&
      assignedBatches.length === 0 &&
      assignedStudentIds.length === 0
    ) {
      nextErrors.assignment = 'Assign at least one batch or student before saving.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Please review the highlighted schedule fields.');
      return;
    }

    const payload: SaveSchedulePayload = {
      title: title.trim(),
      subject: subject.trim(),
      assessmentType,
      status,
      startDate,
      endDate,
      durationMinutes: Number(durationMinutes) || 60,
      attemptLimit: Math.max(0, Number(attemptLimit) || 0),
      totalMarks: Math.max(0, Number(totalMarks) || 0),
      instructions: instructions.trim(),
      assignedBatches,
      assignedStudentIds,
      lateSubmission: {
        allowed: lateAllowed,
        gracePeriodMinutes: lateAllowed ? Math.max(0, Number(gracePeriodMinutes) || 0) : 0,
        penaltyPercent: lateAllowed
          ? Math.min(100, Math.max(0, Number(penaltyPercent) || 0))
          : 0,
        maxLateHours: lateAllowed ? Math.max(0, Number(maxLateHours) || 0) : 0,
      },
    };

    const saved = scheduleService.saveSchedule(payload, editingSchedule?.id);
    onSaved(saved);
    onOpenChange(false);
    toast.success(
      editingSchedule ? 'Assessment schedule updated' : 'Assessment schedule created',
      { description: `${saved.code} · ${saved.title}` }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingSchedule ? 'Edit Assessment Schedule' : 'Create Assessment Schedule'}
          </DialogTitle>
          <DialogDescription>
            Configure exam window, duration, attempt limits, student & batch assignment, and late submission rules.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-2 text-sm">
          {/* Core details */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="sch-title">Assessment title *</Label>
              <Input
                id="sch-title"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrors((prev) => ({ ...prev, title: '' }));
                }}
                placeholder="e.g. Midterm Graph Algorithms Exam"
              />
              {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sch-subject">Subject / Course *</Label>
              <Input
                id="sch-subject"
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setErrors((prev) => ({ ...prev, subject: '' }));
                }}
                placeholder="e.g. Algorithms & Data Structures"
              />
              {errors.subject && <p className="text-xs text-destructive">{errors.subject}</p>}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sch-type">Assessment type</Label>
                <Select
                  value={assessmentType}
                  onValueChange={(v) => setAssessmentType(v as ScheduleAssessmentType)}
                >
                  <SelectTrigger id="sch-type">
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(ScheduleAssessmentType).map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sch-status">Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as ScheduleStatus)}
                >
                  <SelectTrigger id="sch-status">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(ScheduleStatus).map((st) => (
                      <SelectItem key={st} value={st}>
                        {st}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Window & Rules */}
          <div className="border-t border-border pt-4 space-y-4">
            <h3 className="text-sm font-semibold text-foreground">Window & Exam Rules</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sch-start">Start date & time *</Label>
                <Input
                  id="sch-start"
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setErrors((prev) => ({ ...prev, startDate: '', endDate: '' }));
                  }}
                />
                {errors.startDate && (
                  <p className="text-xs text-destructive">{errors.startDate}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sch-end">End date & time *</Label>
                <Input
                  id="sch-end"
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setErrors((prev) => ({ ...prev, endDate: '' }));
                  }}
                />
                {errors.endDate && (
                  <p className="text-xs text-destructive">{errors.endDate}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="sch-duration">Duration (minutes)</Label>
                <Input
                  id="sch-duration"
                  type="number"
                  min={5}
                  step={5}
                  className="font-mono tabular-nums"
                  value={durationMinutes}
                  onChange={(e) => {
                    setDurationMinutes(Number(e.target.value));
                    setErrors((prev) => ({ ...prev, durationMinutes: '' }));
                  }}
                />
                {errors.durationMinutes && (
                  <p className="text-xs text-destructive">{errors.durationMinutes}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sch-attempts">Attempt limit (0 = unlimited)</Label>
                <Input
                  id="sch-attempts"
                  type="number"
                  min={0}
                  max={20}
                  className="font-mono tabular-nums"
                  value={attemptLimit}
                  onChange={(e) => setAttemptLimit(Math.max(0, Number(e.target.value)))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sch-marks">Total marks</Label>
                <Input
                  id="sch-marks"
                  type="number"
                  min={1}
                  className="font-mono tabular-nums"
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Math.max(0, Number(e.target.value)))}
                />
              </div>
            </div>
          </div>

          {/* Late Submission Settings */}
          <div className="border-t border-border pt-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Late Submission Settings
                </h3>
                <p className="text-xs text-muted-foreground">
                  Allow submissions after the closing window with optional grace period and penalty.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={lateAllowed}
                onClick={() => setLateAllowed((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted cursor-pointer shrink-0"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative inline-flex h-4 w-7 items-center rounded-full transition-colors',
                    lateAllowed ? 'bg-[#0F2544]' : 'bg-slate-300'
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-3 w-3 rounded-full bg-white transition-transform',
                      lateAllowed ? 'translate-x-3.5' : 'translate-x-0.5'
                    )}
                  />
                </span>
                <span>{lateAllowed ? 'Allowed' : 'Disabled'}</span>
              </button>
            </div>

            {lateAllowed && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 rounded-md border border-border bg-muted/30 p-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="sch-grace" className="text-xs">
                    Grace period (min)
                  </Label>
                  <Input
                    id="sch-grace"
                    type="number"
                    min={0}
                    className="h-9 font-mono tabular-nums bg-card"
                    value={gracePeriodMinutes}
                    onChange={(e) => setGracePeriodMinutes(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-penalty" className="text-xs">
                    Penalty (%)
                  </Label>
                  <Input
                    id="sch-penalty"
                    type="number"
                    min={0}
                    max={100}
                    className="h-9 font-mono tabular-nums bg-card"
                    value={penaltyPercent}
                    onChange={(e) => setPenaltyPercent(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sch-max-late" className="text-xs">
                    Max late window (hrs)
                  </Label>
                  <Input
                    id="sch-max-late"
                    type="number"
                    min={1}
                    max={168}
                    className="h-9 font-mono tabular-nums bg-card"
                    value={maxLateHours}
                    onChange={(e) => setMaxLateHours(Number(e.target.value))}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Assign Batches & Students */}
          <div className="border-t border-border pt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Assign Batches & Students
              </h3>
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {uniqueAssignedCount} unique student{uniqueAssignedCount === 1 ? '' : 's'} assigned
              </span>
            </div>

            {errors.assignment && (
              <p className="text-xs text-destructive">{errors.assignment}</p>
            )}

            <div className="space-y-2">
              <Label className="text-xs text-muted-foreground">Batches</Label>
              <div className="flex flex-wrap gap-2">
                {STUDENT_BATCHES.map((batch) => {
                  const selected = assignedBatches.includes(batch);
                  return (
                    <button
                      key={batch}
                      type="button"
                      onClick={() => toggleBatch(batch)}
                      aria-pressed={selected}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer tabular-nums',
                        selected
                          ? 'border-[#0F2544] bg-[#EFF4FF] text-[#0F2544]'
                          : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                      )}
                    >
                      {selected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                      {batch}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Label className="text-xs text-muted-foreground">
                  Individual Students ({assignedStudentIds.length} selected)
                </Label>
                <SearchInput
                  value={studentSearch}
                  onChange={setStudentSearch}
                  placeholder="Filter students…"
                  className="sm:w-56"
                />
              </div>

              <div className="max-h-48 overflow-y-auto divide-y divide-border rounded-md border border-border">
                {filteredStudents.map((student) => {
                  const isExplicit = assignedStudentIds.includes(student.id);
                  const viaBatch = Boolean(
                    student.batch && assignedBatches.includes(student.batch)
                  );

                  return (
                    <button
                      key={student.id}
                      type="button"
                      onClick={() => toggleStudent(student.id)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-xs hover:bg-muted/50 cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                            isExplicit
                              ? 'border-[#0F2544] bg-[#0F2544] text-white'
                              : 'border-slate-300 bg-white'
                          )}
                        >
                          {isExplicit && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </span>
                        <div className="min-w-0">
                          <div className="font-medium text-foreground truncate">
                            {student.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            <span className="font-mono">{student.studentId}</span> · {student.department} · Batch {student.batch}
                          </div>
                        </div>
                      </div>
                      {viaBatch && !isExplicit && (
                        <span className="text-[11px] text-blue-700 shrink-0">
                          Via batch
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="border-t border-border pt-4 space-y-1.5">
            <Label htmlFor="sch-instructions">Instructions (optional)</Label>
            <Textarea
              id="sch-instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={2}
              placeholder="Add guidelines, permitted tools, or submission reminders…"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            {editingSchedule ? 'Save Changes' : 'Create Schedule'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
