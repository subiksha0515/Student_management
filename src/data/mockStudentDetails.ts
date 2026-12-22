import { SubmissionStatus, type User } from '@/src/types';

export interface StudentAssessmentRecord {
  id: string;
  title: string;
  courseCode: string;
  type: 'MCQ' | 'Coding' | 'Exam' | 'Lab' | 'Assignment';
  date: string;
  score: number | null;
  maxScore: number;
  status: SubmissionStatus;
}

export interface StudentCodingMetric {
  topic: string;
  score: number;
  solved: number;
  total: number;
}

export interface StudentCodingChallenge {
  id: string;
  title: string;
  language: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  testsPassed: string;
  score: number;
  submittedAt: string;
}

export interface StudentProjectSubmission {
  id: string;
  projectTitle: string;
  courseCode: string;
  teamName: string;
  milestone: string;
  submittedAt: string;
  score: number | null;
  maxScore: number;
  status: SubmissionStatus;
  reviewerNote: string;
}

export interface StudentDetailedProfile {
  averageScore: number;
  completedAssessments: number;
  totalAssessments: number;
  codingAccuracy: number;
  problemsSolved: number;
  totalProblems: number;
  primaryLanguage: string;
  assessmentHistory: StudentAssessmentRecord[];
  codingByTopic: StudentCodingMetric[];
  recentCodingChallenges: StudentCodingChallenge[];
  projectSubmissions: StudentProjectSubmission[];
}

function hashSeed(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) % 1000;
  }
  return h;
}

export function buildStudentDetailedProfile(student: User): StudentDetailedProfile {
  const seed = hashSeed(student.id);
  const gpaFactor = student.gpa ? (student.gpa / 4) * 100 : 80;
  const baseAvg = Math.min(97, Math.max(64, Math.round(gpaFactor * 0.94 + (seed % 9))));

  const scoreFor = (offset: number, max = 100) => {
    const pct = Math.min(100, Math.max(54, baseAvg + offset));
    return Math.round((pct / 100) * max);
  };

  const assessmentHistory: StudentAssessmentRecord[] = [
    {
      id: `${student.id}-a1`,
      title: 'Dynamic Programming & Graph Optimization Midterm',
      courseCode: 'CS-301',
      type: 'Exam',
      date: 'Dec 18, 2026',
      score: scoreFor(2, 100),
      maxScore: 100,
      status: SubmissionStatus.GRADED,
    },
    {
      id: `${student.id}-a2`,
      title: 'Probability Distributions Timed Quiz',
      courseCode: 'STAT-210',
      type: 'MCQ',
      date: 'Dec 14, 2026',
      score: scoreFor(-3, 50),
      maxScore: 50,
      status: SubmissionStatus.GRADED,
    },
    {
      id: `${student.id}-a3`,
      title: 'Shortest Path & Trie Implementation',
      courseCode: 'CS-301',
      type: 'Coding',
      date: 'Dec 09, 2026',
      score: scoreFor(4, 100),
      maxScore: 100,
      status: SubmissionStatus.GRADED,
    },
    {
      id: `${student.id}-a4`,
      title: 'Distributed Consensus Lab Report',
      courseCode: 'CS-340',
      type: 'Lab',
      date: 'Dec 04, 2026',
      score: scoreFor(-1, 100),
      maxScore: 100,
      status: SubmissionStatus.GRADED,
    },
    {
      id: `${student.id}-a5`,
      title: 'Bayesian Hypothesis Testing Problem Set',
      courseCode: 'STAT-210',
      type: 'Assignment',
      date: 'Dec 21, 2026',
      score: null,
      maxScore: 50,
      status: SubmissionStatus.PENDING,
    },
    {
      id: `${student.id}-a6`,
      title: 'SQL Query Optimization Practice Test',
      courseCode: 'CS-340',
      type: 'MCQ',
      date: 'Nov 25, 2026',
      score: scoreFor(1, 40),
      maxScore: 40,
      status: SubmissionStatus.GRADED,
    },
  ];

  const codingByTopic: StudentCodingMetric[] = [
    { topic: 'Arrays', score: Math.min(100, baseAvg + 5), solved: 12, total: 12 },
    { topic: 'Trees', score: Math.min(98, baseAvg + 1), solved: 9, total: 10 },
    { topic: 'Graphs', score: Math.min(95, Math.max(55, baseAvg - 4)), solved: 7, total: 10 },
    { topic: 'DP', score: Math.min(94, Math.max(52, baseAvg - 6)), solved: 6, total: 9 },
    { topic: 'SQL', score: Math.min(100, baseAvg + 3), solved: 8, total: 9 },
  ];

  const languages = ['Python', 'TypeScript', 'Java', 'C++'];
  const primaryLanguage = languages[seed % languages.length];

  const recentCodingChallenges: StudentCodingChallenge[] = [
    {
      id: `${student.id}-c1`,
      title: 'Weighted Graph Dijkstra Router',
      language: primaryLanguage,
      difficulty: 'Hard',
      testsPassed: baseAvg >= 85 ? '18/18' : '15/18',
      score: scoreFor(1, 100),
      submittedAt: 'Dec 17, 2026',
    },
    {
      id: `${student.id}-c2`,
      title: 'LRU Cache Eviction Engine',
      language: primaryLanguage,
      difficulty: 'Medium',
      testsPassed: '14/14',
      score: scoreFor(4, 100),
      submittedAt: 'Dec 11, 2026',
    },
    {
      id: `${student.id}-c3`,
      title: 'Balanced Binary Tree Validator',
      language: 'Python',
      difficulty: 'Easy',
      testsPassed: '10/10',
      score: Math.min(100, baseAvg + 6),
      submittedAt: 'Dec 03, 2026',
    },
  ];

  const projectSubmissions: StudentProjectSubmission[] = [
    {
      id: `${student.id}-p1`,
      projectTitle: 'Accessible Component Library Audit',
      courseCode: 'DES-204',
      teamName: `Team ${student.section ?? 'A'}-${(seed % 6) + 1}`,
      milestone: 'Final Deliverable',
      submittedAt: 'Dec 14, 2026',
      score: scoreFor(3, 120),
      maxScore: 120,
      status: SubmissionStatus.GRADED,
      reviewerNote: 'Well-structured remediation matrix and thorough keyboard accessibility testing.',
    },
    {
      id: `${student.id}-p2`,
      projectTitle: 'Fault-Tolerant Key-Value Store',
      courseCode: 'CS-340',
      teamName: `Systems Pod ${(seed % 5) + 1}`,
      milestone: 'Milestone 2 · Replication',
      submittedAt: 'Dec 19, 2026',
      score: null,
      maxScore: 100,
      status: SubmissionStatus.PENDING,
      reviewerNote: 'Awaiting automated cluster partition benchmark review.',
    },
    {
      id: `${student.id}-p3`,
      projectTitle: 'Time-Series Demand Forecasting Proposal',
      courseCode: 'STAT-210',
      teamName: 'Solo Research Track',
      milestone: 'Milestone 1 · Proposal',
      submittedAt: 'Nov 28, 2026',
      score: scoreFor(2, 80),
      maxScore: 80,
      status: SubmissionStatus.GRADED,
      reviewerNote: 'Sound cross-validation window choice and clearly articulated baseline metrics.',
    },
  ];

  return {
    averageScore: baseAvg,
    completedAssessments: 5,
    totalAssessments: 6,
    codingAccuracy: Math.min(98, Math.max(62, baseAvg + 2)),
    problemsSolved: codingByTopic.reduce((acc, t) => acc + t.solved, 0),
    totalProblems: codingByTopic.reduce((acc, t) => acc + t.total, 0),
    primaryLanguage,
    assessmentHistory,
    codingByTopic,
    recentCodingChallenges,
    projectSubmissions,
  };
}
