export type ReportCategory = 'MCQ' | 'Coding' | 'Project';

export type DateRangeFilter = 'all' | '30d' | '90d' | 'fall2026';

export interface ReportFilterState {
  dateRange: DateRangeFilter;
  batch: string;
  assessmentId: string;
  search: string;
}

export interface StudentReportRecord {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  email: string;
  department: string;
  batch: string;
  year: string;
  section: string;
  assessmentId: string;
  assessmentTitle: string;
  courseCode: string;
  subject: string;
  category: ReportCategory;
  date: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  mcqCorrect?: number;
  mcqTotal?: number;
  codingPassedCases?: number;
  codingTotalCases?: number;
  projectStatus?: string;
  reviewer?: string;
  feedback?: string;
}

export interface AssessmentCatalogItem {
  id: string;
  title: string;
  courseCode: string;
  subject: string;
  category: ReportCategory;
  date: string;
  maxScore: number;
  passThreshold: number;
}

export interface StudentAggregateRow {
  id: string;
  studentCode: string;
  studentName: string;
  email: string;
  department: string;
  batch: string;
  year: string;
  section: string;
  testsAttended: number;
  averagePct: number;
  highestPct: number;
  mcqAvgPct: number | null;
  mcqAccuracyPct: number | null;
  codingAvgPct: number | null;
  codingSuccessRatePct: number | null;
  projectAvgPct: number | null;
  passRatePct: number;
  passedCount: number;
  failedCount: number;
  standing: 'Honors' | 'Proficient' | 'Needs Improvement';
}

export interface AssessmentAggregateRow {
  id: string;
  title: string;
  courseCode: string;
  subject: string;
  category: ReportCategory;
  date: string;
  submissions: number;
  averagePct: number;
  highestPct: number;
  lowestPct: number;
  passRatePct: number;
  maxScore: number;
}

export interface BatchComparisonRow {
  batch: string;
  studentsCount: number;
  averagePct: number;
  mcqAvgPct: number;
  codingAvgPct: number;
  projectAvgPct: number;
  passRatePct: number;
}

export interface SubjectInsightRow {
  subject: string;
  courseCode: string;
  averagePct: number;
  assessmentsCount: number;
  mcqAvgPct: number | null;
  codingAvgPct: number | null;
  projectAvgPct: number | null;
  status: 'Strength' | 'On Track' | 'Needs Focus';
}

export interface ProgressPoint {
  date: string;
  label: string;
  scorePct: number;
  assessmentTitle: string;
  category: ReportCategory;
  targetPct: number;
}

export interface AdminReportSummary {
  totalRecords: number;
  uniqueStudents: number;
  overallAveragePct: number;
  passPercentage: number;
  mcqAveragePct: number;
  mcqAccuracyPct: number;
  codingAveragePct: number;
  codingSuccessRatePct: number;
  projectAveragePct: number;
  atRiskCount: number;
  topPerformerCount: number;
  classTrend: Array<{
    period: string;
    overall: number;
    mcq: number;
    coding: number;
    project: number;
    passRate: number;
  }>;
  categoryBreakdown: Array<{
    category: ReportCategory;
    averagePct: number;
    passRatePct: number;
    submissions: number;
  }>;
  batchComparison: BatchComparisonRow[];
  assessmentResults: AssessmentAggregateRow[];
  studentResults: StudentAggregateRow[];
  topPerformers: StudentAggregateRow[];
  needsImprovement: StudentAggregateRow[];
}

export interface StudentPersonalReport {
  studentId: string;
  studentName: string;
  studentCode: string;
  batch: string;
  department: string;
  totalTestsAttended: number;
  averageMarksPct: number;
  highestMarksPct: number;
  mcqAccuracyPct: number;
  mcqCorrectTotal: number;
  mcqQuestionsTotal: number;
  codingSuccessRatePct: number;
  codingPassedTotal: number;
  codingCasesTotal: number;
  projectAveragePct: number;
  projectCount: number;
  passedCount: number;
  progressOverTime: ProgressPoint[];
  subjectInsights: SubjectInsightRow[];
  categorySummary: Array<{
    category: ReportCategory;
    averagePct: number;
    count: number;
  }>;
  records: StudentReportRecord[];
}
