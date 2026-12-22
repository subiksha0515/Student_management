import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FolderKanban,
  PlayCircle,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { StatusBadge } from '@/src/components/common/StatusBadge';
import { UserAvatar } from '@/src/components/common/UserAvatar';
import { StudentPerformanceLineChart } from '@/src/components/charts/StudentPerformanceLineChart';
import { AssessmentCompletionChart } from '@/src/components/charts/AssessmentCompletionChart';
import { DataTable } from '@/src/components/tables/DataTable';
import { CreateAssessmentForm } from '@/src/components/forms/CreateAssessmentForm';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  ADMIN_DASHBOARD_METRICS,
  ASSESSMENT_COMPLETION_DATA,
  RECENT_STUDENT_ACTIVITIES,
  STUDENT_PERFORMANCE_LINE_DATA,
  TOP_PERFORMING_STUDENTS,
  UPCOMING_ASSESSMENTS_LIST,
  type StudentActivityItem,
} from '@/src/data/mockAdminDashboard';
import { assessmentService } from '@/src/services/assessmentService';
import type { Submission, TableColumn } from '@/src/types';
import { formatDateTime, letterGrade } from '@/src/utils/format';
import type { CreateAssessmentFormValues } from '@/src/utils/validation';

function ActivityIcon({ kind }: { kind: StudentActivityItem['kind'] }) {
  switch (kind) {
    case 'completed':
      return <CheckCircle2 className="h-4 w-4 text-[#15803d] shrink-0" aria-hidden="true" />;
    case 'started':
      return <PlayCircle className="h-4 w-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />;
    case 'project':
      return <FolderKanban className="h-4 w-4 text-foreground shrink-0" aria-hidden="true" />;
    case 'submission':
    default:
      return <ClipboardCheck className="h-4 w-4 text-[#b45309] shrink-0" aria-hidden="true" />;
  }
}

export function AdminDashboardPage() {
  const [createOpen, setCreateOpen] = useState(false);
  const [submissions] = useState<Submission[]>(() => assessmentService.getSubmissions());
  const courses = assessmentService.getCourses();

  const handleCreate = (values: CreateAssessmentFormValues) => {
    const created = assessmentService.createAssessment(values);
    setCreateOpen(false);
    toast.success('Assessment created', {
      description: `${created.code} · ${created.title}`,
    });
  };

  const submissionColumns: TableColumn<Submission>[] = [
    {
      key: 'student',
      header: 'Student',
      sortable: true,
      sortValue: (row) => row.studentName,
      cell: (row) => (
        <div className="flex items-center gap-2.5 min-w-[160px]">
          <UserAvatar name={row.studentName} src={row.studentAvatar} size="sm" />
          <div className="leading-tight">
            <div className="font-medium text-foreground">{row.studentName}</div>
            <div className="text-xs text-muted-foreground">{row.studentEmail}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'assessment',
      header: 'Assessment',
      sortable: true,
      sortValue: (row) => row.assessmentTitle,
      cell: (row) => (
        <div className="min-w-[190px]">
          <div className="font-medium text-foreground">{row.assessmentTitle}</div>
          <div className="font-mono text-xs text-muted-foreground">{row.courseCode}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      sortValue: (row) => row.status,
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'score',
      header: 'Score',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.score ?? -1,
      cell: (row) =>
        row.score !== null ? (
          <span className="font-mono text-xs font-medium tabular-nums text-foreground whitespace-nowrap">
            {row.score}/{row.maxScore}{' '}
            <span className="text-muted-foreground">
              ({letterGrade(row.score, row.maxScore)})
            </span>
          </span>
        ) : (
          <span className="text-xs text-muted-foreground">Pending</span>
        ),
    },
    {
      key: 'submittedAt',
      header: 'Submitted',
      align: 'right',
      sortable: true,
      sortValue: (row) => (row.submittedAt ? new Date(row.submittedAt).getTime() : 0),
      cell: (row) => (
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {row.submittedAt ? formatDateTime(row.submittedAt) : '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin overview"
        description="Monitor student participation, scheduled assessments, grading queues, and performance trends for Fall 2026."
        actions={
          <Button
            onClick={() => setCreateOpen(true)}
            className="bg-[#0F2544] text-white hover:bg-[#173663]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New assessment
          </Button>
        }
      />

      {/* 8 Dashboard Statistics Cards */}
      <section aria-label="Key assessment metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ADMIN_DASHBOARD_METRICS.map((metric) => (
          <StatCard
            key={metric.id}
            label={metric.label}
            value={metric.value}
            helper={metric.helper}
            trend={
              metric.trendLabel
                ? {
                    label: metric.trendLabel,
                    tone: metric.trendTone ?? 'neutral',
                  }
                : undefined
            }
          />
        ))}
      </section>

      {/* Row 1: Student performance line chart + Assessment completion chart */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <StudentPerformanceLineChart data={STUDENT_PERFORMANCE_LINE_DATA} />
        </div>
        <div className="xl:col-span-5">
          <AssessmentCompletionChart data={ASSESSMENT_COMPLETION_DATA} />
        </div>
      </section>

      {/* Row 2: Upcoming assessments + Recent student activities + Top performing students */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upcoming assessments */}
        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Upcoming assessments</CardTitle>
              <CardDescription>Scheduled exams, MCQs, labs &amp; projects</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/schedule">
                Schedule
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex-1 divide-y divide-border pt-0">
            {UPCOMING_ASSESSMENTS_LIST.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-medium text-foreground truncate">
                    {item.title}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <span className="font-mono">{item.courseCode}</span> · {item.type} ·{' '}
                    <span className="tabular-nums">{item.scheduledDate}</span>
                  </div>
                  <div className="text-xs text-muted-foreground tabular-nums">
                    {item.timeWindow} · {item.assignedCount} students
                  </div>
                </div>
                <StatusBadge status={item.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent student activities */}
        <Card className="lg:col-span-4 flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle>Recent student activities</CardTitle>
            <CardDescription>Latest submissions and test milestones</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 divide-y divide-border pt-0">
            {RECENT_STUDENT_ACTIVITIES.map((activity) => (
              <div
                key={activity.id}
                className="flex items-start gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-muted">
                  <ActivityIcon kind={activity.kind} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs text-foreground leading-relaxed">
                    <span className="font-medium">{activity.studentName}</span>{' '}
                    <span className="text-muted-foreground">{activity.action}</span>{' '}
                    <span className="font-medium">{activity.target}</span>
                  </p>
                  <div className="text-[11px] text-muted-foreground">
                    <span className="font-mono">{activity.courseCode}</span> · {activity.timestamp}
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Top performing students */}
        <Card className="lg:col-span-3 flex flex-col">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Top students</CardTitle>
              <CardDescription>Highest term averages</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin/students">
                All
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex-1 divide-y divide-border pt-0">
            {TOP_PERFORMING_STUDENTS.map((student) => (
              <div
                key={student.id}
                className="flex items-center justify-between gap-2.5 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 text-xs font-mono font-medium text-muted-foreground tabular-nums shrink-0">
                    {String(student.rank).padStart(2, '0')}
                  </span>
                  <UserAvatar name={student.name} src={student.avatarUrl} size="sm" />
                  <div className="min-w-0 leading-tight">
                    <div className="text-sm font-medium text-foreground truncate">
                      {student.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {student.department}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 leading-tight">
                  <div className="font-mono text-xs font-semibold tabular-nums text-foreground">
                    {student.averageScore.toFixed(1)}%
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {student.gpa.toFixed(2)} GPA
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* Row 3: Recent submissions table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">
              Recent submissions
            </h2>
            <p className="text-xs text-muted-foreground">
              Latest student uploads across active courses and review queues
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/results">
              View reports
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <DataTable
          data={submissions}
          columns={submissionColumns}
          pageSize={6}
          searchPlaceholder="Filter submissions by student or assessment…"
          searchFilter={(row, q) =>
            row.studentName.toLowerCase().includes(q) ||
            row.assessmentTitle.toLowerCase().includes(q) ||
            row.courseCode.toLowerCase().includes(q)
          }
        />
      </section>

      {/* Quick Create Assessment Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Create assessment</DialogTitle>
            <DialogDescription>
              Add a new assessment record to the local frontend workspace.
            </DialogDescription>
          </DialogHeader>
          <CreateAssessmentForm
            courses={courses}
            onSubmit={handleCreate}
            onCancel={() => setCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
