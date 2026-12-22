import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { StatCard } from '@/src/components/common/StatCard';
import { StatusBadge } from '@/src/components/common/StatusBadge';
import { UserAvatar } from '@/src/components/common/UserAvatar';
import { EmptyState } from '@/src/components/common/EmptyState';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { StudentFormModal } from '@/src/components/forms/StudentFormModal';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/src/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/src/components/ui/table';
import { studentService } from '@/src/services/portalDataService';
import { AccountStatus } from '@/src/types';
import { formatShortDate, letterGrade } from '@/src/utils/format';
import type { StudentFormValues } from '@/src/utils/validation';

export function AdminStudentDetailPage() {
  const { studentId = '' } = useParams<{ studentId: string }>();
  const navigate = useNavigate();

  const [, setVersion] = useState(0);
  const [editOpen, setEditOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);

  const record = studentService.getStudentDetail(studentId);

  if (!record) {
    return (
      <div className="space-y-6">
        <Button asChild variant="ghost" size="sm">
          <Link to="/admin/students">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Student Management
          </Link>
        </Button>
        <EmptyState
          title="Student record not found"
          description="This student profile may have been removed or the URL is invalid."
          action={
            <Button onClick={() => navigate('/admin/students')}>
              Return to directory
            </Button>
          }
        />
      </div>
    );
  }

  const { student, detail } = record;
  const accountStatus = student.accountStatus ?? AccountStatus.ACTIVE;
  const isActive = accountStatus === AccountStatus.ACTIVE;

  const handleSave = (values: StudentFormValues, existingId?: string) => {
    if (!existingId) return;
    studentService.updateStudent(existingId, values);
    setVersion((v) => v + 1);
    toast.success('Student profile updated');
  };

  const handleToggleStatus = () => {
    const nextStatus = isActive ? AccountStatus.INACTIVE : AccountStatus.ACTIVE;
    studentService.toggleStudentStatus(student.id, nextStatus);
    setVersion((v) => v + 1);
    toast.success(
      nextStatus === AccountStatus.INACTIVE
        ? 'Student account deactivated'
        : 'Student account reactivated'
    );
  };

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <div>
        <Link
          to="/admin/students"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Student Management
        </Link>
      </div>

      {/* Profile Header */}
      <Card>
        <CardContent className="p-6 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <UserAvatar name={student.name} src={student.avatarUrl} size="lg" />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                  {student.name}
                </h1>
                <StatusBadge status={accountStatus} />
              </div>
              <div className="text-sm text-muted-foreground">
                <span className="font-mono text-foreground">{student.studentId}</span>
                <span aria-hidden="true"> · </span>
                <span>{student.department}</span>
                <span aria-hidden="true"> · </span>
                <span>
                  {student.year ?? '—'}, Section {student.section ?? '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit details
            </Button>
            <Button
              variant={isActive ? 'outline' : 'default'}
              className={
                isActive
                  ? 'text-destructive border-[#fecaca] hover:bg-[#fef2f2]'
                  : 'bg-[#0F2544] text-white hover:bg-[#173663]'
              }
              onClick={() => setStatusDialogOpen(true)}
            >
              {isActive ? (
                <>
                  <UserX className="h-4 w-4" aria-hidden="true" />
                  Deactivate
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" aria-hidden="true" />
                  Reactivate
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Average Score"
          value={`${detail.averageScore}%`}
          helper={`Grade ${letterGrade(detail.averageScore, 100)} · GPA ${(student.gpa ?? 0).toFixed(2)}`}
          trend={{ label: student.standing ?? 'Good Standing', tone: 'positive' }}
        />
        <StatCard
          label="Assessments Completed"
          value={`${detail.completedAssessments}/${detail.totalAssessments}`}
          helper="Fall 2026 coursework"
        />
        <StatCard
          label="Coding Performance"
          value={`${detail.codingAccuracy}%`}
          helper={`${detail.problemsSolved}/${detail.totalProblems} problems solved`}
          trend={{ label: detail.primaryLanguage, tone: 'neutral' }}
        />
        <StatCard
          label="Project Submissions"
          value={detail.projectSubmissions.length}
          helper={`${detail.projectSubmissions.filter((p) => p.score !== null).length} graded · ${detail.projectSubmissions.filter((p) => p.score === null).length} in review`}
        />
      </div>

      {/* Personal Information + Coding Performance Chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
            <CardDescription>Verified student enrollment record</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border text-sm">
              {[
                { label: 'Student ID', value: student.studentId ?? '—', mono: true },
                { label: 'Full Name', value: student.name },
                { label: 'Email', value: student.email },
                { label: 'Phone', value: student.phone ?? '—', mono: true },
                { label: 'Department', value: student.department },
                { label: 'Year', value: student.year ?? '—' },
                { label: 'Section', value: student.section ? `Section ${student.section}` : '—' },
                { label: 'Batch', value: student.batch ?? '—', mono: true },
                { label: 'Faculty Advisor', value: student.advisor ?? '—' },
                { label: 'Attendance Rate', value: `${student.attendanceRate ?? 0}%`, mono: true },
                { label: 'Last Active', value: formatShortDate(student.lastActive), mono: true },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                >
                  <dt className="text-muted-foreground">{item.label}</dt>
                  <dd
                    className={
                      item.mono
                        ? 'font-mono text-xs text-foreground tabular-nums text-right'
                        : 'text-foreground text-right'
                    }
                  >
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader className="pb-3">
            <CardTitle>Coding performance</CardTitle>
            <CardDescription>
              Topic accuracy and recent automated challenge evaluations ({detail.primaryLanguage})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 flex-1">
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={detail.codingByTopic}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e3e6ec" vertical={false} />
                  <XAxis
                    dataKey="topic"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: '#5c6678' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: '#5c6678' }}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e3e6ec',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [`${value}%`, 'Accuracy']}
                  />
                  <Bar dataKey="score" fill="#0F2544" radius={[4, 4, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-border rounded-md border border-border">
              {detail.recentCodingChallenges.map((challenge) => (
                <div
                  key={challenge.id}
                  className="flex flex-col gap-1.5 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-foreground truncate">
                      {challenge.title}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {challenge.language} · {challenge.difficulty} · {challenge.submittedAt}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {challenge.testsPassed} tests
                    </span>
                    <Badge variant={challenge.score >= 85 ? 'success' : 'secondary'}>
                      {challenge.score}%
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assessment History */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Assessment history</CardTitle>
          <CardDescription>Complete record of MCQ tests, coding challenges, exams, and lab reports</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Assessment</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Score</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detail.assessmentHistory.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium text-foreground">{item.title}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {item.courseCode}
                  </TableCell>
                  <TableCell className="text-xs text-foreground">{item.type}</TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                    {item.date}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums whitespace-nowrap">
                    {item.score !== null ? (
                      <>
                        {item.score}/{item.maxScore}{' '}
                        <span className="text-muted-foreground">
                          ({letterGrade(item.score, item.maxScore)})
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Project Submissions */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Project submissions</CardTitle>
          <CardDescription>Team milestones, deliverables, and faculty evaluation notes</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border pt-0">
          {detail.projectSubmissions.map((proj) => (
            <div
              key={proj.id}
              className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1 min-w-0 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-mono font-medium text-foreground">{proj.courseCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{proj.teamName}</span>
                  <span aria-hidden="true">·</span>
                  <span>{proj.milestone}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{proj.submittedAt}</span>
                </div>
                <h3 className="font-display text-sm font-semibold text-foreground">
                  {proj.projectTitle}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {proj.reviewerNote}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <StatusBadge status={proj.status} />
                <span className="font-mono text-xs font-medium tabular-nums text-foreground whitespace-nowrap">
                  {proj.score !== null ? `${proj.score}/${proj.maxScore}` : 'In review'}
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <StudentFormModal
        open={editOpen}
        onOpenChange={setEditOpen}
        student={student}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={statusDialogOpen}
        onOpenChange={setStatusDialogOpen}
        title={isActive ? 'Deactivate student account?' : 'Reactivate student account?'}
        description={
          isActive
            ? `${student.name} (${student.studentId}) will be marked Inactive and paused from upcoming assessments.`
            : `${student.name} (${student.studentId}) will regain Active access to assessments.`
        }
        confirmLabel={isActive ? 'Deactivate' : 'Reactivate'}
        destructive={isActive}
        onConfirm={handleToggleStatus}
      />
    </div>
  );
}
