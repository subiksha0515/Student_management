import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  FilterX,
  TrendingDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/src/components/common/PageHeader';
import { SearchInput } from '@/src/components/common/SearchInput';
import { StatCard } from '@/src/components/common/StatCard';
import { EmptyState } from '@/src/components/common/EmptyState';
import { DataTable } from '@/src/components/tables/DataTable';
import {
  AssessmentPerformanceBarChart,
  BatchComparisonChart,
  CategoryComparisonChart,
  ClassPerformanceTrendChart,
} from '@/src/components/charts/ReportCharts';
import { Button } from '@/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/src/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/src/components/ui/tabs';
import { reportService } from '@/src/services/reportService';
import type {
  AssessmentAggregateRow,
  DateRangeFilter,
  ReportFilterState,
  StudentAggregateRow,
  TableColumn,
} from '@/src/types';
import { exportAdminReportExcel, exportAdminReportPdf } from '@/src/utils/exportReports';
import { formatDate } from '@/src/utils/format';

const DEFAULT_FILTERS: ReportFilterState = {
  dateRange: 'fall2026',
  batch: 'ALL',
  assessmentId: 'ALL',
  search: '',
};

function StandingLabel({ standing }: { standing: StudentAggregateRow['standing'] }) {
  if (standing === 'Honors') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803d] whitespace-nowrap">
        <Award className="h-3.5 w-3.5" aria-hidden="true" />
        Honors
      </span>
    );
  }
  if (standing === 'Needs Improvement') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b91c1c] whitespace-nowrap">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Needs Improvement
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1d4ed8] whitespace-nowrap">
      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
      Proficient
    </span>
  );
}

function CategoryLabel({ category }: { category: AssessmentAggregateRow['category'] }) {
  const tone =
    category === 'MCQ'
      ? 'text-[#1d4ed8]'
      : category === 'Coding'
        ? 'text-[#0f766e]'
        : 'text-[#b45309]';
  return <span className={`text-xs font-medium whitespace-nowrap ${tone}`}>{category}</span>;
}

export function AdminResultsPage() {
  const [filters, setFilters] = useState<ReportFilterState>(DEFAULT_FILTERS);

  const batches = useMemo(() => reportService.getBatches(), []);
  const catalog = useMemo(() => reportService.getAssessmentCatalog(), []);

  const summary = useMemo(() => reportService.getAdminReportSummary(filters), [filters]);

  const hasActiveFilters =
    filters.dateRange !== 'fall2026' ||
    filters.batch !== 'ALL' ||
    filters.assessmentId !== 'ALL' ||
    filters.search.trim().length > 0;

  const handleResetFilters = () => setFilters(DEFAULT_FILTERS);

  const handleExportExcel = () => {
    try {
      exportAdminReportExcel(summary, filters);
      toast.success('Excel workbook downloaded (.xlsx)');
    } catch {
      toast.error('Failed to generate Excel report');
    }
  };

  const handleExportPdf = () => {
    try {
      exportAdminReportPdf(summary, filters);
      toast.success('PDF report downloaded (.pdf)');
    } catch {
      toast.error('Failed to generate PDF report');
    }
  };

  const studentColumns: TableColumn<StudentAggregateRow>[] = [
    {
      key: 'student',
      header: 'Student',
      sortable: true,
      sortValue: (r) => r.studentName,
      cell: (r) => (
        <div className="min-w-[200px]">
          <Link
            to={`/admin/students/${r.id}`}
            className="font-medium text-foreground hover:text-primary transition-colors"
          >
            {r.studentName}
          </Link>
          <div className="text-xs text-muted-foreground font-mono">
            {r.studentCode} · {r.department}
          </div>
        </div>
      ),
    },
    {
      key: 'batch',
      header: 'Batch',
      sortable: true,
      sortValue: (r) => r.batch,
      cell: (r) => (
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {r.batch} · Sec {r.section}
        </span>
      ),
    },
    {
      key: 'testsAttended',
      header: 'Tests',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.testsAttended,
      cell: (r) => <span className="font-mono text-xs tabular-nums">{r.testsAttended}</span>,
    },
    {
      key: 'averagePct',
      header: 'Overall Avg',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.averagePct,
      cell: (r) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
          {r.averagePct}%
        </span>
      ),
    },
    {
      key: 'mcqAvgPct',
      header: 'MCQ',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.mcqAvgPct ?? -1,
      cell: (r) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {r.mcqAvgPct !== null ? `${r.mcqAvgPct}%` : '—'}
        </span>
      ),
    },
    {
      key: 'codingAvgPct',
      header: 'Coding',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.codingAvgPct ?? -1,
      cell: (r) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {r.codingAvgPct !== null ? `${r.codingAvgPct}%` : '—'}
        </span>
      ),
    },
    {
      key: 'projectAvgPct',
      header: 'Project',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.projectAvgPct ?? -1,
      cell: (r) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground">
          {r.projectAvgPct !== null ? `${r.projectAvgPct}%` : '—'}
        </span>
      ),
    },
    {
      key: 'passRatePct',
      header: 'Pass Rate',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.passRatePct,
      cell: (r) => (
        <span className="font-mono text-xs tabular-nums text-foreground">
          {r.passRatePct}%
        </span>
      ),
    },
    {
      key: 'standing',
      header: 'Standing',
      sortable: true,
      sortValue: (r) => r.standing,
      cell: (r) => <StandingLabel standing={r.standing} />,
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      cell: (r) => (
        <Button variant="ghost" size="sm" asChild>
          <Link to={`/admin/students/${r.id}`}>
            Profile
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </Button>
      ),
    },
  ];

  const assessmentColumns: TableColumn<AssessmentAggregateRow>[] = [
    {
      key: 'assessment',
      header: 'Assessment',
      sortable: true,
      sortValue: (r) => r.title,
      cell: (r) => (
        <div className="min-w-[230px]">
          <div className="font-medium text-foreground">{r.title}</div>
          <div className="text-xs text-muted-foreground">
            <span className="font-mono">{r.courseCode}</span> · {r.subject}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Type',
      sortable: true,
      sortValue: (r) => r.category,
      cell: (r) => <CategoryLabel category={r.category} />,
    },
    {
      key: 'date',
      header: 'Date',
      sortable: true,
      sortValue: (r) => new Date(r.date).getTime(),
      cell: (r) => (
        <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
          {formatDate(r.date)}
        </span>
      ),
    },
    {
      key: 'submissions',
      header: 'Submissions',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.submissions,
      cell: (r) => <span className="font-mono text-xs tabular-nums">{r.submissions}</span>,
    },
    {
      key: 'averagePct',
      header: 'Average',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.averagePct,
      cell: (r) => (
        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
          {r.averagePct}%
        </span>
      ),
    },
    {
      key: 'range',
      header: 'Low / High',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.highestPct - r.lowestPct,
      cell: (r) => (
        <span className="font-mono text-xs tabular-nums text-muted-foreground whitespace-nowrap">
          {r.lowestPct}% – {r.highestPct}%
        </span>
      ),
    },
    {
      key: 'passRatePct',
      header: 'Pass %',
      align: 'right',
      sortable: true,
      sortValue: (r) => r.passRatePct,
      cell: (r) => (
        <span
          className={`font-mono text-xs font-medium tabular-nums ${
            r.passRatePct >= 80
              ? 'text-[#15803d]'
              : r.passRatePct >= 65
                ? 'text-[#b45309]'
                : 'text-[#b91c1c]'
          }`}
        >
          {r.passRatePct}%
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Results & Reports"
        description="Consolidated performance analytics across MCQ exams, coding evaluations, and project deliverables."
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

      {/* Filter Bar */}
      <section
        aria-label="Report filters"
        className="rounded-lg border border-border bg-card p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center flex-1">
          <SearchInput
            value={filters.search}
            onChange={(val) => setFilters((f) => ({ ...f, search: val }))}
            placeholder="Search student, ID, or department…"
            className="sm:col-span-2 lg:w-[260px]"
          />

          <Select
            value={filters.dateRange}
            onValueChange={(val) =>
              setFilters((f) => ({ ...f, dateRange: val as DateRangeFilter }))
            }
          >
            <SelectTrigger className="w-full lg:w-[160px]" aria-label="Date range">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fall2026">Fall 2026 Term</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
              <SelectItem value="90d">Last 90 Days</SelectItem>
              <SelectItem value="all">All Dates</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.batch}
            onValueChange={(val) => setFilters((f) => ({ ...f, batch: val }))}
          >
            <SelectTrigger className="w-full lg:w-[155px]" aria-label="Batch filter">
              <SelectValue placeholder="All batches" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Batches</SelectItem>
              {batches.map((b) => (
                <SelectItem key={b} value={b}>
                  Batch {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.assessmentId}
            onValueChange={(val) => setFilters((f) => ({ ...f, assessmentId: val }))}
          >
            <SelectTrigger className="w-full lg:w-[230px]" aria-label="Assessment filter">
              <SelectValue placeholder="All assessments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Assessments</SelectItem>
              {catalog.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.courseCode} · {item.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-3 lg:justify-end">
          <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
            {summary.totalRecords} records · {summary.uniqueStudents} students
          </span>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleResetFilters}>
              <FilterX className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </Button>
          )}
        </div>
      </section>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Overall Class Average"
          value={`${summary.overallAveragePct}%`}
          helper={`${summary.uniqueStudents} students evaluated`}
        />
        <StatCard
          label="Pass Percentage"
          value={`${summary.passPercentage}%`}
          helper="Passing threshold 60%"
          trend={{
            label: summary.passPercentage >= 85 ? 'Healthy' : 'Monitor',
            tone: summary.passPercentage >= 85 ? 'positive' : 'negative',
          }}
        />
        <StatCard
          label="MCQ Performance"
          value={`${summary.mcqAveragePct}%`}
          helper={`Accuracy: ${summary.mcqAccuracyPct}%`}
        />
        <StatCard
          label="Coding Performance"
          value={`${summary.codingAveragePct}%`}
          helper={`Test pass rate: ${summary.codingSuccessRatePct}%`}
        />
        <StatCard
          label="Project Evaluation"
          value={`${summary.projectAveragePct}%`}
          helper={`${summary.atRiskCount} students need focus`}
          trend={
            summary.atRiskCount > 0
              ? { label: `${summary.topPerformerCount} honors`, tone: 'positive' }
              : undefined
          }
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ClassPerformanceTrendChart data={summary.classTrend} />
        </div>
        <div className="xl:col-span-5">
          <CategoryComparisonChart data={summary.categoryBreakdown} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <BatchComparisonChart data={summary.batchComparison} />
        </div>
        <div className="xl:col-span-6">
          <AssessmentPerformanceBarChart data={summary.assessmentResults} />
        </div>
      </div>

      {/* Tabbed Breakdown Tables */}
      <Tabs defaultValue="students" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
            <TabsTrigger value="students">
              Student-Wise ({summary.studentResults.length})
            </TabsTrigger>
            <TabsTrigger value="assessments">
              Assessment-Wise ({summary.assessmentResults.length})
            </TabsTrigger>
            <TabsTrigger value="top">
              Top Performers ({summary.topPerformers.length})
            </TabsTrigger>
            <TabsTrigger value="improvement">
              Needs Improvement ({summary.needsImprovement.length})
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="students" className="mt-0">
          <DataTable
            data={summary.studentResults}
            columns={studentColumns}
            pageSize={10}
            emptyTitle="No student results match"
            emptyDescription="Adjust filters above to display student-wise analytics."
          />
        </TabsContent>

        <TabsContent value="assessments" className="mt-0">
          <DataTable
            data={summary.assessmentResults}
            columns={assessmentColumns}
            pageSize={10}
            emptyTitle="No assessment results match"
            emptyDescription="Adjust filters above to display assessment-wise breakdowns."
          />
        </TabsContent>

        <TabsContent value="top" className="mt-0">
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="border-b border-border px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  Top Performing Students
                </h3>
                <p className="text-xs text-muted-foreground">
                  Highest overall averages meeting Honors benchmark (≥ 85%)
                </p>
              </div>
              <Award className="h-4 w-4 text-[#15803d]" aria-hidden="true" />
            </div>

            {summary.topPerformers.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="No students meet honors threshold"
                  description="No records in the current filter selection reached 85% or higher."
                  className="border-0 bg-transparent py-8"
                />
              </div>
            ) : (
              <div className="divide-y divide-border">
                {summary.topPerformers.map((student, idx) => (
                  <div
                    key={student.id}
                    className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono text-sm font-semibold text-foreground tabular-nums w-6">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <Link
                          to={`/admin/students/${student.id}`}
                          className="font-medium text-foreground hover:text-primary transition-colors truncate block"
                        >
                          {student.studentName}
                        </Link>
                        <div className="text-xs text-muted-foreground truncate">
                          <span className="font-mono">{student.studentCode}</span> · {student.department} · Batch {student.batch}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 sm:gap-6">
                      <div className="text-right">
                        <div className="text-[11px] text-muted-foreground">MCQ</div>
                        <div className="font-mono text-xs font-medium tabular-nums text-foreground">
                          {student.mcqAvgPct !== null ? `${student.mcqAvgPct}%` : '—'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-muted-foreground">Coding</div>
                        <div className="font-mono text-xs font-medium tabular-nums text-foreground">
                          {student.codingAvgPct !== null ? `${student.codingAvgPct}%` : '—'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-muted-foreground">Project</div>
                        <div className="font-mono text-xs font-medium tabular-nums text-foreground">
                          {student.projectAvgPct !== null ? `${student.projectAvgPct}%` : '—'}
                        </div>
                      </div>
                      <div className="text-right min-w-[64px]">
                        <div className="text-[11px] text-muted-foreground">Average</div>
                        <div className="font-mono text-sm font-semibold tabular-nums text-[#15803d]">
                          {student.averagePct}%
                        </div>
                      </div>
                      <Button variant="outline" size="sm" asChild>
                        <Link to={`/admin/students/${student.id}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="improvement" className="mt-0">
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="border-b border-border px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  Students Requiring Improvement
                </h3>
                <p className="text-xs text-muted-foreground">
                  Students averaging below 65% in the selected window — recommended for advisor follow-up
                </p>
              </div>
              <TrendingDown className="h-4 w-4 text-[#b91c1c]" aria-hidden="true" />
            </div>

            {summary.needsImprovement.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="All filtered students are on track"
                  description="No students in the current filter selection are averaging below 65%."
                  className="border-0 bg-transparent py-8"
                />
              </div>
            ) : (
              <div className="divide-y divide-border">
                {summary.needsImprovement.map((student) => {
                  const categoryScores = [
                    { label: 'MCQ', value: student.mcqAvgPct },
                    { label: 'Coding', value: student.codingAvgPct },
                    { label: 'Project', value: student.projectAvgPct },
                  ].filter((c): c is { label: string; value: number } => c.value !== null);
                  const weakest = categoryScores.sort((a, b) => a.value - b.value)[0];

                  return (
                    <div
                      key={student.id}
                      className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            to={`/admin/students/${student.id}`}
                            className="font-medium text-foreground hover:text-primary transition-colors"
                          >
                            {student.studentName}
                          </Link>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#b91c1c]">
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                            Below 65%
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          <span className="font-mono">{student.studentCode}</span> · {student.department} · Batch {student.batch}
                          {weakest && (
                            <span>
                              {' '}· Weakest area:{' '}
                              <span className="font-medium text-foreground">
                                {weakest.label} ({weakest.value}%)
                              </span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-5 sm:gap-6">
                        <div className="text-right">
                          <div className="text-[11px] text-muted-foreground">Failed</div>
                          <div className="font-mono text-xs font-medium tabular-nums text-[#b91c1c]">
                            {student.failedCount} / {student.testsAttended}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-[11px] text-muted-foreground">Pass Rate</div>
                          <div className="font-mono text-xs font-medium tabular-nums text-foreground">
                            {student.passRatePct}%
                          </div>
                        </div>
                        <div className="text-right min-w-[64px]">
                          <div className="text-[11px] text-muted-foreground">Average</div>
                          <div className="font-mono text-sm font-semibold tabular-nums text-[#b91c1c]">
                            {student.averagePct}%
                          </div>
                        </div>
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/admin/students/${student.id}`}>Review</Link>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
