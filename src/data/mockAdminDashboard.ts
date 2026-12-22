import { AssessmentStatus, AssessmentType } from '@/src/types';

export interface AdminDashboardMetric {
  id: string;
  label: string;
  value: string;
  helper: string;
  trendLabel?: string;
  trendTone?: 'positive' | 'negative' | 'neutral';
}

export interface StudentPerformancePoint {
  period: string;
  averageScore: number;
  passRate: number;
}

export interface AssessmentCompletionPoint {
  category: string;
  completed: number;
  inProgress: number;
  pending: number;
}

export interface StudentActivityItem {
  id: string;
  studentName: string;
  action: string;
  target: string;
  courseCode: string;
  timestamp: string;
  kind: 'submission' | 'started' | 'completed' | 'project';
}

export interface UpcomingAssessmentItem {
  id: string;
  title: string;
  courseCode: string;
  type: AssessmentType | 'MCQ' | 'Coding';
  scheduledDate: string;
  timeWindow: string;
  assignedCount: number;
  status: AssessmentStatus;
}

export interface TopStudentItem {
  id: string;
  rank: number;
  name: string;
  studentId: string;
  department: string;
  avatarUrl?: string;
  averageScore: number;
  gpa: number;
  completedTests: number;
}

export interface AdminNotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  href: string;
}

export const ADMIN_DASHBOARD_METRICS: AdminDashboardMetric[] = [
  {
    id: 'total-students',
    label: 'Total Students',
    value: '1,284',
    helper: 'Fall 2026 enrolled roster',
    trendLabel: '+64 vs last term',
    trendTone: 'positive',
  },
  {
    id: 'active-students',
    label: 'Active Students',
    value: '1,142',
    helper: '88.9% active this week',
    trendLabel: '+3.2% WoW',
    trendTone: 'positive',
  },
  {
    id: 'total-assessments',
    label: 'Total Assessments',
    value: '86',
    helper: 'MCQ, coding, exams & labs',
    trendLabel: '14 active',
    trendTone: 'neutral',
  },
  {
    id: 'todays-tests',
    label: "Today's Tests",
    value: '6',
    helper: '3 MCQ · 2 Coding · 1 Lab',
    trendLabel: '2 in progress',
    trendTone: 'neutral',
  },
  {
    id: 'completed-tests',
    label: 'Completed Tests',
    value: '54',
    helper: 'Closed and graded this term',
    trendLabel: '+8 this week',
    trendTone: 'positive',
  },
  {
    id: 'pending-submissions',
    label: 'Pending Submissions',
    value: '39',
    helper: 'Awaiting grading or review',
    trendLabel: '11 overdue',
    trendTone: 'negative',
  },
  {
    id: 'average-score',
    label: 'Average Score',
    value: '82.4%',
    helper: 'Across all graded tests',
    trendLabel: '+2.6 pts MoM',
    trendTone: 'positive',
  },
  {
    id: 'pass-percentage',
    label: 'Pass Percentage',
    value: '91.8%',
    helper: 'Minimum threshold 60%',
    trendLabel: '+1.4% MoM',
    trendTone: 'positive',
  },
];

export const STUDENT_PERFORMANCE_LINE_DATA: StudentPerformancePoint[] = [
  { period: 'Jul', averageScore: 76.4, passRate: 86.2 },
  { period: 'Aug', averageScore: 78.1, passRate: 87.9 },
  { period: 'Sep', averageScore: 79.8, passRate: 89.4 },
  { period: 'Oct', averageScore: 79.1, passRate: 88.6 },
  { period: 'Nov', averageScore: 81.2, passRate: 90.7 },
  { period: 'Dec', averageScore: 82.4, passRate: 91.8 },
];

export const ASSESSMENT_COMPLETION_DATA: AssessmentCompletionPoint[] = [
  { category: 'MCQ Tests', completed: 24, inProgress: 5, pending: 3 },
  { category: 'Coding', completed: 16, inProgress: 4, pending: 4 },
  { category: 'Labs', completed: 8, inProgress: 2, pending: 2 },
  { category: 'Projects', completed: 6, inProgress: 3, pending: 3 },
];

export const RECENT_STUDENT_ACTIVITIES: StudentActivityItem[] = [
  {
    id: 'act-1',
    studentName: 'Maya Patel',
    action: 'submitted solution for',
    target: 'Raft Consensus Protocol Lab Report',
    courseCode: 'CS-340',
    timestamp: '12 min ago',
    kind: 'submission',
  },
  {
    id: 'act-2',
    studentName: 'Marcus Chen',
    action: 'completed',
    target: 'Graph Traversal Coding Challenge #5',
    courseCode: 'CS-301',
    timestamp: '28 min ago',
    kind: 'completed',
  },
  {
    id: 'act-3',
    studentName: 'Hannah Lindholm',
    action: 'started',
    target: 'Bayesian Inference Timed MCQ',
    courseCode: 'STAT-210',
    timestamp: '44 min ago',
    kind: 'started',
  },
  {
    id: 'act-4',
    studentName: 'Sofia Morales',
    action: 'uploaded milestone draft for',
    target: 'Accessible Design System Audit',
    courseCode: 'DES-204',
    timestamp: '1 hr ago',
    kind: 'project',
  },
  {
    id: 'act-5',
    studentName: 'Aisha Rahman',
    action: 'submitted solution for',
    target: 'CRISPR Primer Design Evaluation',
    courseCode: 'BIO-220',
    timestamp: '2 hrs ago',
    kind: 'submission',
  },
  {
    id: 'act-6',
    studentName: 'David Okafor',
    action: 'completed',
    target: 'SQL Query Optimization Practice Quiz',
    courseCode: 'CS-340',
    timestamp: '3 hrs ago',
    kind: 'completed',
  },
];

export const UPCOMING_ASSESSMENTS_LIST: UpcomingAssessmentItem[] = [
  {
    id: 'up-1',
    title: 'Trees & Shortest Paths Coding Exam',
    courseCode: 'CS-301',
    type: 'Coding',
    scheduledDate: 'Dec 21, 2026',
    timeWindow: '2:00 PM – 4:00 PM',
    assignedCount: 164,
    status: AssessmentStatus.PUBLISHED,
  },
  {
    id: 'up-2',
    title: 'Probability Distributions Weekly MCQ',
    courseCode: 'STAT-210',
    type: 'MCQ',
    scheduledDate: 'Dec 22, 2026',
    timeWindow: '10:00 AM – 11:00 AM',
    assignedCount: 212,
    status: AssessmentStatus.SCHEDULED,
  },
  {
    id: 'up-3',
    title: 'Consensus Protocols & Fault Tolerance Lab',
    courseCode: 'CS-340',
    type: AssessmentType.LAB,
    scheduledDate: 'Dec 24, 2026',
    timeWindow: 'Due 11:59 PM',
    assignedCount: 118,
    status: AssessmentStatus.PUBLISHED,
  },
  {
    id: 'up-4',
    title: 'Capstone System Architecture Milestone',
    courseCode: 'DES-204',
    type: AssessmentType.PROJECT,
    scheduledDate: 'Dec 28, 2026',
    timeWindow: 'Due 6:00 PM',
    assignedCount: 94,
    status: AssessmentStatus.SCHEDULED,
  },
  {
    id: 'up-5',
    title: 'Macroeconomic Shock Simulation Quiz',
    courseCode: 'ECON-115',
    type: 'MCQ',
    scheduledDate: 'Jan 4, 2027',
    timeWindow: '3:00 PM – 3:45 PM',
    assignedCount: 148,
    status: AssessmentStatus.SCHEDULED,
  },
];

export const TOP_PERFORMING_STUDENTS: TopStudentItem[] = [
  {
    id: 'top-1',
    rank: 1,
    name: 'Hannah Lindholm',
    studentId: 'MRD-2026-0423',
    department: 'Data Science',
    averageScore: 96.4,
    gpa: 3.92,
    completedTests: 14,
  },
  {
    id: 'top-2',
    rank: 2,
    name: 'Aisha Rahman',
    studentId: 'MRD-2026-0460',
    department: 'Biological Sciences',
    averageScore: 94.8,
    gpa: 3.88,
    completedTests: 12,
  },
  {
    id: 'top-3',
    rank: 3,
    name: 'Maya Patel',
    studentId: 'MRD-2026-0412',
    department: 'Computer Science',
    avatarUrl: '/src/assets/images/avatar_student_maya_1797845116867.jpg',
    averageScore: 93.7,
    gpa: 3.84,
    completedTests: 15,
  },
  {
    id: 'top-4',
    rank: 4,
    name: 'Sofia Morales',
    studentId: 'MRD-2026-0445',
    department: 'Interaction Design',
    averageScore: 91.5,
    gpa: 3.74,
    completedTests: 11,
  },
  {
    id: 'top-5',
    rank: 5,
    name: 'Marcus Chen',
    studentId: 'MRD-2026-0418',
    department: 'Software Engineering',
    avatarUrl: '/src/assets/images/avatar_student_marcus_1797845116400.jpg',
    averageScore: 90.2,
    gpa: 3.68,
    completedTests: 14,
  },
];

export const INITIAL_ADMIN_NOTIFICATIONS: AdminNotificationItem[] = [
  {
    id: 'notif-1',
    title: '12 coding submissions awaiting review',
    description: 'CS-301 Graph Traversal Challenge #5 closed earlier today.',
    timestamp: '18 min ago',
    read: false,
    href: '/admin/coding-assessments',
  },
  {
    id: 'notif-2',
    title: 'Upcoming MCQ window opens tomorrow',
    description: 'STAT-210 Probability Distributions MCQ starts at 10:00 AM.',
    timestamp: '1 hr ago',
    read: false,
    href: '/admin/schedule',
  },
  {
    id: 'notif-3',
    title: 'New project milestone uploaded',
    description: '4 teams submitted DES-204 Capstone Architecture drafts.',
    timestamp: '3 hrs ago',
    read: false,
    href: '/admin/projects',
  },
  {
    id: 'notif-4',
    title: 'Term report generated',
    description: 'Fall 2026 cohort summary is ready in Results & Reports.',
    timestamp: 'Yesterday',
    read: true,
    href: '/admin/results',
  },
];
