import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  ShieldBan,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import type {
  AdmissionStatus,
  AssessmentParticipantsPayload,
  AuditLogEntry,
  ParticipationStatus,
} from '@/src/services/participantAuthService';

interface LiveAdmissionDashboardTabProps {
  data: AssessmentParticipantsPayload;
  onRefresh: () => Promise<void>;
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

function AdmissionBadge({ status }: { status: AdmissionStatus }) {
  if (status === 'admitted') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3 w-3" />
        Admitted
      </span>
    );
  }
  if (status === 'revoked') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-700 dark:text-rose-300">
        <ShieldBan className="h-3 w-3" />
        Revoked
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
      <Clock className="h-3 w-3" />
      Not Admitted
    </span>
  );
}

function ParticipationBadge({
  admissionStatus,
  status,
}: {
  admissionStatus: AdmissionStatus;
  status: ParticipationStatus;
}) {
  if (admissionStatus !== 'admitted') {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  const map: Record<ParticipationStatus, { label: string; cls: string }> = {
    not_started: {
      label: 'Not Started',
      cls: 'bg-muted text-muted-foreground',
    },
    in_progress: {
      label: 'Started',
      cls: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
    },
    submitted: {
      label: 'Submitted',
      cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    },
    absent: {
      label: 'Absent',
      cls: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
    },
  };
  const meta = map[status];
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.cls}`}>
      {meta.label}
    </span>
  );
}

function auditBadgeClass(action: AuditLogEntry['action']): string {
  switch (action) {
    case 'STUDENT_ADMITTED':
    case 'ALL_STUDENTS_ADMITTED':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
    case 'STUDENT_REVOKED':
    case 'UNAUTHORIZED_ACCESS_BLOCKED':
      return 'bg-rose-500/10 text-rose-700 dark:text-rose-300';
    case 'ADMISSION_DEADLINE_OVERRIDDEN':
      return 'bg-amber-500/15 text-amber-800 dark:text-amber-300';
    default:
      return 'bg-sky-500/10 text-sky-700 dark:text-sky-300';
  }
}

export function LiveAdmissionDashboardTab({
  data,
  onRefresh,
}: LiveAdmissionDashboardTabProps) {
  const { summary, students, auditLogs } = data;
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!autoRefresh) return;
    const id = window.setInterval(() => {
      void onRefresh();
    }, 10000);
    return () => window.clearInterval(id);
  }, [autoRefresh, onRefresh]);

  const kpis = [
    {
      label: 'Total Registered',
      value: summary.totalRegistered,
      icon: Users,
      tone: 'text-foreground',
    },
    {
      label: 'Total Admitted',
      value: summary.totalAdmitted,
      icon: UserCheck,
      tone: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Not Admitted',
      value: summary.totalNotAdmitted,
      icon: Clock,
      tone: 'text-amber-600 dark:text-amber-400',
    },
    {
      label: 'Started',
      value: summary.totalStarted,
      icon: Activity,
      tone: 'text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Submitted',
      value: summary.totalSubmitted,
      icon: CheckCircle2,
      tone: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Absent',
      value: summary.totalAbsent,
      icon: UserX,
      tone: 'text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Live controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Live Admission & Participation Overview
          </h3>
          <p className="text-xs text-muted-foreground">
            Monitors registered students, admission approvals, starts, submissions, and
            absences in real time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
              autoRefresh
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-border bg-background text-muted-foreground hover:bg-muted'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                autoRefresh ? 'animate-pulse bg-emerald-500' : 'bg-muted-foreground/40'
              }`}
            />
            {autoRefresh ? 'Auto-refresh: On' : 'Auto-refresh: Off'}
          </button>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* 6 KPI Counters */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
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

      {/* Combined Status Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Roll Number</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Admission</th>
                <th className="px-4 py-3">Participation</th>
                <th className="px-4 py-3">Started</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((row) => (
                <tr key={row.studentId} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium text-foreground">
                    {row.studentName}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {row.rollNumber}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{row.department}</td>
                  <td className="px-4 py-3">
                    <AdmissionBadge status={row.admissionStatus} />
                  </td>
                  <td className="px-4 py-3">
                    <ParticipationBadge
                      admissionStatus={row.admissionStatus}
                      status={row.participationStatus}
                    />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatDateTime(row.startedAt)}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {formatDateTime(row.submittedAt)}
                  </td>
                  <td className="px-4 py-3 text-right text-xs font-medium text-foreground tabular-nums">
                    {row.score !== null && row.maxScore !== null
                      ? `${row.score} / ${row.maxScore}`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log */}
      <div className="rounded-xl border border-border bg-card">
        <div className="flex items-center gap-2 border-b border-border px-5 py-3.5">
          <ShieldAlert className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">
            Admission & Access Audit Log
          </h3>
          <span className="ml-auto text-xs text-muted-foreground">
            {auditLogs.length} events
          </span>
        </div>
        {auditLogs.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-muted-foreground">
            No admission or access events recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {auditLogs.slice(0, 20).map((entry) => (
              <li
                key={entry.id}
                className="flex flex-col gap-1.5 px-5 py-3 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${auditBadgeClass(
                        entry.action
                      )}`}
                    >
                      {entry.action.replaceAll('_', ' ')}
                    </span>
                    <span className="font-medium text-foreground">{entry.actorName}</span>
                  </div>
                  <p className="text-muted-foreground">{entry.detail}</p>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                  {formatDateTime(entry.timestamp)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
