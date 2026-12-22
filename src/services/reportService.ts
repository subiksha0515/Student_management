import { MOCK_REPORT_RECORDS, REPORT_ASSESSMENT_CATALOG } from '@/src/data/mockReports';
import { MOCK_STUDENTS, STUDENT_BATCHES } from '@/src/data/mockUsers';
import type {
  AdminReportSummary,
  AssessmentAggregateRow,
  BatchComparisonRow,
  DateRangeFilter,
  ProgressPoint,
  ReportCategory,
  ReportFilterState,
  StudentAggregateRow,
  StudentPersonalReport,
  StudentReportRecord,
  SubjectInsightRow,
} from '@/src/types';

// Fixed reference anchor matching portal mock timeline (Fall 2026)
const REFERENCE_DATE = new Date('2026-12-21T00:00:00Z');
const NEEDS_IMPROVEMENT_THRESHOLD = 65;
const TOP_PERFORMER_THRESHOLD = 85;

function round1(value: number): number {
  return Number(value.toFixed(1));
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return round1(values.reduce((acc, v) => acc + v, 0) / values.length);
}

function withinDateRange(isoDate: string, range: DateRangeFilter): boolean {
  if (range === 'all' || range === 'fall2026') return true;
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return true;
  const diffDays = (REFERENCE_DATE.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
  if (range === '30d') return diffDays <= 30;
  if (range === '90d') return diffDays <= 90;
  return true;
}

function monthLabel(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d);
}

function monthKey(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' }).format(d);
}

export const reportService = {
  getAssessmentCatalog() {
    return REPORT_ASSESSMENT_CATALOG;
  },

  getBatches() {
    return [...STUDENT_BATCHES];
  },

  filterAdminRecords(filters: ReportFilterState): StudentReportRecord[] {
    const query = filters.search.trim().toLowerCase();
    return MOCK_REPORT_RECORDS.filter((row) => {
      if (!withinDateRange(row.date, filters.dateRange)) return false;
      if (filters.batch !== 'ALL' && row.batch !== filters.batch) return false;
      if (filters.assessmentId !== 'ALL' && row.assessmentId !== filters.assessmentId) return false;
      if (query) {
        const hit =
          row.studentName.toLowerCase().includes(query) ||
          row.studentCode.toLowerCase().includes(query) ||
          row.email.toLowerCase().includes(query) ||
          row.department.toLowerCase().includes(query) ||
          row.assessmentTitle.toLowerCase().includes(query);
        if (!hit) return false;
      }
      return true;
    });
  },

  getAdminReportSummary(filters: ReportFilterState): AdminReportSummary {
    const records = this.filterAdminRecords(filters);

    const overallAveragePct = mean(records.map((r) => r.percentage));
    const passCount = records.filter((r) => r.passed).length;
    const passPercentage = records.length ? round1((passCount / records.length) * 100) : 0;

    const mcqRecords = records.filter((r) => r.category === 'MCQ');
    const codingRecords = records.filter((r) => r.category === 'Coding');
    const projectRecords = records.filter((r) => r.category === 'Project');

    const mcqCorrect = mcqRecords.reduce((s, r) => s + (r.mcqCorrect ?? 0), 0);
    const mcqTotal = mcqRecords.reduce((s, r) => s + (r.mcqTotal ?? 0), 0);
    const codingPassed = codingRecords.reduce((s, r) => s + (r.codingPassedCases ?? 0), 0);
    const codingTotal = codingRecords.reduce((s, r) => s + (r.codingTotalCases ?? 0), 0);

    const mcqAveragePct = mean(mcqRecords.map((r) => r.percentage));
    const mcqAccuracyPct = mcqTotal > 0 ? round1((mcqCorrect / mcqTotal) * 100) : 0;
    const codingAveragePct = mean(codingRecords.map((r) => r.percentage));
    const codingSuccessRatePct = codingTotal > 0 ? round1((codingPassed / codingTotal) * 100) : 0;
    const projectAveragePct = mean(projectRecords.map((r) => r.percentage));

    // Class performance trend grouped by month
    const byMonth = new Map<string, { sortTs: number; rows: StudentReportRecord[] }>();
    records.forEach((r) => {
      const key = monthKey(r.date);
      const ts = new Date(r.date).getTime();
      const existing = byMonth.get(key);
      if (!existing) {
        byMonth.set(key, { sortTs: ts, rows: [r] });
      } else {
        existing.rows.push(r);
        if (ts < existing.sortTs) existing.sortTs = ts;
      }
    });

    const classTrend = Array.from(byMonth.entries())
      .sort((a, b) => a[1].sortTs - b[1].sortTs)
      .map(([period, group]) => {
        const gMcq = group.rows.filter((x) => x.category === 'MCQ');
        const gCode = group.rows.filter((x) => x.category === 'Coding');
        const gProj = group.rows.filter((x) => x.category === 'Project');
        return {
          period,
          overall: mean(group.rows.map((x) => x.percentage)),
          mcq: mean(gMcq.map((x) => x.percentage)),
          coding: mean(gCode.map((x) => x.percentage)),
          project: mean(gProj.map((x) => x.percentage)),
          passRate: group.rows.length
            ? round1((group.rows.filter((x) => x.passed).length / group.rows.length) * 100)
            : 0,
        };
      });

    // Category breakdown
    const categories: ReportCategory[] = ['MCQ', 'Coding', 'Project'];
    const categoryBreakdown = categories.map((cat) => {
      const list = records.filter((r) => r.category === cat);
      return {
        category: cat,
        averagePct: mean(list.map((r) => r.percentage)),
        passRatePct: list.length
          ? round1((list.filter((r) => r.passed).length / list.length) * 100)
          : 0,
        submissions: list.length,
      };
    });

    // Batch-wise comparison
    const batchMap = new Map<string, StudentReportRecord[]>();
    records.forEach((r) => {
      const list = batchMap.get(r.batch) ?? [];
      list.push(r);
      batchMap.set(r.batch, list);
    });

    const batchComparison: BatchComparisonRow[] = Array.from(batchMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([batch, list]) => {
        const unique = new Set(list.map((x) => x.studentId)).size;
        return {
          batch,
          studentsCount: unique,
          averagePct: mean(list.map((x) => x.percentage)),
          mcqAvgPct: mean(list.filter((x) => x.category === 'MCQ').map((x) => x.percentage)),
          codingAvgPct: mean(list.filter((x) => x.category === 'Coding').map((x) => x.percentage)),
          projectAvgPct: mean(list.filter((x) => x.category === 'Project').map((x) => x.percentage)),
          passRatePct: list.length
            ? round1((list.filter((x) => x.passed).length / list.length) * 100)
            : 0,
        };
      });

    // Assessment-wise results
    const assessmentMap = new Map<string, StudentReportRecord[]>();
    records.forEach((r) => {
      const list = assessmentMap.get(r.assessmentId) ?? [];
      list.push(r);
      assessmentMap.set(r.assessmentId, list);
    });

    const assessmentResults: AssessmentAggregateRow[] = Array.from(assessmentMap.entries())
      .map(([assessmentId, list]) => {
        const sample = list[0];
        const pcts = list.map((x) => x.percentage);
        return {
          id: assessmentId,
          title: sample.assessmentTitle,
          courseCode: sample.courseCode,
          subject: sample.subject,
          category: sample.category,
          date: sample.date,
          submissions: list.length,
          averagePct: mean(pcts),
          highestPct: pcts.length ? round1(Math.max(...pcts)) : 0,
          lowestPct: pcts.length ? round1(Math.min(...pcts)) : 0,
          passRatePct: list.length
            ? round1((list.filter((x) => x.passed).length / list.length) * 100)
            : 0,
          maxScore: sample.maxScore,
        };
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Student-wise results
    const studentMap = new Map<string, StudentReportRecord[]>();
    records.forEach((r) => {
      const list = studentMap.get(r.studentId) ?? [];
      list.push(r);
      studentMap.set(r.studentId, list);
    });

    const studentResults: StudentAggregateRow[] = Array.from(studentMap.entries())
      .map(([studentId, list]) => {
        const sample = list[0];
        const pcts = list.map((x) => x.percentage);
        const avg = mean(pcts);

        const sMcq = list.filter((x) => x.category === 'MCQ');
        const sCode = list.filter((x) => x.category === 'Coding');
        const sProj = list.filter((x) => x.category === 'Project');

        const sMcqCorrect = sMcq.reduce((s, r) => s + (r.mcqCorrect ?? 0), 0);
        const sMcqTotal = sMcq.reduce((s, r) => s + (r.mcqTotal ?? 0), 0);
        const sCodePassed = sCode.reduce((s, r) => s + (r.codingPassedCases ?? 0), 0);
        const sCodeTotal = sCode.reduce((s, r) => s + (r.codingTotalCases ?? 0), 0);

        const passedCount = list.filter((x) => x.passed).length;
        const failedCount = list.length - passedCount;

        const standing: StudentAggregateRow['standing'] =
          avg >= TOP_PERFORMER_THRESHOLD
            ? 'Honors'
            : avg < NEEDS_IMPROVEMENT_THRESHOLD
              ? 'Needs Improvement'
              : 'Proficient';

        return {
          id: studentId,
          studentCode: sample.studentCode,
          studentName: sample.studentName,
          email: sample.email,
          department: sample.department,
          batch: sample.batch,
          year: sample.year,
          section: sample.section,
          testsAttended: list.length,
          averagePct: avg,
          highestPct: pcts.length ? round1(Math.max(...pcts)) : 0,
          mcqAvgPct: sMcq.length ? mean(sMcq.map((x) => x.percentage)) : null,
          mcqAccuracyPct: sMcqTotal > 0 ? round1((sMcqCorrect / sMcqTotal) * 100) : null,
          codingAvgPct: sCode.length ? mean(sCode.map((x) => x.percentage)) : null,
          codingSuccessRatePct: sCodeTotal > 0 ? round1((sCodePassed / sCodeTotal) * 100) : null,
          projectAvgPct: sProj.length ? mean(sProj.map((x) => x.percentage)) : null,
          passRatePct: list.length ? round1((passedCount / list.length) * 100) : 0,
          passedCount,
          failedCount,
          standing,
        };
      })
      .sort((a, b) => b.averagePct - a.averagePct);

    const topPerformers = studentResults
      .filter((s) => s.averagePct >= TOP_PERFORMER_THRESHOLD)
      .slice(0, 6);

    const needsImprovement = [...studentResults]
      .filter((s) => s.averagePct < NEEDS_IMPROVEMENT_THRESHOLD)
      .sort((a, b) => a.averagePct - b.averagePct);

    return {
      totalRecords: records.length,
      uniqueStudents: studentResults.length,
      overallAveragePct,
      passPercentage,
      mcqAveragePct,
      mcqAccuracyPct,
      codingAveragePct,
      codingSuccessRatePct,
      projectAveragePct,
      atRiskCount: needsImprovement.length,
      topPerformerCount: topPerformers.length,
      classTrend,
      categoryBreakdown,
      batchComparison,
      assessmentResults,
      studentResults,
      topPerformers,
      needsImprovement,
    };
  },

  /**
   * Strictly scoped to a single signed-in student.
   * Never includes or leaks records belonging to any other student.
   */
  getStudentPersonalReport(
    studentId: string,
    filters: Pick<ReportFilterState, 'dateRange' | 'assessmentId' | 'search'>
  ): StudentPersonalReport {
    const profile = MOCK_STUDENTS.find((s) => s.id === studentId);
    const query = filters.search.trim().toLowerCase();

    // Enforce strict tenant isolation to the requested studentId first
    const ownedRecords = MOCK_REPORT_RECORDS.filter((r) => r.studentId === studentId);

    const records = ownedRecords
      .filter((row) => {
        if (!withinDateRange(row.date, filters.dateRange)) return false;
        if (filters.assessmentId !== 'ALL' && row.assessmentId !== filters.assessmentId) return false;
        if (query) {
          const hit =
            row.assessmentTitle.toLowerCase().includes(query) ||
            row.courseCode.toLowerCase().includes(query) ||
            row.subject.toLowerCase().includes(query) ||
            row.category.toLowerCase().includes(query);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    const pcts = records.map((r) => r.percentage);
    const mcqRecords = records.filter((r) => r.category === 'MCQ');
    const codingRecords = records.filter((r) => r.category === 'Coding');
    const projectRecords = records.filter((r) => r.category === 'Project');

    const mcqCorrectTotal = mcqRecords.reduce((s, r) => s + (r.mcqCorrect ?? 0), 0);
    const mcqQuestionsTotal = mcqRecords.reduce((s, r) => s + (r.mcqTotal ?? 0), 0);
    const codingPassedTotal = codingRecords.reduce((s, r) => s + (r.codingPassedCases ?? 0), 0);
    const codingCasesTotal = codingRecords.reduce((s, r) => s + (r.codingTotalCases ?? 0), 0);

    const progressOverTime: ProgressPoint[] = [...records]
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map((r) => ({
        date: r.date,
        label: monthLabel(r.date),
        scorePct: r.percentage,
        assessmentTitle: r.assessmentTitle,
        category: r.category,
        targetPct: 75,
      }));

    // Subject-wise strengths and weaknesses computed strictly from this student's records
    const bySubject = new Map<string, StudentReportRecord[]>();
    records.forEach((r) => {
      const list = bySubject.get(r.subject) ?? [];
      list.push(r);
      bySubject.set(r.subject, list);
    });

    const subjectInsights: SubjectInsightRow[] = Array.from(bySubject.entries())
      .map(([subject, list]) => {
        const avg = mean(list.map((x) => x.percentage));
        const sMcq = list.filter((x) => x.category === 'MCQ');
        const sCode = list.filter((x) => x.category === 'Coding');
        const sProj = list.filter((x) => x.category === 'Project');
        const status: SubjectInsightRow['status'] =
          avg >= 85 ? 'Strength' : avg >= 75 ? 'On Track' : 'Needs Focus';
        return {
          subject,
          courseCode: list[0].courseCode,
          averagePct: avg,
          assessmentsCount: list.length,
          mcqAvgPct: sMcq.length ? mean(sMcq.map((x) => x.percentage)) : null,
          codingAvgPct: sCode.length ? mean(sCode.map((x) => x.percentage)) : null,
          projectAvgPct: sProj.length ? mean(sProj.map((x) => x.percentage)) : null,
          status,
        };
      })
      .sort((a, b) => b.averagePct - a.averagePct);

    const categorySummary: StudentPersonalReport['categorySummary'] = (
      ['MCQ', 'Coding', 'Project'] as ReportCategory[]
    ).map((category) => {
      const list = records.filter((r) => r.category === category);
      return {
        category,
        averagePct: mean(list.map((r) => r.percentage)),
        count: list.length,
      };
    });

    return {
      studentId,
      studentName: profile?.name ?? records[0]?.studentName ?? 'Student',
      studentCode: profile?.studentId ?? records[0]?.studentCode ?? studentId,
      batch: profile?.batch ?? records[0]?.batch ?? '—',
      department: profile?.department ?? records[0]?.department ?? '—',
      totalTestsAttended: records.length,
      averageMarksPct: mean(pcts),
      highestMarksPct: pcts.length ? round1(Math.max(...pcts)) : 0,
      mcqAccuracyPct: mcqQuestionsTotal > 0 ? round1((mcqCorrectTotal / mcqQuestionsTotal) * 100) : 0,
      mcqCorrectTotal,
      mcqQuestionsTotal,
      codingSuccessRatePct:
        codingCasesTotal > 0 ? round1((codingPassedTotal / codingCasesTotal) * 100) : 0,
      codingPassedTotal,
      codingCasesTotal,
      projectAveragePct: mean(projectRecords.map((r) => r.percentage)),
      projectCount: projectRecords.length,
      passedCount: records.filter((r) => r.passed).length,
      progressOverTime,
      subjectInsights,
      categorySummary,
      records,
    };
  },

  getStudentAvailableAssessments(studentId: string) {
    const ids = new Set(
      MOCK_REPORT_RECORDS.filter((r) => r.studentId === studentId).map((r) => r.assessmentId)
    );
    return REPORT_ASSESSMENT_CATALOG.filter((a) => ids.has(a.id));
  },
};
