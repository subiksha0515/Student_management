import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  participantAuthService,
  type AssessmentParticipantsPayload,
  type AuditLogEntry,
  type ParticipationStatus,
} from '@/src/services/participantAuthService';
import type { User } from '@/src/types';

interface ParticipantsStatusTabProps {
  assessmentId: string;
  onChanged?: () => void;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function renderStatusBadge(status: ParticipationStatus) {
  switch (status) {
    case 'submitted':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          Submitted
        </span>
      );
    case 'in_progress':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-300">
          <Activity className="h-3 w-3" aria-hidden="true" />
          In Progress
        </span>
      );
    case 'absent':
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-300">
          <UserMinus className="h-3 w-3" aria-hidden="true" />
          Absent
        </span>
      );
    case 'not_started':
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
          <Clock className="h-3 w-3" aria-hidden="true" />
          Not Started
        </span>
      );
  }
}

function getAuditBadge(action: AuditLogEntry['action']) {
  switch (action) {
    case 'UNAUTHORIZED_ACCESS_BLOCKED':
      return {
        label: 'Access Blocked',
        cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
      };
    case 'PARTICIPANT_REMOVED':
      return {
        label: 'Participant Removed',
        cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
      };
    case 'PARTICIPANT_ADDED':
      return {
        label: 'Participant Added',
        cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
      };
    case 'ASSESSMENT_PUBLISHED':
      return {
        label: 'Published',
        cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
      };
    case 'ALL_STUDENTS_TOGGLED':
      return {
        label: 'Access Mode',
        cls: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
      };
    case 'ASSESSMENT_SAVED_DRAFT':
    default:
      return {
        label: 'Draft Saved',
        cls: 'bg-muted text-muted-foreground',
      };
  }
}

export function ParticipantsStatusTab({
  assessmentId,
  onChanged,
}: ParticipantsStatusTabProps) {
  const [payload, setPayload] = useState<AssessmentParticipantsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ParticipationStatus>('ALL');
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Add participants modal state
  const [addOpen, setAddOpen] = useState(false);
  const [allStudents, setAllStudents] = useState<User[]>([]);
  const [addSearch, setAddSearch] = useState('');
  const [addSelected, setAddSelected] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await participantAuthService.getAssessmentParticipants(assessmentId);
      setPayload(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load assessment participants.'
      );
    } finally {
      setLoading(false);
    }
  }, [assessmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const openAddModal = async () => {
    setAddOpen(true);
    setAddSearch('');
    setAddSelected(new Set());
    try {
      const students = await participantAuthService.listRegisteredStudents();
      setAllStudents(students);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load students.');
    }
  };

  const assignedIdSet = useMemo(
    () => new Set((payload?.participants ?? []).map((p) => p.studentId)),
    [payload]
  );

  const availableToAdd = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return allStudents.filter((s) => {
      if (assignedIdSet.has(s.id)) return false;
      if (!q) return true;
      const roll = s.studentId ?? s.id;
      return (
        s.name.toLowerCase().includes(q) ||
        roll.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.department ?? '').toLowerCase().includes(q)
      );
    });
  }, [allStudents, assignedIdSet, addSearch]);

  const handleConfirmAdd = async () => {
    if (addSelected.size === 0) return;
    setAdding(true);
    try {
      const updated = await participantAuthService.addParticipants(
        assessmentId,
        Array.from(addSelected)
      );
      setPayload(updated);
      setAddOpen(false);
      toast.success(`Added ${addSelected.size} participant(s).`);
      onChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add participants.');
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (studentId: string, studentName: string) => {
    setRemovingId(studentId);
    try {
      const updated = await participantAuthService.removeParticipant(
        assessmentId,
        studentId
      );
      setPayload(updated);
      toast.success(`Removed ${studentName} from this assessment.`);
      onChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove participant.');
    } finally {
      setRemovingId(null);
    }
  };

  const filteredParticipants = useMemo(() => {
    const rows = payload?.participants ?? [];
    const q = search.trim().toLowerCase();
    return rows.filter((p) => {
      if (statusFilter !== 'ALL' && p.participationStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        p.studentName.toLowerCase().includes(q) ||
        p.rollNumber.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q)
      );
    });
  }, [payload, search, statusFilter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading participant status & audit log...
      </div>
    );
  }

  if (error || !payload) {
    return (
      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-700 dark:text-rose-300">
        {error ?? 'No participant data found.'}
      </div>
    );
  }

  const { summary, auditLogs, assessment } = payload;

  return (
    <div className="space-y-6">
      {/* Summary Counts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {
            label: 'Total Assigned',
            value: summary.totalAssigned,
            icon: Users,
            tone: 'text-foreground',
          },
          {
            label: 'Not Started',
            value: summary.notStarted,
            icon: Clock,
            tone: 'text-muted-foreground',
          },
          {
            label: 'In Progress',
            value: summary.inProgress,
            icon: Activity,
            tone: 'text-sky-600 dark:text-sky-400',
          },
          {
            label: 'Submitted',
            value: summary.submitted,
            icon: CheckCircle2,
            tone: 'text-emerald-600 dark:text-emerald-400',
          },
          {
            label: 'Absent',
            value: summary.absent,
            icon: UserMinus,
            tone: 'text-rose-600 dark:text-rose-400',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  {kpi.label}
                </span>
                <Icon className={`h-4 w-4 ${kpi.tone}`} aria-hidden="true" />
              </div>
              <p className={`mt-2 text-2xl font-semibold tabular-nums ${kpi.tone}`}>
                {kpi.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Participants Table */}
      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Authorized Participants
            </h3>
            <p className="text-xs text-muted-foreground">
              {assessment.allowAllStudents
                ? 'All-students mode is enabled for this assessment.'
                : 'Access is strictly restricted to students listed below.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search participant..."
                className="h-9 w-48 rounded-lg border border-border bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | ParticipationStatus)
              }
              aria-label="Filter by participation status"
              className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:border-primary focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="submitted">Submitted</option>
              <option value="absent">Absent</option>
            </select>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#0F2544] px-3 text-xs font-medium text-white transition-colors hover:bg-[#173663] dark:bg-primary dark:text-primary-foreground"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Participants
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {filteredParticipants.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No participants match the current filter.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/60 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-3 py-3">Roll Number</th>
                  <th className="hidden px-3 py-3 lg:table-cell">Email</th>
                  <th className="px-3 py-3">Department</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="hidden px-3 py-3 md:table-cell">Started</th>
                  <th className="hidden px-3 py-3 md:table-cell">Submitted</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredParticipants.map((row) => (
                  <tr key={row.studentId} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium text-foreground">
                      {row.studentName}
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-muted-foreground">
                      {row.rollNumber}
                    </td>
                    <td className="hidden px-3 py-3 text-xs text-muted-foreground lg:table-cell">
                      {row.email}
                    </td>
                    <td className="px-3 py-3 text-xs text-foreground">
                      {row.department}
                    </td>
                    <td className="px-3 py-3">
                      {renderStatusBadge(row.participationStatus)}
                    </td>
                    <td className="hidden px-3 py-3 text-xs text-muted-foreground md:table-cell">
                      {formatDateTime(row.startedAt)}
                    </td>
                    <td className="hidden px-3 py-3 text-xs text-muted-foreground md:table-cell">
                      {formatDateTime(row.submittedAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={removingId === row.studentId}
                        onClick={() => handleRemove(row.studentId, row.studentName)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Audit Log */}
      <div className="rounded-xl border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
          <History className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">
            Authorization Audit Log
          </h3>
        </div>
        {auditLogs.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            No audit events recorded yet.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {auditLogs.slice(0, 20).map((entry) => {
              const badge = getAuditBadge(entry.action);
              return (
                <li
                  key={entry.id}
                  className="flex flex-col gap-1.5 px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5">
                    {entry.action === 'UNAUTHORIZED_ACCESS_BLOCKED' && (
                      <ShieldAlert
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500"
                        aria-hidden="true"
                      />
                    )}
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="font-medium text-foreground">
                          {entry.actorName}
                        </span>
                      </div>
                      <p className="text-muted-foreground">{entry.detail}</p>
                    </div>
                  </div>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatDateTime(entry.timestamp)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Add Participants Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-participants-title"
        >
          <div className="w-full max-w-2xl rounded-xl border border-border bg-card shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h4
                  id="add-participants-title"
                  className="text-base font-semibold text-foreground"
                >
                  Add Participants
                </h4>
                <p className="text-xs text-muted-foreground">
                  Select registered students to authorize for {assessment.title}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  placeholder="Search by name, roll number, email, or department..."
                  className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="max-h-72 overflow-auto rounded-lg border border-border">
                {availableToAdd.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    All matching students are already assigned.
                  </p>
                ) : (
                  <ul className="divide-y divide-border">
                    {availableToAdd.map((s) => {
                      const checked = addSelected.has(s.id);
                      return (
                        <li
                          key={s.id}
                          onClick={() =>
                            setAddSelected((prev) => {
                              const next = new Set(prev);
                              if (next.has(s.id)) next.delete(s.id);
                              else next.add(s.id);
                              return next;
                            })
                          }
                          className="flex cursor-pointer items-center justify-between gap-3 px-4 py-2.5 hover:bg-muted/40"
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => undefined}
                              className="h-4 w-4 rounded border-border accent-[#0F2544]"
                            />
                            <div>
                              <p className="text-sm font-medium text-foreground">
                                {s.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {s.studentId ?? s.id} · {s.email}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {s.department}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3.5">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="h-9 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={addSelected.size === 0 || adding}
                onClick={handleConfirmAdd}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0F2544] px-4 text-sm font-medium text-white hover:bg-[#173663] disabled:opacity-50 dark:bg-primary dark:text-primary-foreground"
              >
                {adding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Add Selected ({addSelected.size})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
