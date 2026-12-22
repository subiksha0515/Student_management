import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import type { User } from '@/src/types';
import { participantAuthService } from '@/src/services/participantAuthService';

interface ManageParticipantsSectionProps {
  selectedStudentIds: string[];
  onChangeSelected: (ids: string[]) => void;
  allowAllStudents: boolean;
  onChangeAllowAll: (value: boolean) => void;
  title?: string;
  description?: string;
  error?: string;
  /** Optional quick action chips or extra selectors rendered above the picker */
  extraControls?: React.ReactNode;
  /** Optional pre-loaded student list if parent already fetched them */
  studentsOverride?: User[];
  /** Compact spacing for modal contexts */
  compact?: boolean;
}

export function ManageParticipantsSection({
  selectedStudentIds,
  onChangeSelected,
  allowAllStudents,
  onChangeAllowAll,
  title = 'Manage Participants',
  description = 'Only explicitly assigned students can access and attend this assessment. Unassigned students are blocked even with a direct URL.',
  error,
  extraControls,
  studentsOverride,
  compact = false,
}: ManageParticipantsSectionProps) {
  const [students, setStudents] = useState<User[]>(studentsOverride ?? []);
  const [loading, setLoading] = useState(!studentsOverride);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [pendingIds, setPendingIds] = useState<Set<string>>(new Set());
  const [assignedSearch, setAssignedSearch] = useState('');

  useEffect(() => {
    if (studentsOverride) {
      setStudents(studentsOverride);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setLoadError(null);
    participantAuthService
      .listRegisteredStudents()
      .then((rows) => {
        if (active) setStudents(rows);
      })
      .catch((err) => {
        if (active) {
          setLoadError(
            err instanceof Error ? err.message : 'Unable to load registered students.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentsOverride]);

  const departments = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.department) set.add(s.department);
    });
    return Array.from(set).sort();
  }, [students]);

  const selectedSet = useMemo(() => new Set(selectedStudentIds), [selectedStudentIds]);

  const filteredDirectory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (departmentFilter !== 'ALL' && s.department !== departmentFilter) {
        return false;
      }
      if (!q) return true;
      const roll = s.studentId ?? s.id;
      return (
        s.name.toLowerCase().includes(q) ||
        roll.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.department ?? '').toLowerCase().includes(q)
      );
    });
  }, [students, searchQuery, departmentFilter]);

  const unassignedFilteredIds = useMemo(
    () => filteredDirectory.filter((s) => !selectedSet.has(s.id)).map((s) => s.id),
    [filteredDirectory, selectedSet]
  );

  const allFilteredPendingChecked =
    unassignedFilteredIds.length > 0 &&
    unassignedFilteredIds.every((id) => pendingIds.has(id));

  const assignedStudents = useMemo(() => {
    const byId = new Map(students.map((s) => [s.id, s]));
    const rows = selectedStudentIds
      .map((id) => byId.get(id))
      .filter((s): s is User => Boolean(s));
    const q = assignedSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((s) => {
      const roll = s.studentId ?? s.id;
      return (
        s.name.toLowerCase().includes(q) ||
        roll.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.department ?? '').toLowerCase().includes(q)
      );
    });
  }, [students, selectedStudentIds, assignedSearch]);

  const togglePending = (id: string) => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAllFiltered = () => {
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (allFilteredPendingChecked) {
        unassignedFilteredIds.forEach((id) => next.delete(id));
      } else {
        unassignedFilteredIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleAddSelected = () => {
    if (pendingIds.size === 0) return;
    const next = Array.from(new Set([...selectedStudentIds, ...pendingIds]));
    onChangeSelected(next);
    setPendingIds(new Set());
  };

  const handleAssignAllRegistered = () => {
    const allIds = students.map((s) => s.id);
    onChangeSelected(allIds);
    setPendingIds(new Set());
  };

  const handleRemoveStudent = (id: string) => {
    onChangeSelected(selectedStudentIds.filter((sid) => sid !== id));
  };

  const handleClearAll = () => {
    onChangeSelected([]);
    setPendingIds(new Set());
  };

  const pendingCount = Array.from(pendingIds).filter((id) => !selectedSet.has(id)).length;
  const totalAssignedCount = allowAllStudents
    ? Math.max(selectedStudentIds.length, students.length)
    : selectedStudentIds.length;

  return (
    <div className={compact ? 'space-y-4' : 'space-y-6'}>
      {/* Header & Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
        <div className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-border bg-muted/60 px-3 py-1.5 text-sm font-medium text-foreground">
          <Users className="h-4 w-4 text-primary" aria-hidden="true" />
          <span className="tabular-nums">
            {totalAssignedCount} {totalAssignedCount === 1 ? 'Participant' : 'Participants'} Assigned
          </span>
        </div>
      </div>

      {/* Explicit All-Students Mode Toggle */}
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-muted/30 p-3.5 transition-colors hover:bg-muted/50">
        <input
          type="checkbox"
          checked={allowAllStudents}
          onChange={(e) => onChangeAllowAll(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-border accent-[#0F2544]"
        />
        <div className="space-y-0.5">
          <span className="block text-sm font-medium text-foreground">
            Assign to All Registered Students
          </span>
          <span className="block text-xs text-muted-foreground">
            When enabled, all registered students ({students.length}) are authorized to participate, including newly registered students. Leave unchecked to restrict access strictly to the assigned list below.
          </span>
        </div>
      </label>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {extraControls}

      {/* Directory Picker */}
      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h4 className="text-sm font-semibold text-foreground">
              Registered Students Directory
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAssignAllRegistered}
                disabled={loading || students.length === 0}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
              >
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Select All Students
              </button>
              <button
                type="button"
                onClick={handleAddSelected}
                disabled={pendingCount === 0}
                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0F2544] px-3 text-xs font-medium text-white transition-colors hover:bg-[#173663] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-primary dark:text-primary-foreground"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Selected ({pendingCount})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, roll number, email, or department..."
                className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              aria-label="Filter directory by department"
              className="h-9 rounded-lg border border-border bg-background px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="ALL">All Departments</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={compact ? 'max-h-56 overflow-auto' : 'max-h-72 overflow-auto'}>
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading registered students...
            </div>
          ) : loadError ? (
            <div className="p-6 text-center text-sm text-rose-600 dark:text-rose-400">
              {loadError}
            </div>
          ) : filteredDirectory.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No students match your current search criteria.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-muted/90 text-xs font-medium uppercase tracking-wider text-muted-foreground backdrop-blur">
                <tr>
                  <th className="w-10 px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={allFilteredPendingChecked}
                      disabled={unassignedFilteredIds.length === 0}
                      onChange={handleToggleSelectAllFiltered}
                      aria-label="Select all visible unassigned students"
                      className="h-4 w-4 rounded border-border accent-[#0F2544]"
                    />
                  </th>
                  <th className="px-3 py-2.5">Student Name</th>
                  <th className="px-3 py-2.5">Roll Number</th>
                  <th className="hidden px-3 py-2.5 md:table-cell">Email</th>
                  <th className="px-3 py-2.5">Department</th>
                  <th className="px-4 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredDirectory.map((student) => {
                  const alreadyAssigned = selectedSet.has(student.id);
                  const isChecked = alreadyAssigned || pendingIds.has(student.id);
                  return (
                    <tr
                      key={student.id}
                      onClick={() => {
                        if (!alreadyAssigned) togglePending(student.id);
                      }}
                      className={`transition-colors ${
                        alreadyAssigned
                          ? 'bg-emerald-500/5'
                          : 'cursor-pointer hover:bg-muted/40'
                      }`}
                    >
                      <td
                        className="px-4 py-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={alreadyAssigned}
                          onChange={() => togglePending(student.id)}
                          aria-label={`Select ${student.name}`}
                          className="h-4 w-4 rounded border-border accent-[#0F2544] disabled:opacity-60"
                        />
                      </td>
                      <td className="px-3 py-2.5 font-medium text-foreground">
                        {student.name}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">
                        {student.studentId ?? student.id}
                      </td>
                      <td className="hidden px-3 py-2.5 text-xs text-muted-foreground md:table-cell">
                        {student.email}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-foreground">
                        {student.department ?? '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        {alreadyAssigned ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Assigned
                          </span>
                        ) : (
                          <span className="text-xs text-muted-foreground">Not Assigned</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Assigned Participants Separate Table */}
      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="text-sm font-semibold text-foreground">
              Assigned Participants ({selectedStudentIds.length})
            </h4>
            <p className="text-xs text-muted-foreground">
              {allowAllStudents
                ? 'All-students mode is active; students listed below are also explicitly recorded.'
                : 'Only the students listed in this table can access this assessment.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="text"
                value={assignedSearch}
                onChange={(e) => setAssignedSearch(e.target.value)}
                placeholder="Filter assigned..."
                className="h-8 w-44 rounded-md border border-border bg-background pl-8 pr-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
            </div>
            {selectedStudentIds.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="h-8 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        <div className={compact ? 'max-h-56 overflow-auto' : 'max-h-80 overflow-auto'}>
          {selectedStudentIds.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-foreground">
                {allowAllStudents
                  ? 'All registered students will have access'
                  : 'No participants assigned yet'}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {allowAllStudents
                  ? 'Optionally add specific students above to pin them to this roster.'
                  : 'Select students from the directory above and click "Add Selected" before publishing.'}
              </p>
            </div>
          ) : assignedStudents.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No assigned students match "{assignedSearch}".
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-border bg-muted/90 text-xs font-medium uppercase tracking-wider text-muted-foreground backdrop-blur">
                <tr>
                  <th className="px-4 py-2.5">Student Name</th>
                  <th className="px-3 py-2.5">Roll Number</th>
                  <th className="hidden px-3 py-2.5 md:table-cell">Email</th>
                  <th className="px-3 py-2.5">Department</th>
                  <th className="px-3 py-2.5">Assignment Status</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assignedStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-muted/30">
                    <td className="px-4 py-2.5 font-medium text-foreground">
                      {student.name}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-muted-foreground">
                      {student.studentId ?? student.id}
                    </td>
                    <td className="hidden px-3 py-2.5 text-xs text-muted-foreground md:table-cell">
                      {student.email}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-foreground">
                      {student.department ?? '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        Assigned
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveStudent(student.id)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400"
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
    </div>
  );
}
