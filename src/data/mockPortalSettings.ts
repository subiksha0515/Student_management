import type {
  InstitutionSettings,
  NotificationPreferences,
  PortalNotification,
} from '@/src/types';

export const DEFAULT_INSTITUTION_SETTINGS: InstitutionSettings = {
  institutionName: 'Meridian Institute of Technology',
  shortName: 'Meridian',
  domain: 'meridian.edu',
  academicTerm: 'Fall 2026 Term',
  supportEmail: 'assessment-support@meridian.edu',
  supportPhone: '+1 (555) 204-7100',
  address: '420 University Commons, Cambridge, MA 02138',
  timezone: 'America/New_York',
  passingPercentage: 60,
  maxLoginAttempts: 5,
};

export const TIMEZONE_OPTIONS = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'Europe/London', label: 'Greenwich Mean Time (GMT)' },
  { value: 'Asia/Kolkata', label: 'India Standard Time (IST)' },
  { value: 'Asia/Singapore', label: 'Singapore Time (SGT)' },
] as const;

export const DEFAULT_ADMIN_NOTIFICATION_PREFS: NotificationPreferences = {
  assessmentPublished: true,
  assessmentReminder: true,
  assessmentDeadline: true,
  resultsPublished: true,
  projectFeedback: true,
  accountNotifications: true,
  emailDigest: true,
};

export const DEFAULT_STUDENT_NOTIFICATION_PREFS: NotificationPreferences = {
  assessmentPublished: true,
  assessmentReminder: true,
  assessmentDeadline: true,
  resultsPublished: true,
  projectFeedback: true,
  accountNotifications: true,
  emailDigest: false,
};

export const INITIAL_PORTAL_NOTIFICATIONS: PortalNotification[] = [
  // Admin notifications across all 6 categories
  {
    id: 'adm-notif-1',
    role: 'admin',
    type: 'assessment_published',
    title: 'New assessment published',
    description: 'CS-301 Dynamic Programming Challenge is now live for Batch 2023–2027.',
    createdAt: '2026-12-21T08:30:00Z',
    read: false,
    href: '/admin/coding-assessments',
  },
  {
    id: 'adm-notif-2',
    role: 'admin',
    type: 'assessment_reminder',
    title: 'Assessment reminder',
    description: 'STAT-210 Probability Distributions MCQ begins tomorrow at 10:00 AM.',
    createdAt: '2026-12-21T07:45:00Z',
    read: false,
    href: '/admin/schedule',
  },
  {
    id: 'adm-notif-3',
    role: 'admin',
    type: 'assessment_deadline',
    title: 'Assessment deadline approaching',
    description: 'DES-204 Capstone Architecture milestone closes in 24 hours (4 pending teams).',
    createdAt: '2026-12-21T06:10:00Z',
    read: false,
    href: '/admin/projects',
  },
  {
    id: 'adm-notif-4',
    role: 'admin',
    type: 'results_published',
    title: 'Results published',
    description: 'Fall 2026 cohort results for Relational Schema & SQL Midterm are available.',
    createdAt: '2026-12-20T18:20:00Z',
    read: true,
    href: '/admin/results',
  },
  {
    id: 'adm-notif-5',
    role: 'admin',
    type: 'project_feedback',
    title: 'Project submissions awaiting feedback',
    description: '6 student deliverables in Query Optimizer Prototype need review marks.',
    createdAt: '2026-12-20T14:05:00Z',
    read: true,
    href: '/admin/projects',
  },
  {
    id: 'adm-notif-6',
    role: 'admin',
    type: 'account',
    title: 'Account security verified',
    description: 'Your administrator session policy was updated for Fall 2026.',
    createdAt: '2026-12-19T09:15:00Z',
    read: true,
    href: '/admin/settings',
  },

  // Student notifications across all 6 categories
  {
    id: 'stu-notif-1',
    role: 'student',
    type: 'assessment_published',
    title: 'New assessment published',
    description: 'Trees & Shortest Paths Coding Exam (CS-301) is assigned to your cohort.',
    createdAt: '2026-12-21T08:40:00Z',
    read: false,
    href: '/student/coding-exams',
  },
  {
    id: 'stu-notif-2',
    role: 'student',
    type: 'assessment_reminder',
    title: 'Assessment reminder',
    description: 'Data Structures Timed MCQ starts tomorrow at 10:00 AM (60 min window).',
    createdAt: '2026-12-21T07:50:00Z',
    read: false,
    href: '/student/mcq-exams',
  },
  {
    id: 'stu-notif-3',
    role: 'student',
    type: 'assessment_deadline',
    title: 'Assessment deadline approaching',
    description: 'Accessible Campus Portal Capstone submission is due in 2 days.',
    createdAt: '2026-12-21T06:20:00Z',
    read: false,
    href: '/student/projects',
  },
  {
    id: 'stu-notif-4',
    role: 'student',
    type: 'results_published',
    title: 'Results published',
    description: 'Your score and breakdown for Statistical Inference Assessment are ready.',
    createdAt: '2026-12-20T16:30:00Z',
    read: false,
    href: '/student/grades',
  },
  {
    id: 'stu-notif-5',
    role: 'student',
    type: 'project_feedback',
    title: 'Project feedback posted',
    description: 'Dr. Priya Nair added evaluation notes to Query Optimizer Prototype.',
    createdAt: '2026-12-19T19:45:00Z',
    read: true,
    href: '/student/projects',
  },
  {
    id: 'stu-notif-6',
    role: 'student',
    type: 'account',
    title: 'Account standing confirmed',
    description: 'Your Fall 2026 Honors enrollment status has been updated.',
    createdAt: '2026-12-18T11:10:00Z',
    read: true,
    href: '/student/settings',
  },
];

export const SAMPLE_STUDENT_CSV_TEMPLATE = `studentId,name,email,department,year,section,batch,accountStatus
MRD-2026-0601,Olivia Bennett,o.bennett@meridian.edu,Computer Science,2nd Year,A,2025–2029,Active
MRD-2026-0602,Arjun Mehta,a.mehta@meridian.edu,Data Science,3rd Year,B,2024–2028,Active
MRD-2026-0603,Chloe Tanaka,c.tanaka@meridian.edu,Software Engineering,4th Year,C,2023–2027,Active`;
