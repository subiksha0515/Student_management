import type { DistributionBucket, SubjectMetric, TrendPoint } from '@/src/types';

export const PERFORMANCE_TREND_DATA: TrendPoint[] = [
  { month: 'Jul', cohortAvg: 77.2, passRate: 88, submissions: 184 },
  { month: 'Aug', cohortAvg: 79.5, passRate: 90, submissions: 226 },
  { month: 'Sep', cohortAvg: 81.1, passRate: 91, submissions: 312 },
  { month: 'Oct', cohortAvg: 80.4, passRate: 89, submissions: 348 },
  { month: 'Nov', cohortAvg: 83.6, passRate: 93, submissions: 394 },
  { month: 'Dec', cohortAvg: 84.8, passRate: 94, submissions: 421 },
];

export const SCORE_DISTRIBUTION_DATA: DistributionBucket[] = [
  { range: '0–59', count: 14 },
  { range: '60–69', count: 29 },
  { range: '70–79', count: 64 },
  { range: '80–89', count: 118 },
  { range: '90–100', count: 87 },
];

export const SUBJECT_PERFORMANCE_DATA: SubjectMetric[] = [
  { courseCode: 'CS-301', courseName: 'Algorithms', average: 84.6, target: 80, completionRate: 91 },
  { courseCode: 'CS-340', courseName: 'Distributed Sys.', average: 81.2, target: 78, completionRate: 76 },
  { courseCode: 'STAT-210', courseName: 'Probability', average: 79.4, target: 78, completionRate: 96 },
  { courseCode: 'DES-204', courseName: 'Design Systems', average: 88.9, target: 82, completionRate: 100 },
  { courseCode: 'ECON-115', courseName: 'Macroeconomics', average: 76.8, target: 75, completionRate: 82 },
  { courseCode: 'BIO-220', courseName: 'Genetics Lab', average: 86.1, target: 80, completionRate: 100 },
];

export const STUDENT_TERM_PROGRESS = [
  { term: 'Week 2', studentScore: 86, cohortAvg: 79 },
  { term: 'Week 4', studentScore: 89, cohortAvg: 80 },
  { term: 'Week 6', studentScore: 91, cohortAvg: 81 },
  { term: 'Week 8', studentScore: 88, cohortAvg: 80 },
  { term: 'Week 10', studentScore: 93, cohortAvg: 83 },
  { term: 'Week 12', studentScore: 94, cohortAvg: 84 },
];
