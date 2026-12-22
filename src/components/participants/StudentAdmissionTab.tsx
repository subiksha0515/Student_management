import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Loader2,
  Save,
  Search,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  ApiError,
  participantAuthService,
  type AdmissionStatus,
  type AssessmentParticipantsPayload,
  type ParticipantRow,
} from '@/src/services/participantAuthService';

interface StudentAdmissionTabProps {
  data: AssessmentParticipantsPayload;
  onDataChange: (next: AssessmentParticipantsPayload) => void;
}

type AdmissionFilter = 'all' | AdmissionStatus;

type PendingAdmitAction =
  | { kind: 'single'; studentId: string; studentName: string }
  | { kind: 'bulk'; studentIds: string[] }
  | { kind: 'all' };

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return '';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(iso)) return iso;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return 'No closing deadline';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function AdmissionStatusBadge({ status }: { status: AdmissionStatus }) {
  if (status === 'admitted') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        Admitted
      </span>
    );
  }
  if (status === 'revoked') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-300">
        <ShieldBan className="h-3 w-3" aria-hidden="true" />
        Revoked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
      <Clock className="h-3 w-3" aria-hidden="true" />
      Not Admitted
    </span>
  );
}

export function StudentAdmissionTab({ data, onDataChange }: StudentAdmissionTabProps) {
  const { assessment, admissionClosed, assessmentStarted, summary, students } = data;

  const [filter, setFilter] = useState<AdmissionFilter>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Deadline editing state
  const [deadlineInput, setDeadlineInput] = useState(
    toDatetimeLocalValue(assessment.admissionDeadline)
  );
  const [savingDeadline, setSavingDeadline] = useState(false);

  // Override modal state (for admitting after deadline has passed)
  const [pendingAdmit, setPendingAdmit] = useState<PendingAdmitAction | null>(null);
  const [overrideConfirmed, setOverrideConfirmed] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');

  // Revoke modal state
  const [pendingRevoke, setPendingRevoke] = useState<ParticipantRow | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [revokeOverrideStarted, setRevokeOverrideStarted] = useState(false);

  const departments = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.department) set.add(s.department);
    });
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (filter !== 'all' && s.admissionStatus !== filter) return false;
      if (departmentFilter !== 'all' && s.department !== departmentFilter) return false;
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      );
    });
  }, [students, filter, departmentFilter, search]);

  const selectableFilteredIds = useMemo(
    () =>
      filteredStudents
        .filter((s) => s.admissionStatus !== 'admitted')
        .map((s) => s.studentId),
    [filteredStudents]
  );

  const allVisibleSelected =
    selectableFilteredIds.length > 0 &&
    selectableFilteredIds.every((id) => selectedIds.has(id));

  const toggleSelect = (studentId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        selectableFilteredIds.forEach((id) => next.delete(id));
      } else {
        selectableFilteredIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const selectedNotAdmittedIds = useMemo(() => {
    const byId = new Map(students.map((s) => [s.studentId, s]));
    return Array.from(selectedIds).filter((id) => {
      const row = byId.get(id);
      return row && row.admissionStatus !== 'admitted';
    });
  }, [selectedIds, students]);

  const handleSaveDeadline = async () => {
    setSavingDeadline(true);
    try {
      const nextValue = deadlineInput.trim() ? deadlineInput.trim() : null;
      const updated = await participantAuthService.updateAdmissionDeadline(
        assessment.id,
        nextValue
      );
      onDataChange(updated);
      setDeadlineInput(toDatetimeLocalValue(updated.assessment.admissionDeadline));
      toast.success(
        nextValue
          ? 'Admission deadline updated.'
          : 'Admission closing deadline cleared.'
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to update admission deadline.'
      );
    } finally {
      setSavingDeadline(false);
    }
  };

  const openOverrideModal = (action: PendingAdmitAction) => {
    setPendingAdmit(action);
    setOverrideConfirmed(false);
    setOverrideReason('');
  };

  const runAdmitAction = async (
    action: PendingAdmitAction,
    opts?: { overrideDeadline?: boolean; overrideReason?: string }
  ) => {
    const key =
      action.kind === 'single'
        ? `admit-${action.studentId}`
        : action.kind === 'bulk'
          ? 'admit-bulk'
          : 'admit-all';
    setBusyKey(key);
    try {
      let updated: AssessmentParticipantsPayload;
      if (action.kind === 'single') {
        updated = await participantAuthService.admitStudent(
          assessment.id,
          action.studentId,
          opts
        );
        toast.success(`Admitted ${action.studentName}.`);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(action.studentId);
          return next;
        });
      } else if (action.kind === 'bulk') {
        updated = await participantAuthService.admitStudentsBulk(
          assessment.id,
          action.studentIds,
          opts
        );
        toast.success(
          `Admitted ${action.studentIds.length} selected student${action.studentIds.length === 1 ? '' : 's'}.`
        );
        setSelectedIds(new Set());
      } else {
        updated = await participantAuthService.admitAllStudents(assessment.id, opts);
        toast.success('All registered students have been admitted.');
        setSelectedIds(new Set());
      }
      onDataChange(updated);
      setPendingAdmit(null);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'ADMISSION_CLOSED') {
        openOverrideModal(action);
        return;
      }
      toast.error(err instanceof Error ? err.message : 'Unable to admit student(s).');
    } finally {
      setBusyKey(null);
    }
  };

  const triggerAdmit = (action: PendingAdmitAction) => {
    if (admissionClosed) {
      openOverrideModal(action);
      return;
    }
    void runAdmitAction(action);
  };

  const handleConfirmOverride = async () => {
    if (!pendingAdmit) return;
    if (!overrideConfirmed || overrideReason.trim().length < 4) {
      toast.error('Confirm the override and enter a brief reason (min 4 characters).');
      return;
    }
    await runAdmitAction(pendingAdmit, {
      overrideDeadline: true,
      overrideReason: overrideReason.trim(),
    });
  };

  const openRevokeModal = (student: ParticipantRow) => {
    setPendingRevoke(student);
    setRevokeReason('');
    setRevokeOverrideStarted(false);
  };

  const handleConfirmRevoke = async () => {
    if (!pendingRevoke) return;
    if (assessmentStarted && !revokeOverrideStarted) {
      toast.error('Confirm the administrative override to revoke after start.');
      return;
    }
    setBusyKey(`revoke-${pendingRevoke.studentId}`);
    try {
      const updated = await participantAuthService.revokeStudentAdmission(
        assessment.id,
        pendingRevoke.studentId,
        {
          reason: revokeReason.trim() || undefined,
          overrideStarted: assessmentStarted ? revokeOverrideStarted : false,
        }
      );
      onDataChange(updated);
      toast.success(`Revoked admission for ${pendingRevoke.studentName}.`);
      setPendingRevoke(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Unable to revoke admission.'
      );
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Admission Deadline Control */}
      <div
        className={`rounded-xl border p-4 ${
          admissionClosed
            ? 'border-amber-500/30 bg-amber-500/5'
            : 'border-border bg-card'
        }`}
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarClock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-foreground">
                Admission Closing Deadline
              </h3>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  admissionClosed
                    ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {admissionClosed ? 'Admission Closed' : 'Admission Open'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {admissionClosed
                ? `Closed on ${formatDateTime(assessment.admissionDeadline)}. Previously admitted students keep access unless revoked. New admissions require an explicit override with a reason.`
                : assessment.admissionDeadline
                  ? `Open until ${formatDateTime(assessment.admissionDeadline)}. Admins can admit or revoke students before this deadline.`
                  : 'No closing deadline set. Set one to automatically close standard admissions before the assessment starts.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="datetime-local"
              aria-label="Admission closing deadline"
              value={deadlineInput}
              onChange={(e) => setDeadlineInput(e.target.value)}
              className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
            />
            <button
              type="button"
              onClick={handleSaveDeadline}
              disabled={savingDeadline}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
            >
              {savingDeadline ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              Save Deadline
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tabs + Bulk Actions */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Students', count: summary.totalRegistered },
              { id: 'not_admitted', label: 'Not Admitted', count: summary.totalNotAdmitted },
              { id: 'admitted', label: 'Admitted', count: summary.totalAdmitted },
              { id: 'revoked', label: 'Revoked', count: summary.totalRevoked },
            ] as Array<{ id: AdmissionFilter; label: string; count: number }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === item.id
                  ? 'border-[#0F2544] bg-[#0F2544] text-white dark:border-primary dark:bg-primary dark:text-primary-foreground'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground'
              }`}
            >
              {item.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                  filter === item.id
                    ? 'bg-white/20 text-white dark:bg-black/20 dark:text-primary-foreground'
                    : 'bg-muted text-foreground'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={selectedNotAdmittedIds.length === 0 || busyKey !== null}
            onClick={() =>
              triggerAdmit({ kind: 'bulk', studentIds: selectedNotAdmittedIds })
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            {busyKey === 'admit-bulk' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <UserCheck className="h-3.5 w-3.5" />
            )}
            Admit Selected ({selectedNotAdmittedIds.length})
          </button>

          <button
            type="button"
            disabled={
              busyKey !== null ||
              (summary.totalNotAdmitted === 0 && summary.totalRevoked === 0)
            }
            onClick={() => triggerAdmit({ kind: 'all' })}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F2544] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#173663] disabled:opacity-50 dark:bg-primary dark:text-primary-foreground"
          >
            {busyKey === 'admit-all' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Users className="h-3.5 w-3.5" />
            )}
            Admit All Students
          </button>
        </div>
      </div>

      {/* Search & Department Filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, roll number, email, or department..."
            className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20"
          />
        </div>
        <select
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[#0F2544]/20 sm:w-56"
        >
          <option value="all">All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>
      </div>

      {/* Registered Students Admission Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="w-10 px-4 py-3">
                  <button
                    type="button"
                    aria-label="Select all visible unadmitted students"
                    onClick={toggleSelectAllVisible}
                    disabled={selectableFilteredIds.length === 0}
                    className={`flex h-4 w-4 items-center justify-center rounded border transition-colors disabled:opacity-40 ${
                      allVisibleSelected
                        ? 'border-[#0F2544] bg-[#0F2544] text-white dark:border-primary dark:bg-primary'
                        : 'border-border bg-background'
                    }`}
                  >
                    {allVisibleSelected && <Check className="h-3 w-3" />}
                  </button>
                </th>
                <th className="px-4 py-3">Student Name</th>
                <th className="px-4 py-3">Roll Number</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Admission Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-12 text-center text-sm text-muted-foreground"
                  >
                    No students match the current filter.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const isAdmitted = student.admissionStatus === 'admitted';
                  const isRevoked = student.admissionStatus === 'revoked';
                  const isSubmitted = student.participationStatus === 'submitted';
                  const isSelected = selectedIds.has(student.studentId);
                  const rowBusy =
                    busyKey === `admit-${student.studentId}` ||
                    busyKey === `revoke-${student.studentId}`;

                  return (
                    <tr
                      key={student.studentId}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          aria-label={`Select ${student.studentName}`}
                          disabled={isAdmitted}
                          onClick={() => toggleSelect(student.studentId)}
                          className={`flex h-4 w-4 items-center justify-center rounded border transition-colors disabled:opacity-30 ${
                            isSelected
                              ? 'border-[#0F2544] bg-[#0F2544] text-white dark:border-primary dark:bg-primary'
                              : 'border-border bg-background'
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </button>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {student.studentName}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {student.rollNumber}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">{student.email}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {student.department}
                      </td>
                      <td className="px-4 py-3">
                        <AdmissionStatusBadge status={student.admissionStatus} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isAdmitted ? (
                          <button
                            type="button"
                            disabled={rowBusy || isSubmitted}
                            title={
                              isSubmitted
                                ? 'Cannot revoke after submission'
                                : assessmentStarted
                                  ? 'Requires override because assessment has started'
                                  : 'Revoke admission'
                            }
                            onClick={() => openRevokeModal(student)}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/5 px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-500/10 disabled:opacity-40 dark:text-rose-300"
                          >
                            {rowBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <UserMinus className="h-3.5 w-3.5" />
                            )}
                            {isSubmitted ? 'Submitted' : 'Revoke'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={rowBusy}
                            onClick={() =>
                              triggerAdmit({
                                kind: 'single',
                                studentId: student.studentId,
                                studentName: student.studentName,
                              })
                            }
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0F2544] px-3 text-xs font-medium text-white transition-colors hover:bg-[#173663] disabled:opacity-50 dark:bg-primary dark:text-primary-foreground"
                          >
                            {rowBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            )}
                            {isRevoked ? 'Re-Admit' : 'Admit'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deadline Override Modal */}
      {pendingAdmit && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="override-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="override-dialog-title"
                    className="text-base font-semibold text-foreground"
                  >
                    Admission Deadline Passed
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Authorized administrative override required
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingAdmit(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Standard admissions closed on{' '}
              <span className="font-medium text-foreground">
                {formatDateTime(assessment.admissionDeadline)}
              </span>
              . You are about to admit{' '}
              <span className="font-medium text-foreground">
                {pendingAdmit.kind === 'single'
                  ? pendingAdmit.studentName
                  : pendingAdmit.kind === 'bulk'
                    ? `${pendingAdmit.studentIds.length} selected student(s)`
                    : 'all registered students'}
              </span>{' '}
              after the closing time. This override will be recorded in the audit log.
            </p>

            <div className="mt-4 space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-foreground">
                  Override Reason (required)
                </span>
                <textarea
                  rows={2}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g., Approved late registration exception by department chair"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/30"
                />
              </label>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-foreground">
                <input
                  type="checkbox"
                  checked={overrideConfirmed}
                  onChange={(e) => setOverrideConfirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-amber-600"
                />
                <span>
                  I confirm I am authorized to override the admission deadline for this
                  assessment.
                </span>
              </label>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAdmit(null)}
                className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-4 text-xs font-medium text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  !overrideConfirmed || overrideReason.trim().length < 4 || busyKey !== null
                }
                onClick={handleConfirmOverride}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-600 px-4 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {busyKey !== null && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Override & Admit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Revoke Confirmation Modal */}
      {pendingRevoke && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h2
                    id="revoke-dialog-title"
                    className="text-base font-semibold text-foreground"
                  >
                    Revoke Student Admission
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {pendingRevoke.studentName} ({pendingRevoke.rollNumber})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingRevoke(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              The student will immediately lose permission to start this assessment and
              will see a revoked admission notice on their dashboard.
            </p>

            <div className="mt-4 space-y-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-foreground">
                  Reason (optional)
                </span>
                <textarea
                  rows={2}
                  value={revokeReason}
                  onChange={(e) => setRevokeReason(e.target.value)}
                  placeholder="e.g., Withdrew from course section"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
              </label>

              {assessmentStarted && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={revokeOverrideStarted}
                    onChange={(e) => setRevokeOverrideStarted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-rose-600"
                  />
                  <span>
                    This assessment window has already started. Confirm administrative
                    override to revoke admission now.
                  </span>
                </label>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingRevoke(null)}
                className="inline-flex h-9 items-center rounded-lg border border-border bg-background px-4 text-xs font-medium text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  busyKey !== null || (assessmentStarted && !revokeOverrideStarted)
                }
                onClick={handleConfirmRevoke}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-4 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {busyKey !== null && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Revoke Admission
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
