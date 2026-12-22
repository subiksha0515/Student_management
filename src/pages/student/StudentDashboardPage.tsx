import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, ClipboardCheck } from 'lucide-react';
import {
  AdmissionStatusBadge,
  AdmissionStatusNotice,
} from '@/src/components/common/AdmissionStatusNotice';
import { PageHeader } from '@/src/components/common/PageHeader';
import { StatCard } from '@/src/components/common/StatCard';
import { StudentProgressChart } from '@/src/components/charts/StudentProgressChart';
import { Button } from '@/src/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/src/components/ui/card';
import { useAuth } from '@/src/hooks/useAuth';
import { assessmentService } from '@/src/services/assessmentService';
import {
  participantAuthService,
  type StudentAssignedAssessment,
} from '@/src/services/participantAuthService';
import { analyticsService } from '@/src/services/portalDataService';
import { SubmissionStatus } from '@/src/types';
import { formatDateTime, letterGrade } from '@/src/utils/format';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const enrolledCourses = user?.enrolledCourses ?? ['CS-301', 'CS-340', 'STAT-210', 'DES-204'];

  const [assigned, setAssigned] = useState<StudentAssignedAssessment[]>([]);

  useEffect(() => {
    let active = true;
    participantAuthService
      .getStudentAssignedAssessments()
      .then((rows) => {
        if (active) setAssigned(rows);
      })
      .catch(() => {
        if (active) setAssigned([]);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const upcoming = assigned
    .filter((a) => a.participationStatus !== 'submitted' && a.access.code !== 'EXPIRED')
    .slice(0, 4);

  const mySubmissions = assessmentService
    .getSubmissions()
    .filter((s) => s.studentId === (user?.id ?? 'stu-1001'));

  const gradedSubmissions = mySubmissions.filter((s) => s.status === SubmissionStatus.GRADED);
  const progressData = analyticsService.getStudentProgress();

  const avgPercent =
    gradedSubmissions.length > 0
      ? gradedSubmissions.reduce(
          (acc, s) => acc + ((s.score ?? 0) / Math.max(s.maxScore, 1)) * 100,
          0
        ) / gradedSubmissions.length
      : 92.3;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] ?? 'Maya'}`}
        description={`${user?.cohort ?? 'Fall 2026'} · ${enrolledCourses.length} enrolled courses · ${user?.standing ?? 'Honors'}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild variant="outline">
              <Link to="/student/schedule">
                <CalendarDays className="h-4 w-4" />
                View schedule
              </Link>
            </Button>
            <Button asChild className="bg-[#0F2544] text-white hover:bg-[#173661]">
              <Link to="/student/mcq-exams">
                <ClipboardCheck className="h-4 w-4" />
                MCQ Exams
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Cumulative GPA"
          value={(user?.gpa ?? 3.84).toFixed(2)}
          helper={user?.standing ?? 'Honors'}
          trend={{ label: '+0.08 this term', tone: 'positive' }}
        />
        <StatCard
          label="Average assessment score"
          value={`${avgPercent.toFixed(1)}%`}
          helper={`Grade ${letterGrade(avgPercent, 100)}`}
          trend={{ label: 'Above cohort avg', tone: 'positive' }}
        />
        <StatCard
          label="Published assessments"
          value={upcoming.length}
          helper={`${upcoming.filter((a) => a.admissionStatus === 'admitted').length} admitted`}
        />
        <StatCard
          label="Graded returns"
          value={gradedSubmissions.length}
          helper="Feedback ready to review"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <StudentProgressChart data={progressData} />
        </div>

        <Card className="xl:col-span-5 flex flex-col">
          <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Published assessments</CardTitle>
              <CardDescription>Schedule &amp; your admission status</CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link to="/student/assessments">
                All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex-1 divide-y divide-border pt-0">
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No published assessments right now.
              </p>
            ) : (
              upcoming.map((item) => (
                <div
                  key={item.id}
                  className="space-y-2 py-3.5 first:pt-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <span className="font-mono">{item.code}</span> · {item.assessmentType} · Ends{' '}
                        <span className="tabular-nums">{formatDateTime(item.endDate)}</span>
                      </div>
                    </div>
                    <AdmissionStatusBadge status={item.admissionStatus} />
                  </div>
                  <AdmissionStatusNotice
                    compact
                    status={item.admissionStatus}
                    message={item.admissionMessage}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
