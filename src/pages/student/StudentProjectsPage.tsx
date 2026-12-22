import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  ExternalLink,
  Loader2,
  Lock,
  MessageSquareText,
  Paperclip,
  Users,
} from 'lucide-react';
import {
  AdmissionStatusBadge,
  AdmissionStatusNotice,
} from '@/src/components/common/AdmissionStatusNotice';
import { EmptyState } from '@/src/components/common/EmptyState';
import { PageHeader } from '@/src/components/common/PageHeader';
import { SearchInput } from '@/src/components/common/SearchInput';
import { StatCard } from '@/src/components/common/StatCard';
import { ProjectStatusLabel } from '@/src/components/projects/ProjectStatusLabel';
import { StudentProjectDetailModal } from '@/src/components/projects/StudentProjectDetailModal';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent } from '@/src/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useAuth } from '@/src/hooks/useAuth';
import {
  participantAuthService,
  type StudentAssignedAssessment,
} from '@/src/services/participantAuthService';
import {
  isValidHttpUrl,
  projectService,
  type StudentProjectEntry,
} from '@/src/services/projectService';
import { ProjectStatus } from '@/src/types';
import { formatDateTime } from '@/src/utils/format';

export function StudentProjectsPage() {
  const { user } = useAuth();
  const studentId = user?.id ?? 'stu-1001';

  const [refreshTick, setRefreshTick] = useState(0);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<StudentProjectEntry | null>(
    null
  );
  const [authorizedMap, setAuthorizedMap] = useState<
    Record<string, StudentAssignedAssessment>
  >({});
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingAuth(true);
    setAuthError(null);
    participantAuthService
      .getStudentAssignedAssessments('Project')
      .then((rows) => {
        if (!active) return;
        const map: Record<string, StudentAssignedAssessment> = {};
        rows.forEach((r) => {
          map[r.id] = r;
        });
        setAuthorizedMap(map);
      })
      .catch((err) => {
        if (active) {
          setAuthError(
            err instanceof Error
              ? err.message
              : 'Unable to load published projects.'
          );
        }
      })
      .finally(() => {
        if (active) setLoadingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [studentId, refreshTick]);

  // Display ALL published projects from the backend, merging submission details where available
  const entries = useMemo(() => {
    const assignedEntries = projectService.getAssignedProjectsForStudent(user);
    const assignedById = new Map<string, StudentProjectEntry>(
      assignedEntries.map((e) => [e.project.id, e])
    );

    const allProjects = projectService.getProjects();
    return allProjects
      .filter((project) => Boolean(authorizedMap[project.id]))
      .map((project) => {
        const authRecord = authorizedMap[project.id];
        const existing = assignedById.get(project.id);
        const entry: StudentProjectEntry = existing ?? {
          project,
          assigneeType: 'student',
          assigneeId: studentId,
          assigneeName: user?.name ?? 'Student',
          submission: null,
          status: ProjectStatus.NOT_STARTED,
        };
        return { entry, authRecord };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, studentId, refreshTick, authorizedMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter(({ entry }) => {
      const matchesStatus =
        statusFilter === 'All' || entry.status === statusFilter;
      const matchesSearch =
        !q ||
        entry.project.title.toLowerCase().includes(q) ||
        entry.project.subject.toLowerCase().includes(q) ||
        entry.project.code.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [entries, statusFilter, search]);

  const admittedCount = entries.filter(
    ({ authRecord }) => authRecord.admissionStatus === 'admitted'
  ).length;
  const activeWorkCount = entries.filter(
    ({ entry, authRecord }) =>
      authRecord.admissionStatus === 'admitted' &&
      (entry.status === ProjectStatus.NOT_STARTED ||
        entry.status === ProjectStatus.IN_PROGRESS ||
        entry.status === ProjectStatus.RESUBMISSION_REQUIRED)
  ).length;
  const submittedReviewCount = entries.filter(
    ({ entry }) =>
      entry.status === ProjectStatus.SUBMITTED ||
      entry.status === ProjectStatus.UNDER_REVIEW
  ).length;
  const evaluatedCount = entries.filter(
    ({ entry }) => entry.status === ProjectStatus.EVALUATED
  ).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Projects"
        description="View all published project assignments and your admission status. Admitted students can upload ZIP, PDF, or document deliverables, link a GitHub repository, and view feedback."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Published Projects"
          value={entries.length}
          helper={`${admittedCount} admitted`}
        />
        <StatCard
          label="Action Needed"
          value={activeWorkCount}
          helper="Admitted & awaiting submission"
        />
        <StatCard
          label="Submitted / In Review"
          value={submittedReviewCount}
          helper="Awaiting faculty evaluation"
        />
        <StatCard
          label="Evaluated"
          value={evaluatedCount}
          helper="Marks & feedback available"
          trend={
            evaluatedCount > 0
              ? { label: 'Graded', tone: 'positive' }
              : undefined
          }
        />
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search projects by title, course, or code…"
          className="sm:w-80"
        />

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[210px] h-9">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Statuses</SelectItem>
            {Object.values(ProjectStatus).map((st) => (
              <SelectItem key={st} value={st}>
                {st}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loadingAuth ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading published projects...
        </div>
      ) : authError ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-6 text-center text-sm text-rose-700 dark:text-rose-300">
          {authError}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No published projects found"
          description="There are no published project assessments matching your current filters."
          action={
            entries.length > 0 ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('All');
                }}
              >
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map(({ entry, authRecord }) => {
            const { project, submission, status } = entry;
            const isAdmitted = authRecord.admissionStatus === 'admitted';
            const canOpen =
              isAdmitted &&
              (authRecord.access.allowed ||
                status === ProjectStatus.EVALUATED ||
                status === ProjectStatus.SUBMITTED ||
                status === ProjectStatus.UNDER_REVIEW);

            const actionLabel =
              status === ProjectStatus.EVALUATED
                ? 'View Feedback'
                : status === ProjectStatus.RESUBMISSION_REQUIRED
                  ? 'Resubmit Work'
                  : status === ProjectStatus.SUBMITTED ||
                      status === ProjectStatus.UNDER_REVIEW
                    ? 'View Submission'
                    : 'Open & Submit';

            return (
              <Card
                key={project.id}
                className="transition-colors hover:border-slate-300"
              >
                <CardContent className="p-5 sm:p-6">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0 flex-1 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted-foreground">
                        <span className="font-mono">{project.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{project.subject}</span>
                        <span aria-hidden="true">·</span>
                        <ProjectStatusLabel status={status} />
                        <AdmissionStatusBadge status={authRecord.admissionStatus} />
                      </div>

                      <div>
                        <h2 className="text-lg font-semibold tracking-tight text-foreground">
                          {project.title}
                        </h2>
                        <p className="mt-1 text-sm text-muted-foreground max-w-3xl leading-relaxed">
                          {authRecord.instructions || project.description}
                        </p>
                      </div>

                      <AdmissionStatusNotice
                        status={authRecord.admissionStatus}
                        message={authRecord.admissionMessage}
                      />

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <CalendarClock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          Due {formatDateTime(authRecord.endDate || project.deadline)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                          {entry.assigneeType === 'team'
                            ? `Team: ${entry.assigneeName}`
                            : 'Individual assignment'}
                        </span>
                        <span className="tabular-nums font-medium text-foreground">
                          {project.maxMarks} max marks
                        </span>
                        {submission && submission.files.length > 0 && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Paperclip className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            {submission.files.length}{' '}
                            {submission.files.length === 1 ? 'file' : 'files'}
                          </span>
                        )}
                        {submission?.repositoryUrl &&
                          isValidHttpUrl(submission.repositoryUrl) && (
                            <span className="inline-flex items-center gap-1 text-blue-700">
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              GitHub linked
                            </span>
                          )}
                        {submission?.feedback && (
                          <span className="inline-flex items-center gap-1 text-foreground font-medium">
                            <MessageSquareText className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                            Feedback available
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-2 shrink-0 border-t lg:border-t-0 pt-4 lg:pt-0 border-border">
                      {submission?.marksAwarded !== null &&
                        submission?.marksAwarded !== undefined && (
                          <div className="text-left sm:text-right">
                            <div className="text-sm font-semibold font-mono tabular-nums text-foreground">
                              {submission.marksAwarded} / {project.maxMarks} marks
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {Math.round(
                                (submission.marksAwarded / Math.max(project.maxMarks, 1)) * 100
                              )}
                              % score
                            </div>
                          </div>
                        )}

                      <Button
                        disabled={!canOpen}
                        onClick={() => setSelectedEntry(entry)}
                        variant={
                          canOpen &&
                          (status === ProjectStatus.EVALUATED ||
                            status === ProjectStatus.SUBMITTED ||
                            status === ProjectStatus.UNDER_REVIEW)
                            ? 'outline'
                            : 'default'
                        }
                        className={
                          canOpen &&
                          (status === ProjectStatus.EVALUATED ||
                            status === ProjectStatus.SUBMITTED ||
                            status === ProjectStatus.UNDER_REVIEW)
                            ? 'whitespace-nowrap shrink-0'
                            : 'bg-[#0F2544] text-white hover:bg-[#173663] whitespace-nowrap shrink-0 disabled:opacity-50'
                        }
                      >
                        {!canOpen && <Lock className="h-4 w-4" />}
                        {canOpen ? actionLabel : 'Admission Required'}
                        {canOpen && <ArrowRight className="h-4 w-4" />}
                      </Button>

                      {!canOpen && isAdmitted && (
                        <span className="text-[11px] text-amber-700 dark:text-amber-400">
                          {authRecord.access.message}
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <StudentProjectDetailModal
        open={Boolean(selectedEntry)}
        onOpenChange={(open) => !open && setSelectedEntry(null)}
        entry={selectedEntry}
        studentId={studentId}
        onUpdated={() => setRefreshTick((t) => t + 1)}
      />
    </div>
  );
}
