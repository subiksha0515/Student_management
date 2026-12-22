import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  FilterX,
  MessageSquare,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { SearchInput } from '@/src/components/common/SearchInput';
import { StatCard } from '@/src/components/common/StatCard';
import { EmptyState } from '@/src/components/common/EmptyState';
import { DataTable } from '@/src/components/tables/DataTable';
import {
  StudentProgressLineChart,
  StudentSubjectStrengthsChart,
} from '@/src/components/charts/ReportCharts';
import { Button } from '@/src/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/src/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { useAuth } from '@/src/hooks/useAuth';
import { reportService } from '@/src/services/reportService';
import type {
  DateRangeFilter,
  StudentReportRecord,
  SubjectInsightRow,
  TableColumn,
} from '@/src/types';
import { exportStudentReportExcel, exportStudentReportPdf } from '@/src/utils/exportReports';
import { formatDate, letterGrade } from '@/src/utils/format';

function SubjectStatusLabel({ status }: { status: SubjectInsightRow['status'] }) {
  if (status === 'Strength') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803d] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Strength
      </span>
    );
  }
  if (status === 'Needs Focus') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b45309] whitespace-nowrap">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Needs Focus
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1d4ed8] whitespace-nowrap">
      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
      On Track
    </span>
  );
}

export function StudentGradesPage() {
  const { user } = useAuth();
  const studentId = user?.id ?? 'stu-1001';

  const [dateRange, setDateRange] = useState<DateRangeFilter>('fall2026');
  const [assessmentId, setAssessmentId] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<StudentReportRecord | null>(null);

  const availableAssessments = useMemo(
    () => reportService.getStudentAvailableAssessments(studentId),
    [studentId]
  );

  // Strictly scoped to ONLY the logged-in student's records
  const report = useMemo(
    () =>
      reportService.getStudentPersonalReport(studentId, {
        dateRange,
        assessmentId,
        search,
      }),
    [studentId, dateRange, assessmentId, search]
  );

  const hasActiveFilters =
    dateRange !== 'fall2026' || assessmentId !== 'ALL' || search.trim().length > 0;

  const handleReset = () => {
    setDateRange('fall2026');
    setAssessmentId('ALL');
    setSearch('');
  };

  const handleExportExcel = () => {
    try {
      exportStudentReportExcel(report);
      toast.success('Personal report downloaded (.xlsx)');
    } catch {
      toast.error('Failed to generate Excel report');
    }
  };

  const handleExportPdf = () => {
    try {
      exportStudentReportPdf(report);
      toast.success('Personal report downloaded (.pdf)');
    } catch {
      toast.error('Failed to generate PDF report');
    }
  };

  const columns: TableColumn<StudentReportRecord>[] = [
    {
      key: 'assessment',
      header: 'Assessment',
      sortable: true,
      sortValue: (row) => row.assessmentTitle,
      cell: (row) => (
        <div className="min-w-[220px]">
          <div className="font-medium text-foreground">{row.assessmentTitle}</div>
          <div className="text-xs text-muted-foreground">
            <span className="font-mono">{row.courseCode}</span> · {row.subject}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Type',
      sortable: true,
      sortValue: (row) => row.category,
      cell: (row) => {
        const tone =
          row.category === 'MCQ'
            ? 'text-[#1d4ed8]'
            : row.category === 'Coding'
              ? 'text-[#0f766e]'
              : 'text-[#b45309]';
        return <span className={`text-xs font-medium whitespace-nowrap ${tone}`}>{row.category}</span>;
      },
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      sortValue: (row) => new Date(row.date).getTime(),
      cell: (row) => (
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {formatDate(row.date)}
        </span>
      ),
    },
    {
      key: 'score',
      header: 'Marks',
      align: 'right',
      sortable: true,
      sortValue: (row) => row.percentage,
      cell: (row) => (
        <span className="font-mono text-xs font-medium tabular-nums text-foreground whitespace-nowrap">
          {row.score}/{row.maxScore} · {row.percentage}% ({letterGrade(row.score, row.maxScore)})
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Result',
      sortable: true,
      sortValue: (row) => (row.passed ? 1 : 0),
      cell: (row) =>
        row.passed ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803d] whitespace-nowrap">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Passed
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b91c1c] whitespace-nowrap">
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Needs Review
          </span>
        ),
    },
    {
      key: 'feedback',
      header: 'Notes',
      align: 'right',
      cell: (row) => (
        <Button
          variant="outline"
          size="sm"
          disabled={!row.feedback}
          onClick={(e) => {
            e.stopPropagation();
            setSelected(row);
          }}
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          Feedback
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Reports & Grades"
        description={`Personal academic analytics, progress trends, and instructor feedback for ${report.studentName} (${report.studentCode}).`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={handleExportExcel}>
              <FileSpreadsheet className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
              Export Excel
            </Button>
            <Button
              onClick={handleExportPdf}
              className="bg-[#0F2544] text-white hover:bg-[#173663]"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              Export PDF
            </Button>
          </div>
        }
      />

      {/* Student Filter Bar */}
      <section
        aria-label="Personal report filters"
        className="rounded-lg border border-border bg-card p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center flex-1">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search assessment, course, or type…"
            className="sm:w-[260px]"
          />

          <Select
            value={dateRange}
            onValueChange={(val) => setDateRange(val as DateRangeFilter)}
          >
            <SelectTrigger className="w-full sm:w-[160px]" aria-label="Date range">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fall2026">Fall 2026 Term</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
              <SelectItem value="90d">Last 90 Days</SelectItem>
              <SelectItem value="all">All Dates</SelectItem>
            </SelectContent>
          </Select>

          <Select value={assessmentId} onValueChange={setAssessmentId}>
            <SelectTrigger className="w-full sm:w-[240px]" aria-label="Assessment filter">
              <SelectValue placeholder="All assessments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All My Assessments</SelectItem>
              {availableAssessments.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.courseCode} · {item.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            Batch {report.batch} · Private view
          </span>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleReset}>
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </section>

      {/* Personal KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Tests Attended"
          value={report.totalTestsAttended}
          helper={`${report.passedCount} passed`}
        />
        <StatCard
          label="Average Marks"
          value={`${report.averageMarksPct}%`}
          helper={`Standing: ${report.averageMarksPct >= 85 ? 'Honors' : report.averageMarksPct >= 65 ? 'Proficient' : 'Needs Focus'}`}
        />
        <StatCard
          label="Highest Marks"
          value={`${report.highestMarksPct}%`}
          helper="Best recorded score"
          trend={report.highestMarksPct >= 85 ? { label: 'Distinction', tone: 'positive' } : undefined}
        />
        <StatCard
          label="MCQ Accuracy"
          value={`${report.mcqAccuracyPct}%`}
          helper={
            report.mcqQuestionsTotal > 0
              ? `${report.mcqCorrectTotal}/${report.mcqQuestionsTotal} correct`
              : 'No MCQ data'
          }
        />
        <StatCard
          label="Coding Success Rate"
          value={`${report.codingSuccessRatePct}%`}
          helper={
            report.codingCasesTotal > 0
              ? `${report.codingPassedTotal}/${report.codingCasesTotal} test cases`
              : 'No coding data'
          }
        />
        <StatCard
          label="Project Scores"
          value={`${report.projectAveragePct}%`}
          helper={`${report.projectCount} evaluated ${report.projectCount === 1 ? 'project' : 'projects'}`}
        />
      </div>

      {/* Personal Analytics Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <StudentProgressLineChart data={report.progressOverTime} />
        </div>
        <div className="xl:col-span-5">
          <StudentSubjectStrengthsChart data={report.subjectInsights} />
        </div>
      </div>

      {/* Subject Strengths & Focus Summary */}
      <section className="rounded-lg border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-display text-base font-semibold text-foreground">
            Subject Breakdown
          </h2>
          <p className="text-xs text-muted-foreground">
            Summary of your strengths (≥ 85%) and subjects that need additional review (&lt; 75%)
          </p>
        </div>
        {report.subjectInsights.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No subject records found"
              description="Adjust your active filters to see subject-level breakdowns."
              className="border-0 bg-transparent py-8"
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {report.subjectInsights.map((subj) => (
              <div
                key={subj.courseCode}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="font-medium text-foreground">{subj.subject}</div>
                  <div className="text-xs text-muted-foreground">
                    <span className="font-mono">{subj.courseCode}</span> · {subj.assessmentsCount}{' '}
                    {subj.assessmentsCount === 1 ? 'evaluation' : 'evaluations'}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-5">
                  {subj.mcqAvgPct !== null && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      MCQ <span className="font-mono font-medium text-foreground">{subj.mcqAvgPct}%</span>
                    </span>
                  )}
                  {subj.codingAvgPct !== null && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Coding <span className="font-mono font-medium text-foreground">{subj.codingAvgPct}%</span>
                    </span>
                  )}
                  {subj.projectAvgPct !== null && (
                    <span className="text-xs text-muted-foreground tabular-nums">
                      Project <span className="font-mono font-medium text-foreground">{subj.projectAvgPct}%</span>
                    </span>
                  )}
                  <span className="font-mono text-sm font-semibold tabular-nums text-foreground min-w-[48px] text-right">
                    {subj.averagePct}%
                  </span>
                  <div className="min-w-[100px] flex justify-end">
                    <SubjectStatusLabel status={subj.status} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Detailed Personal Results Table */}
      <DataTable
        data={report.records}
        columns={columns}
        pageSize={8}
        emptyTitle="No matching results"
        emptyDescription="No evaluations match your current filters."
        onRowClick={(row) => {
          if (row.feedback) setSelected(row);
        }}
      />

      {/* Feedback Dialog */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-w-md">
          {selected && (
            <>
              <DialogHeader>
                <div className="font-mono text-xs text-muted-foreground mb-1">
                  {selected.courseCode} · {selected.category}
                </div>
                <DialogTitle>{selected.assessmentTitle}</DialogTitle>
                <DialogDescription>
                  Reviewed by {selected.reviewer ?? 'Course Faculty'} · {formatDate(selected.date)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-1">
                <div className="flex items-baseline justify-between rounded-md bg-muted/70 px-4 py-3">
                  <span className="text-sm text-muted-foreground">Final score</span>
                  <span className="font-display text-xl font-semibold tabular-nums text-foreground">
                    {selected.score}/{selected.maxScore}{' '}
                    <span className="text-sm font-medium text-primary">
                      ({selected.percentage}% · {letterGrade(selected.score, selected.maxScore)})
                    </span>
                  </span>
                </div>
                {selected.category === 'MCQ' && selected.mcqTotal && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                    <span>MCQ Accuracy</span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {selected.mcqCorrect}/{selected.mcqTotal} questions correct
                    </span>
                  </div>
                )}
                {selected.category === 'Coding' && selected.codingTotalCases && (
                  <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
                    <span>Test Case Summary</span>
                    <span className="font-mono font-medium text-foreground tabular-nums">
                      {selected.codingPassedCases}/{selected.codingTotalCases} cases passed
                    </span>
                  </div>
                )}
                <div className="space-y-1.5 text-sm">
                  <h4 className="font-medium text-foreground">Instructor feedback</h4>
                  <p className="text-muted-foreground leading-relaxed">{selected.feedback}</p>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={() => setSelected(null)}>Close</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
