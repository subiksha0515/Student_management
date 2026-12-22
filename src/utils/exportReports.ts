import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { AdminReportSummary, ReportFilterState, StudentPersonalReport } from '@/src/types';
import { formatDate, letterGrade } from '@/src/utils/format';

function dateRangeLabel(range: ReportFilterState['dateRange']): string {
  if (range === '30d') return 'Last 30 Days';
  if (range === '90d') return 'Last 90 Days';
  if (range === 'fall2026') return 'Fall 2026 Term';
  return 'All Recorded Dates';
}

export function exportAdminReportExcel(summary: AdminReportSummary, filters: ReportFilterState) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary KPIs
  const overviewRows = [
    ['Meridian Academic Portal — Admin Results & Analytics Report'],
    ['Generated On', formatDate(new Date().toISOString())],
    ['Date Range', dateRangeLabel(filters.dateRange)],
    ['Batch Filter', filters.batch === 'ALL' ? 'All Batches' : filters.batch],
    ['Assessment Filter', filters.assessmentId === 'ALL' ? 'All Assessments' : filters.assessmentId],
    [],
    ['Metric', 'Value'],
    ['Total Evaluated Records', summary.totalRecords],
    ['Students Included', summary.uniqueStudents],
    ['Overall Class Average (%)', summary.overallAveragePct],
    ['Pass Percentage (%)', summary.passPercentage],
    ['MCQ Average Score (%)', summary.mcqAveragePct],
    ['MCQ Question Accuracy (%)', summary.mcqAccuracyPct],
    ['Coding Average Score (%)', summary.codingAveragePct],
    ['Coding Test Case Success Rate (%)', summary.codingSuccessRatePct],
    ['Project Evaluation Average (%)', summary.projectAveragePct],
    ['Top Performers (≥ 85%)', summary.topPerformerCount],
    ['Students Requiring Improvement (< 65%)', summary.atRiskCount],
  ];
  const overviewWs = XLSX.utils.aoa_to_sheet(overviewRows);
  overviewWs['!cols'] = [{ wch: 36 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, overviewWs, 'Executive Summary');

  // Sheet 2: Student-wise Results
  const studentHeaders = [
    'Student ID',
    'Student Name',
    'Department',
    'Batch',
    'Year',
    'Section',
    'Tests Attended',
    'Average (%)',
    'Highest (%)',
    'MCQ Avg (%)',
    'Coding Avg (%)',
    'Project Avg (%)',
    'Pass Rate (%)',
    'Standing',
  ];
  const studentRows = summary.studentResults.map((s) => [
    s.studentCode,
    s.studentName,
    s.department,
    s.batch,
    s.year,
    s.section,
    s.testsAttended,
    s.averagePct,
    s.highestPct,
    s.mcqAvgPct ?? 'N/A',
    s.codingAvgPct ?? 'N/A',
    s.projectAvgPct ?? 'N/A',
    s.passRatePct,
    s.standing,
  ]);
  const studentWs = XLSX.utils.aoa_to_sheet([studentHeaders, ...studentRows]);
  studentWs['!cols'] = studentHeaders.map((h) => ({ wch: Math.max(14, h.length + 2) }));
  XLSX.utils.book_append_sheet(wb, studentWs, 'Student Results');

  // Sheet 3: Assessment-wise Results
  const assessmentHeaders = [
    'Course Code',
    'Assessment Title',
    'Subject',
    'Category',
    'Date',
    'Submissions',
    'Average (%)',
    'Highest (%)',
    'Lowest (%)',
    'Pass Rate (%)',
  ];
  const assessmentRows = summary.assessmentResults.map((a) => [
    a.courseCode,
    a.title,
    a.subject,
    a.category,
    formatDate(a.date),
    a.submissions,
    a.averagePct,
    a.highestPct,
    a.lowestPct,
    a.passRatePct,
  ]);
  const assessmentWs = XLSX.utils.aoa_to_sheet([assessmentHeaders, ...assessmentRows]);
  assessmentWs['!cols'] = [
    { wch: 12 },
    { wch: 36 },
    { wch: 26 },
    { wch: 12 },
    { wch: 14 },
    { wch: 12 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
    { wch: 13 },
  ];
  XLSX.utils.book_append_sheet(wb, assessmentWs, 'Assessment Results');

  // Sheet 4: Batch Comparison
  const batchHeaders = [
    'Batch',
    'Students',
    'Overall Avg (%)',
    'MCQ Avg (%)',
    'Coding Avg (%)',
    'Project Avg (%)',
    'Pass Rate (%)',
  ];
  const batchRows = summary.batchComparison.map((b) => [
    b.batch,
    b.studentsCount,
    b.averagePct,
    b.mcqAvgPct,
    b.codingAvgPct,
    b.projectAvgPct,
    b.passRatePct,
  ]);
  const batchWs = XLSX.utils.aoa_to_sheet([batchHeaders, ...batchRows]);
  batchWs['!cols'] = batchHeaders.map(() => ({ wch: 16 }));
  XLSX.utils.book_append_sheet(wb, batchWs, 'Batch Comparison');

  XLSX.writeFile(wb, 'meridian-admin-results-report.xlsx');
}

export function exportAdminReportPdf(summary: AdminReportSummary, filters: ReportFilterState) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const navy: [number, number, number] = [15, 37, 68];

  doc.setFillColor(...navy);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('Meridian — Admin Results & Analytics Report', 36, 30);
  doc.setFontSize(9.5);
  doc.text(
    `Range: ${dateRangeLabel(filters.dateRange)}   |   Batch: ${filters.batch === 'ALL' ? 'All Batches' : filters.batch}   |   Records: ${summary.totalRecords}`,
    36,
    48
  );

  doc.setTextColor(20, 25, 35);
  doc.setFontSize(11);
  doc.text('Key Performance Summary', 36, 90);

  autoTable(doc, {
    startY: 98,
    head: [['Overall Avg', 'Pass Rate', 'MCQ Avg', 'Coding Avg', 'Project Avg', 'Top Performers', 'Needs Improvement']],
    body: [
      [
        `${summary.overallAveragePct}%`,
        `${summary.passPercentage}%`,
        `${summary.mcqAveragePct}%`,
        `${summary.codingAveragePct}%`,
        `${summary.projectAveragePct}%`,
        `${summary.topPerformerCount}`,
        `${summary.atRiskCount}`,
      ],
    ],
    headStyles: { fillColor: navy, fontSize: 8.5 },
    bodyStyles: { fontSize: 9.5, halign: 'center' },
    margin: { left: 36, right: 36 },
  });

  const afterKpiY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 150;

  doc.setFontSize(11);
  doc.text('Student-Wise Results', 36, afterKpiY + 24);
  autoTable(doc, {
    startY: afterKpiY + 32,
    head: [['ID', 'Student', 'Department', 'Batch', 'Tests', 'Average', 'MCQ', 'Coding', 'Project', 'Pass %', 'Standing']],
    body: summary.studentResults.map((s) => [
      s.studentCode,
      s.studentName,
      s.department,
      s.batch,
      String(s.testsAttended),
      `${s.averagePct}%`,
      s.mcqAvgPct !== null ? `${s.mcqAvgPct}%` : '—',
      s.codingAvgPct !== null ? `${s.codingAvgPct}%` : '—',
      s.projectAvgPct !== null ? `${s.projectAvgPct}%` : '—',
      `${s.passRatePct}%`,
      s.standing,
    ]),
    headStyles: { fillColor: navy, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 36, right: 36 },
  });

  const afterStudentsY =
    (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 360;

  if (afterStudentsY > doc.internal.pageSize.getHeight() - 160) {
    doc.addPage();
    doc.setFontSize(11);
    doc.text('Assessment-Wise Breakdown', 36, 42);
    autoTable(doc, {
      startY: 50,
      head: [['Code', 'Assessment', 'Category', 'Date', 'Submissions', 'Average', 'Highest', 'Lowest', 'Pass Rate']],
      body: summary.assessmentResults.map((a) => [
        a.courseCode,
        a.title,
        a.category,
        formatDate(a.date),
        String(a.submissions),
        `${a.averagePct}%`,
        `${a.highestPct}%`,
        `${a.lowestPct}%`,
        `${a.passRatePct}%`,
      ]),
      headStyles: { fillColor: navy, fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 36, right: 36 },
    });
  } else {
    doc.setFontSize(11);
    doc.text('Assessment-Wise Breakdown', 36, afterStudentsY + 24);
    autoTable(doc, {
      startY: afterStudentsY + 32,
      head: [['Code', 'Assessment', 'Category', 'Date', 'Submissions', 'Average', 'Highest', 'Lowest', 'Pass Rate']],
      body: summary.assessmentResults.map((a) => [
        a.courseCode,
        a.title,
        a.category,
        formatDate(a.date),
        String(a.submissions),
        `${a.averagePct}%`,
        `${a.highestPct}%`,
        `${a.lowestPct}%`,
        `${a.passRatePct}%`,
      ]),
      headStyles: { fillColor: navy, fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      margin: { left: 36, right: 36 },
    });
  }

  doc.save('meridian-admin-results-report.pdf');
}

export function exportStudentReportExcel(report: StudentPersonalReport) {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    ['Meridian Academic Portal — Personal Progress Report'],
    ['Student Name', report.studentName],
    ['Student ID', report.studentCode],
    ['Department', report.department],
    ['Batch', report.batch],
    ['Generated On', formatDate(new Date().toISOString())],
    [],
    ['Metric', 'Value'],
    ['Total Tests Attended', report.totalTestsAttended],
    ['Average Marks (%)', report.averageMarksPct],
    ['Highest Marks (%)', report.highestMarksPct],
    ['MCQ Accuracy (%)', report.mcqAccuracyPct],
    ['Coding Success Rate (%)', report.codingSuccessRatePct],
    ['Project Average Score (%)', report.projectAveragePct],
  ];
  const summaryWs = XLSX.utils.aoa_to_sheet(summaryRows);
  summaryWs['!cols'] = [{ wch: 30 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, summaryWs, 'My Summary');

  const recordHeaders = [
    'Date',
    'Course Code',
    'Assessment Title',
    'Subject',
    'Category',
    'Score',
    'Max Score',
    'Percentage (%)',
    'Grade',
    'Status',
    'Reviewer',
  ];
  const recordRows = report.records.map((r) => [
    formatDate(r.date),
    r.courseCode,
    r.assessmentTitle,
    r.subject,
    r.category,
    r.score,
    r.maxScore,
    r.percentage,
    letterGrade(r.score, r.maxScore),
    r.passed ? 'Passed' : 'Needs Review',
    r.reviewer ?? 'Course Faculty',
  ]);
  const recordsWs = XLSX.utils.aoa_to_sheet([recordHeaders, ...recordRows]);
  recordsWs['!cols'] = [
    { wch: 14 },
    { wch: 12 },
    { wch: 34 },
    { wch: 26 },
    { wch: 12 },
    { wch: 9 },
    { wch: 10 },
    { wch: 15 },
    { wch: 8 },
    { wch: 14 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, recordsWs, 'Assessment Results');

  const subjectHeaders = ['Course Code', 'Subject', 'Assessments', 'Average (%)', 'Standing'];
  const subjectRows = report.subjectInsights.map((s) => [
    s.courseCode,
    s.subject,
    s.assessmentsCount,
    s.averagePct,
    s.status,
  ]);
  const subjectWs = XLSX.utils.aoa_to_sheet([subjectHeaders, ...subjectRows]);
  subjectWs['!cols'] = [{ wch: 12 }, { wch: 28 }, { wch: 13 }, { wch: 14 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, subjectWs, 'Subject Insights');

  XLSX.writeFile(wb, `meridian-student-report-${report.studentCode.toLowerCase()}.xlsx`);
}

export function exportStudentReportPdf(report: StudentPersonalReport) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const navy: [number, number, number] = [15, 37, 68];

  doc.setFillColor(...navy);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 68, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text('Meridian — Personal Academic Report', 36, 30);
  doc.setFontSize(9.5);
  doc.text(`${report.studentName} (${report.studentCode})  |  ${report.department}  |  Batch ${report.batch}`, 36, 48);

  doc.setTextColor(20, 25, 35);
  doc.setFontSize(11);
  doc.text('Performance Snapshot', 36, 94);

  autoTable(doc, {
    startY: 102,
    head: [['Tests', 'Average', 'Highest', 'MCQ Accuracy', 'Coding Rate', 'Project Avg']],
    body: [
      [
        String(report.totalTestsAttended),
        `${report.averageMarksPct}%`,
        `${report.highestMarksPct}%`,
        `${report.mcqAccuracyPct}%`,
        `${report.codingSuccessRatePct}%`,
        `${report.projectAveragePct}%`,
      ],
    ],
    headStyles: { fillColor: navy, fontSize: 8.5 },
    bodyStyles: { fontSize: 9.5, halign: 'center' },
    margin: { left: 36, right: 36 },
  });

  const y1 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 150;
  doc.setFontSize(11);
  doc.text('Subject-Wise Strengths & Focus Areas', 36, y1 + 24);
  autoTable(doc, {
    startY: y1 + 32,
    head: [['Code', 'Subject', 'Assessments', 'Average', 'Status']],
    body: report.subjectInsights.map((s) => [
      s.courseCode,
      s.subject,
      String(s.assessmentsCount),
      `${s.averagePct}%`,
      s.status,
    ]),
    headStyles: { fillColor: navy, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    margin: { left: 36, right: 36 },
  });

  const y2 = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 280;
  doc.setFontSize(11);
  doc.text('Assessment History', 36, y2 + 24);
  autoTable(doc, {
    startY: y2 + 32,
    head: [['Date', 'Assessment', 'Type', 'Score', 'Pct', 'Grade', 'Result']],
    body: report.records.map((r) => [
      formatDate(r.date),
      r.assessmentTitle,
      r.category,
      `${r.score}/${r.maxScore}`,
      `${r.percentage}%`,
      letterGrade(r.score, r.maxScore),
      r.passed ? 'Passed' : 'Needs Review',
    ]),
    headStyles: { fillColor: navy, fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    margin: { left: 36, right: 36 },
  });

  doc.save(`meridian-student-report-${report.studentCode.toLowerCase()}.pdf`);
}
