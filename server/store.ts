import crypto from 'crypto';
import { hashPassword, type ServerUserRecord } from './auth';

export type ManagedAssessmentType = 'MCQ' | 'Coding' | 'Project';
export type ManagedAssessmentStatus = 'Draft' | 'Published' | 'Scheduled' | 'Closed';
export type AdmissionStatus = 'not_admitted' | 'admitted' | 'revoked';
export type ParticipationStatus = 'not_started' | 'in_progress' | 'submitted' | 'absent';

export type AuditAction =
  | 'STUDENT_ADMITTED'
  | 'STUDENT_REVOKED'
  | 'ALL_STUDENTS_ADMITTED'
  | 'ADMISSION_DEADLINE_UPDATED'
  | 'ADMISSION_DEADLINE_OVERRIDDEN'
  | 'ASSESSMENT_PUBLISHED'
  | 'ASSESSMENT_SAVED_DRAFT'
  | 'UNAUTHORIZED_ACCESS_BLOCKED'
  | 'PARTICIPANT_ADDED'
  | 'PARTICIPANT_REMOVED'
  | 'ALL_STUDENTS_TOGGLED';

export interface AssessmentEntity {
  id: string;
  code: string;
  title: string;
  subject: string;
  instructions: string;
  assessmentType: ManagedAssessmentType;
  status: ManagedAssessmentStatus;
  startDate: string; // ISO or YYYY-MM-DDTHH:mm
  endDate: string;   // ISO or YYYY-MM-DDTHH:mm
  admissionDeadline: string | null; // ISO or YYYY-MM-DDTHH:mm
  durationMinutes: number;
  allowAllStudents: boolean; // legacy compatibility flag; publishing never auto-admits
  createdAt: string;
  updatedAt: string;
}

/**
 * Relational AssessmentParticipant table enforcing UNIQUE(assessment_id, student_id).
 */
export interface AssessmentParticipantEntity {
  id: string;
  assessmentId: string;
  studentId: string;
  admissionStatus: AdmissionStatus;
  admittedBy: string | null;
  admittedAt: string | null;
  revokedAt: string | null;
}

export interface AssessmentSubmissionEntity {
  id: string;
  assessmentId: string;
  studentId: string;
  status: 'in_progress' | 'submitted';
  startedAt: string;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
}

export interface ParticipantAuditLogEntry {
  id: string;
  assessmentId: string;
  assessmentType: ManagedAssessmentType;
  action: AuditAction;
  actorId: string;
  actorName: string;
  actorRole: 'admin' | 'student';
  targetStudentIds: string[];
  detail: string;
  timestamp: string;
}

export type AccessDenialCode =
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'UNPUBLISHED'
  | 'NOT_ASSIGNED'
  | 'NOT_ADMITTED'
  | 'REVOKED'
  | 'NOT_STARTED'
  | 'EXPIRED'
  | 'ALREADY_SUBMITTED';

export interface StudentAccessCheckResult {
  allowed: boolean;
  code: 'ALLOWED' | AccessDenialCode;
  admissionStatus: AdmissionStatus;
  message: string;
  assessment?: AssessmentEntity;
  submission?: AssessmentSubmissionEntity | null;
}

export const ADMISSION_DASHBOARD_MESSAGES: Record<AdmissionStatus, string> = {
  not_admitted:
    'Assessment published. Waiting for admin admission. You cannot start the assessment until the admin admits you.',
  admitted:
    'You have been admitted to this assessment. You can attend it during the scheduled time.',
  revoked: 'Your admission has been revoked. Please contact the administrator.',
};

export const ADMISSION_DENIAL_MESSAGE =
  'You are not admitted to this assessment. Please wait for admin approval.';

function participantKey(assessmentId: string, studentId: string): string {
  return `${assessmentId}::${studentId}`;
}

// Primary relational maps simulating PostgreSQL/RDBMS tables with unique constraints
const usersTable = new Map<string, ServerUserRecord>();
const assessmentsTable = new Map<string, AssessmentEntity>();
// AssessmentParticipant table enforcing UNIQUE (assessment_id, student_id)
const assessmentParticipantsTable = new Map<string, AssessmentParticipantEntity>();
// Submission tracking enforcing UNIQUE (assessment_id, student_id)
const assessmentSubmissionsTable = new Map<string, AssessmentSubmissionEntity>();
const auditLogsTable: ParticipantAuditLogEntry[] = [];

const DEMO_DEFAULT_PASSWORD_HASH = hashPassword(
  process.env.DEMO_PORTAL_PASSWORD || 'password123'
);

function seedInitialData() {
  const seedUsers: ServerUserRecord[] = [
    {
      id: 'usr-admin-01',
      name: 'Dr. Evelyn Carter',
      email: 'e.carter@meridian.edu',
      role: 'admin',
      department: 'Office of Academic Assessment',
      title: 'Director of Academic Standards',
      avatarUrl: '/src/assets/images/avatar_admin_director_1797845115070.jpg',
      accountStatus: 'Active',
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1001',
      studentId: 'MRD-2026-0412',
      name: 'Maya Patel',
      email: 'm.patel@meridian.edu',
      role: 'student',
      department: 'Computer Science',
      year: '4th Year',
      section: 'A',
      batch: '2023–2027',
      avatarUrl: '/src/assets/images/avatar_student_maya_1797845116867.jpg',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Senior',
      gpa: 3.84,
      attendanceRate: 97,
      standing: 'Honors',
      enrolledCourses: ['CS-301', 'CS-340', 'STAT-210', 'DES-204'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1002',
      studentId: 'MRD-2026-0418',
      name: 'Marcus Chen',
      email: 'm.chen@meridian.edu',
      role: 'student',
      department: 'Software Engineering',
      year: '4th Year',
      section: 'A',
      batch: '2023–2027',
      avatarUrl: '/src/assets/images/avatar_student_marcus_1797845116400.jpg',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Senior',
      gpa: 3.68,
      attendanceRate: 94,
      standing: 'Good Standing',
      enrolledCourses: ['CS-301', 'CS-340', 'ECON-115'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1003',
      studentId: 'MRD-2026-0423',
      name: 'Hannah Lindholm',
      email: 'h.lindholm@meridian.edu',
      role: 'student',
      department: 'Data Science',
      year: '3rd Year',
      section: 'B',
      batch: '2024–2028',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Junior',
      gpa: 3.92,
      attendanceRate: 99,
      standing: 'Honors',
      enrolledCourses: ['STAT-210', 'CS-340', 'BIO-220'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1004',
      studentId: 'MRD-2026-0431',
      name: 'David Okafor',
      email: 'd.okafor@meridian.edu',
      role: 'student',
      department: 'Computer Science',
      year: '3rd Year',
      section: 'A',
      batch: '2024–2028',
      accountStatus: 'Inactive',
      cohort: 'Fall 2026 · Junior',
      gpa: 2.91,
      attendanceRate: 81,
      standing: 'Academic Review',
      enrolledCourses: ['CS-301', 'STAT-210', 'ECON-115'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1005',
      studentId: 'MRD-2026-0445',
      name: 'Sofia Morales',
      email: 's.morales@meridian.edu',
      role: 'student',
      department: 'Interaction Design',
      year: '2nd Year',
      section: 'B',
      batch: '2025–2029',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Sophomore',
      gpa: 3.74,
      attendanceRate: 95,
      standing: 'Good Standing',
      enrolledCourses: ['DES-204', 'CS-301', 'ECON-115'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1006',
      studentId: 'MRD-2026-0452',
      name: 'Liam Gallagher-Shaw',
      email: 'l.shaw@meridian.edu',
      role: 'student',
      department: 'Applied Economics',
      year: '4th Year',
      section: 'C',
      batch: '2023–2027',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Senior',
      gpa: 3.45,
      attendanceRate: 89,
      standing: 'Good Standing',
      enrolledCourses: ['ECON-115', 'STAT-210'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1007',
      studentId: 'MRD-2026-0460',
      name: 'Aisha Rahman',
      email: 'a.rahman@meridian.edu',
      role: 'student',
      department: 'Biological Sciences',
      year: '3rd Year',
      section: 'C',
      batch: '2024–2028',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Junior',
      gpa: 3.88,
      attendanceRate: 98,
      standing: 'Honors',
      enrolledCourses: ['BIO-220', 'STAT-210'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1008',
      studentId: 'MRD-2026-0471',
      name: 'Noah Zimmerman',
      email: 'n.zimmerman@meridian.edu',
      role: 'student',
      department: 'Software Engineering',
      year: '2nd Year',
      section: 'A',
      batch: '2025–2029',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Sophomore',
      gpa: 3.12,
      attendanceRate: 86,
      standing: 'Good Standing',
      enrolledCourses: ['CS-301', 'DES-204', 'CS-340'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1009',
      studentId: 'MRD-2026-0483',
      name: 'Priya Subramanian',
      email: 'p.subramanian@meridian.edu',
      role: 'student',
      department: 'Computer Science',
      year: '2nd Year',
      section: 'B',
      batch: '2025–2029',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Sophomore',
      gpa: 3.81,
      attendanceRate: 96,
      standing: 'Honors',
      enrolledCourses: ['CS-301', 'CS-340', 'STAT-210'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1010',
      studentId: 'MRD-2026-0490',
      name: 'Daniel Kowalski',
      email: 'd.kowalski@meridian.edu',
      role: 'student',
      department: 'Data Science',
      year: '1st Year',
      section: 'A',
      batch: '2026–2030',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Freshman',
      gpa: 3.55,
      attendanceRate: 92,
      standing: 'Good Standing',
      enrolledCourses: ['STAT-210', 'ECON-115'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1011',
      studentId: 'MRD-2026-0496',
      name: 'Camila Herrera',
      email: 'c.herrera@meridian.edu',
      role: 'student',
      department: 'Interaction Design',
      year: '1st Year',
      section: 'C',
      batch: '2026–2030',
      accountStatus: 'Active',
      cohort: 'Fall 2026 · Freshman',
      gpa: 3.63,
      attendanceRate: 94,
      standing: 'Good Standing',
      enrolledCourses: ['DES-204', 'ECON-115'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
    {
      id: 'stu-1012',
      studentId: 'MRD-2026-0504',
      name: 'Ethan Brooks',
      email: 'e.brooks@meridian.edu',
      role: 'student',
      department: 'Applied Economics',
      year: '3rd Year',
      section: 'B',
      batch: '2024–2028',
      accountStatus: 'Inactive',
      cohort: 'Fall 2026 · Junior',
      gpa: 2.84,
      attendanceRate: 78,
      standing: 'Academic Review',
      enrolledCourses: ['ECON-115', 'STAT-210'],
      passwordHash: DEMO_DEFAULT_PASSWORD_HASH,
    },
  ];

  seedUsers.forEach((u) => usersTable.set(u.id, u));

  const now = new Date().toISOString();
  const seedAssessments: AssessmentEntity[] = [
    // MCQ Assessments
    {
      id: 'mcq-1001',
      code: 'MCQ-301',
      title: 'Algorithms & Complexity Checkpoint',
      subject: 'Algorithms & Data Structures',
      instructions:
        'Timed checkpoint covering asymptotic notation, trees, and graph traversal. Single attempt only once admitted.',
      assessmentType: 'MCQ',
      status: 'Published',
      startDate: '2026-12-20T09:00',
      endDate: '2026-12-28T23:59',
      admissionDeadline: '2026-12-27T18:00',
      durationMinutes: 45,
      allowAllStudents: false,
      createdAt: '2026-12-10T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'mcq-1004',
      code: 'MCQ-340',
      title: 'Database Systems & SQL Midterm',
      subject: 'Database Systems',
      instructions:
        'Covers normalization, indexing, query plans, and transaction isolation levels. Ensure a stable connection before starting.',
      assessmentType: 'MCQ',
      status: 'Published',
      startDate: '2026-12-19T08:00',
      endDate: '2026-12-29T23:59',
      admissionDeadline: '2026-12-28T23:59',
      durationMinutes: 50,
      allowAllStudents: false,
      createdAt: '2026-12-11T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'mcq-1005',
      code: 'MCQ-320',
      title: 'Distributed Systems Authorization Quiz',
      subject: 'Systems Engineering',
      instructions:
        'Covers consensus protocols, replication lag, and fault tolerance. Admin admission is required before you can begin.',
      assessmentType: 'MCQ',
      status: 'Published',
      startDate: '2026-12-20T08:00',
      endDate: '2026-12-27T18:00',
      admissionDeadline: '2026-12-26T23:59',
      durationMinutes: 35,
      allowAllStudents: false,
      createdAt: '2026-12-12T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'mcq-1006',
      code: 'MCQ-210',
      title: 'Applied Statistics Closed Quiz',
      subject: 'Applied Statistics',
      instructions:
        'Hypothesis testing and confidence intervals assessment. The scheduled examination window has concluded.',
      assessmentType: 'MCQ',
      status: 'Published',
      startDate: '2026-12-15T10:00',
      endDate: '2026-12-19T18:00',
      admissionDeadline: '2026-12-15T09:30',
      durationMinutes: 30,
      allowAllStudents: false,
      createdAt: '2026-12-05T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'mcq-1002',
      code: 'MCQ-215',
      title: 'Probability Distributions Scheduled Exam',
      subject: 'Applied Statistics',
      instructions:
        'Focuses on normal, binomial, and Poisson distributions. Admitted students may start once the scheduled start time opens.',
      assessmentType: 'MCQ',
      status: 'Published',
      startDate: '2026-12-24T14:00',
      endDate: '2026-12-24T16:00',
      admissionDeadline: '2026-12-24T13:30',
      durationMinutes: 60,
      allowAllStudents: false,
      createdAt: '2026-12-14T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'mcq-1003',
      code: 'MCQ-401',
      title: 'Capstone Design Review (Draft)',
      subject: 'Human-Computer Interaction',
      instructions: 'Draft assessment pending publication.',
      assessmentType: 'MCQ',
      status: 'Draft',
      startDate: '2027-01-05T09:00',
      endDate: '2027-01-05T11:00',
      admissionDeadline: '2027-01-05T08:30',
      durationMinutes: 60,
      allowAllStudents: false,
      createdAt: '2026-12-16T09:00:00Z',
      updatedAt: now,
    },

    // Coding Assessments (matching src/data/mockCoding.ts IDs)
    {
      id: 'cod-3101',
      code: 'COD-3101',
      title: 'Two Sum Index Lookup',
      subject: 'Algorithms & Data Structures',
      instructions:
        'Implement an O(n) solution returning indices of two numbers adding up to the target in Python, Java, or C++.',
      assessmentType: 'Coding',
      status: 'Published',
      startDate: '2026-12-18T09:00',
      endDate: '2026-12-30T23:59',
      admissionDeadline: '2026-12-29T18:00',
      durationMinutes: 60,
      allowAllStudents: false,
      createdAt: '2026-12-10T10:00:00Z',
      updatedAt: now,
    },
    {
      id: 'cod-3102',
      code: 'COD-3102',
      title: 'Minimum Spanning Tree Cost',
      subject: 'Algorithms & Data Structures',
      instructions:
        'Compute the total weight of the minimum spanning tree using Kruskal or Prim algorithm.',
      assessmentType: 'Coding',
      status: 'Published',
      startDate: '2026-12-18T09:00',
      endDate: '2026-12-30T23:59',
      admissionDeadline: '2026-12-18T08:30', // Past deadline to demonstrate override workflow!
      durationMinutes: 75,
      allowAllStudents: false,
      createdAt: '2026-12-11T10:00:00Z',
      updatedAt: now,
    },
    {
      id: 'cod-3103',
      code: 'COD-3103',
      title: 'LRU Cache Implementation (Draft)',
      subject: 'Systems Engineering',
      instructions: 'Draft coding problem pending publication.',
      assessmentType: 'Coding',
      status: 'Draft',
      startDate: '2027-01-08T09:00',
      endDate: '2027-01-12T23:59',
      admissionDeadline: '2027-01-08T08:30',
      durationMinutes: 90,
      allowAllStudents: false,
      createdAt: '2026-12-15T10:00:00Z',
      updatedAt: now,
    },
    {
      id: 'cod-3104',
      code: 'COD-3104',
      title: 'Balanced Parentheses Validator',
      subject: 'Algorithms & Data Structures',
      instructions:
        'Validate balanced brackets using a stack. Admin admission is required to launch the editor.',
      assessmentType: 'Coding',
      status: 'Published',
      startDate: '2026-12-18T09:00',
      endDate: '2026-12-30T23:59',
      admissionDeadline: '2026-12-29T23:59',
      durationMinutes: 45,
      allowAllStudents: false,
      createdAt: '2026-12-13T10:00:00Z',
      updatedAt: now,
    },

    // Project Assessments (matching src/data/mockProjects.ts IDs)
    {
      id: 'prj-4101',
      code: 'PRJ-4101',
      title: 'Query Optimizer Prototype',
      subject: 'Database Systems',
      instructions:
        'Submit your source code archive or GitHub repository URL along with a short architecture brief.',
      assessmentType: 'Project',
      status: 'Published',
      startDate: '2026-12-01T09:00',
      endDate: '2026-12-28T23:59',
      admissionDeadline: '2026-12-27T23:59',
      durationMinutes: 0,
      allowAllStudents: false,
      createdAt: '2026-12-01T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'prj-4102',
      code: 'PRJ-4102',
      title: 'Accessible Campus Portal Capstone',
      subject: 'Human-Computer Interaction',
      instructions:
        'Deliver a WCAG 2.1 AA compliant portal prototype with usability test notes and GitHub repository.',
      assessmentType: 'Project',
      status: 'Published',
      startDate: '2026-12-01T09:00',
      endDate: '2026-12-30T23:59',
      admissionDeadline: '2026-12-29T23:59',
      durationMinutes: 0,
      allowAllStudents: false,
      createdAt: '2026-12-01T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'prj-4103',
      code: 'PRJ-4103',
      title: 'Distributed Task Queue Service',
      subject: 'Systems Engineering',
      instructions:
        'Design and implement a fault-tolerant job queue with retry policies and dead-letter handling.',
      assessmentType: 'Project',
      status: 'Published',
      startDate: '2026-12-01T09:00',
      endDate: '2026-12-18T23:59',
      admissionDeadline: '2026-12-15T23:59',
      durationMinutes: 0,
      allowAllStudents: false,
      createdAt: '2026-12-01T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'prj-4104',
      code: 'PRJ-4104',
      title: 'Telemetry Dashboard Pipeline',
      subject: 'Data Science',
      instructions:
        'Build an ingestion and visualization pipeline for real-time academic telemetry metrics.',
      assessmentType: 'Project',
      status: 'Published',
      startDate: '2026-12-10T09:00',
      endDate: '2027-01-05T23:59',
      admissionDeadline: '2027-01-04T23:59',
      durationMinutes: 0,
      allowAllStudents: false,
      createdAt: '2026-12-10T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'prj-4105',
      code: 'PRJ-4105',
      title: 'Compiler Lexical Analyzer',
      subject: 'Software Engineering',
      instructions:
        'Write a deterministic tokenizer with clear line/column error reporting and unit tests.',
      assessmentType: 'Project',
      status: 'Published',
      startDate: '2026-12-10T09:00',
      endDate: '2027-01-08T23:59',
      admissionDeadline: '2027-01-06T23:59',
      durationMinutes: 0,
      allowAllStudents: false,
      createdAt: '2026-12-10T09:00:00Z',
      updatedAt: now,
    },
    {
      id: 'prj-4106',
      code: 'PRJ-4106',
      title: 'Economic Forecasting Model',
      subject: 'Applied Economics',
      instructions:
        'Submit a reproducible forecasting notebook and executive summary PDF.',
      assessmentType: 'Project',
      status: 'Published',
      startDate: '2026-12-10T09:00',
      endDate: '2027-01-12T23:59',
      admissionDeadline: '2027-01-10T23:59',
      durationMinutes: 0,
      allowAllStudents: false,
      createdAt: '2026-12-10T09:00:00Z',
      updatedAt: now,
    },
  ];

  seedAssessments.forEach((a) => assessmentsTable.set(a.id, a));

  // Explicit manual admissions (note: publishing does NOT admit everyone!)
  // Maya Patel (stu-1001):
  // - Admitted: mcq-1001, mcq-1004, mcq-1006 (expired), mcq-1002 (future), cod-3101, prj-4101, prj-4102, prj-4104
  // - Not Admitted: mcq-1005, cod-3104, prj-4103, prj-4105, prj-4106
  // - Revoked: cod-3102 (shows revoked banner + blocks workspace entry)
  const seedAdmitted: Array<[string, string[]]> = [
    ['mcq-1001', ['stu-1001', 'stu-1002', 'stu-1003', 'stu-1005', 'stu-1009']],
    ['mcq-1004', ['stu-1001', 'stu-1002', 'stu-1003', 'stu-1006', 'stu-1007']],
    ['mcq-1005', ['stu-1002', 'stu-1003', 'stu-1008', 'stu-1009']],
    ['mcq-1006', ['stu-1001', 'stu-1002', 'stu-1004']],
    ['mcq-1002', ['stu-1001', 'stu-1003', 'stu-1005', 'stu-1010']],
    ['cod-3101', ['stu-1001', 'stu-1002', 'stu-1003', 'stu-1009']],
    ['cod-3102', ['stu-1002', 'stu-1005', 'stu-1007']],
    ['cod-3104', ['stu-1003', 'stu-1007', 'stu-1009']],
    ['prj-4101', ['stu-1001', 'stu-1002', 'stu-1003']],
    ['prj-4102', ['stu-1001', 'stu-1005', 'stu-1011']],
    ['prj-4103', ['stu-1002', 'stu-1006', 'stu-1008']],
    ['prj-4104', ['stu-1001', 'stu-1003', 'stu-1010']],
    ['prj-4105', ['stu-1002', 'stu-1008', 'stu-1009']],
    ['prj-4106', ['stu-1006', 'stu-1012']],
  ];

  seedAdmitted.forEach(([assessmentId, studentIds]) => {
    studentIds.forEach((studentId) => {
      const key = participantKey(assessmentId, studentId);
      assessmentParticipantsTable.set(key, {
        id: `part-${crypto.randomUUID().slice(0, 8)}`,
        assessmentId,
        studentId,
        admissionStatus: 'admitted',
        admittedBy: 'usr-admin-01',
        admittedAt: '2026-12-15T10:00:00Z',
        revokedAt: null,
      });
    });
  });

  // Explicitly seed a revoked admission for Maya on cod-3102
  assessmentParticipantsTable.set(participantKey('cod-3102', 'stu-1001'), {
    id: `part-${crypto.randomUUID().slice(0, 8)}`,
    assessmentId: 'cod-3102',
    studentId: 'stu-1001',
    admissionStatus: 'revoked',
    admittedBy: 'usr-admin-01',
    admittedAt: '2026-12-14T10:00:00Z',
    revokedAt: '2026-12-17T16:30:00Z',
  });

  // Seed realistic participation statuses (submitted & in_progress)
  assessmentSubmissionsTable.set(participantKey('mcq-1001', 'stu-1002'), {
    id: 'sub-seed-1',
    assessmentId: 'mcq-1001',
    studentId: 'stu-1002',
    status: 'submitted',
    startedAt: '2026-12-20T11:00:00Z',
    submittedAt: '2026-12-20T11:36:00Z',
    score: 17,
    maxScore: 20,
  });
  assessmentSubmissionsTable.set(participantKey('mcq-1001', 'stu-1003'), {
    id: 'sub-seed-2',
    assessmentId: 'mcq-1001',
    studentId: 'stu-1003',
    status: 'in_progress',
    startedAt: '2026-12-21T08:15:00Z',
    submittedAt: null,
    score: null,
    maxScore: 20,
  });
  assessmentSubmissionsTable.set(participantKey('mcq-1006', 'stu-1002'), {
    id: 'sub-seed-3',
    assessmentId: 'mcq-1006',
    studentId: 'stu-1002',
    status: 'submitted',
    startedAt: '2026-12-17T10:00:00Z',
    submittedAt: '2026-12-17T10:25:00Z',
    score: 16,
    maxScore: 20,
  });
  assessmentSubmissionsTable.set(participantKey('cod-3101', 'stu-1002'), {
    id: 'sub-seed-4',
    assessmentId: 'cod-3101',
    studentId: 'stu-1002',
    status: 'submitted',
    startedAt: '2026-12-19T14:00:00Z',
    submittedAt: '2026-12-19T14:44:00Z',
    score: 18,
    maxScore: 20,
  });
  assessmentSubmissionsTable.set(participantKey('prj-4101', 'stu-1001'), {
    id: 'sub-seed-5',
    assessmentId: 'prj-4101',
    studentId: 'stu-1001',
    status: 'in_progress',
    startedAt: '2026-12-10T10:00:00Z',
    submittedAt: null,
    score: null,
    maxScore: 100,
  });

  auditLogsTable.push({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    assessmentId: 'mcq-1001',
    assessmentType: 'MCQ',
    action: 'ASSESSMENT_PUBLISHED',
    actorId: 'usr-admin-01',
    actorName: 'Dr. Evelyn Carter',
    actorRole: 'admin',
    targetStudentIds: [],
    detail: 'Published assessment. Visible to all registered students; admission must be granted manually.',
    timestamp: '2026-12-15T10:00:00Z',
  });
  auditLogsTable.push({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    assessmentId: 'mcq-1001',
    assessmentType: 'MCQ',
    action: 'STUDENT_ADMITTED',
    actorId: 'usr-admin-01',
    actorName: 'Dr. Evelyn Carter',
    actorRole: 'admin',
    targetStudentIds: ['stu-1001', 'stu-1002', 'stu-1003', 'stu-1005', 'stu-1009'],
    detail: 'Manually admitted 5 students to "Algorithms & Complexity Checkpoint".',
    timestamp: '2026-12-15T10:05:00Z',
  });
  auditLogsTable.push({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    assessmentId: 'cod-3102',
    assessmentType: 'Coding',
    action: 'STUDENT_REVOKED',
    actorId: 'usr-admin-01',
    actorName: 'Dr. Evelyn Carter',
    actorRole: 'admin',
    targetStudentIds: ['stu-1001'],
    detail: 'Revoked admission for Maya Patel (MRD-2026-0412) prior to exam start.',
    timestamp: '2026-12-17T16:30:00Z',
  });
}

seedInitialData();

export function findUserById(id: string): ServerUserRecord | undefined {
  return usersTable.get(id);
}

export function findUserByEmail(email: string): ServerUserRecord | undefined {
  const normalized = email.trim().toLowerCase();
  for (const user of usersTable.values()) {
    if (user.email.toLowerCase() === normalized) return user;
  }
  return undefined;
}

export function findStudentByIdentifier(identifier: string): ServerUserRecord | undefined {
  const normalized = identifier.trim().toLowerCase();
  for (const user of usersTable.values()) {
    if (user.role !== 'student') continue;
    if (
      user.email.toLowerCase() === normalized ||
      (user.studentId && user.studentId.toLowerCase() === normalized)
    ) {
      return user;
    }
  }
  return undefined;
}

export function listStudents(): ServerUserRecord[] {
  return Array.from(usersTable.values())
    .filter((u) => u.role === 'student')
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function createStudentUser(input: {
  name: string;
  email: string;
  department: string;
  password: string;
}): ServerUserRecord {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (findUserByEmail(normalizedEmail)) {
    throw new Error('EMAIL_IN_USE');
  }
  const existingCount = listStudents().length;
  const student: ServerUserRecord = {
    id: `stu-${Date.now()}`,
    studentId: `MRD-2026-0${510 + existingCount}`,
    name: input.name.trim(),
    email: normalizedEmail,
    role: 'student',
    department: input.department.trim(),
    year: '1st Year',
    section: 'A',
    batch: '2026–2030',
    accountStatus: 'Active',
    cohort: 'Fall 2026 · New Enrollment',
    gpa: 0,
    attendanceRate: 100,
    standing: 'Good Standing',
    enrolledCourses: ['CS-301', 'STAT-210'],
    passwordHash: hashPassword(input.password),
  };
  usersTable.set(student.id, student);
  return student;
}

export function listAssessments(type?: ManagedAssessmentType): AssessmentEntity[] {
  const all = Array.from(assessmentsTable.values());
  return type ? all.filter((a) => a.assessmentType === type) : all;
}

export function getAssessment(id: string): AssessmentEntity | undefined {
  return assessmentsTable.get(id);
}

export function upsertAssessment(input: {
  id: string;
  code: string;
  title: string;
  subject: string;
  instructions?: string;
  assessmentType: ManagedAssessmentType;
  status: ManagedAssessmentStatus;
  startDate: string;
  endDate: string;
  admissionDeadline?: string | null;
  durationMinutes: number;
  allowAllStudents?: boolean;
}): AssessmentEntity {
  const existing = assessmentsTable.get(input.id);
  const now = new Date().toISOString();
  const entity: AssessmentEntity = {
    id: input.id,
    code:
      input.code ||
      existing?.code ||
      `${input.assessmentType.slice(0, 3).toUpperCase()}-NEW`,
    title: input.title,
    subject: input.subject || existing?.subject || 'General',
    instructions:
      input.instructions !== undefined
        ? input.instructions
        : (existing?.instructions ??
          'Follow the scheduled assessment rules. Admin admission is required before starting.'),
    assessmentType: input.assessmentType,
    status: input.status,
    startDate: input.startDate || existing?.startDate || now,
    endDate:
      input.endDate ||
      existing?.endDate ||
      new Date(Date.now() + 7 * 86400000).toISOString(),
    admissionDeadline:
      input.admissionDeadline !== undefined
        ? input.admissionDeadline
        : (existing?.admissionDeadline ?? null),
    durationMinutes: input.durationMinutes,
    allowAllStudents: false, // Publishing never auto-admits students
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  assessmentsTable.set(entity.id, entity);
  return entity;
}

export function updateAdmissionDeadline(
  assessmentId: string,
  admissionDeadline: string | null,
  actor: { id: string; name: string }
): AssessmentEntity {
  const assessment = assessmentsTable.get(assessmentId);
  if (!assessment) throw new Error('ASSESSMENT_NOT_FOUND');

  assessment.admissionDeadline = admissionDeadline || null;
  assessment.updatedAt = new Date().toISOString();
  assessmentsTable.set(assessmentId, assessment);

  recordAuditLog({
    assessmentId,
    assessmentType: assessment.assessmentType,
    action: 'ADMISSION_DEADLINE_UPDATED',
    actorId: actor.id,
    actorName: actor.name,
    actorRole: 'admin',
    targetStudentIds: [],
    detail: admissionDeadline
      ? `Updated admission deadline to ${admissionDeadline}.`
      : 'Cleared admission closing deadline.',
  });

  return assessment;
}

export function isAdmissionClosed(assessment: AssessmentEntity): boolean {
  if (!assessment.admissionDeadline) return false;
  const deadlineMs = new Date(assessment.admissionDeadline).getTime();
  return !Number.isNaN(deadlineMs) && Date.now() > deadlineMs;
}

export function recordAuditLog(
  entry: Omit<ParticipantAuditLogEntry, 'id' | 'timestamp'>
): void {
  auditLogsTable.unshift({
    ...entry,
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    timestamp: new Date().toISOString(),
  });
}

export function getAuditLogsForAssessment(assessmentId: string): ParticipantAuditLogEntry[] {
  return auditLogsTable.filter((entry) => entry.assessmentId === assessmentId);
}

export function getParticipantRecord(
  assessmentId: string,
  studentId: string
): AssessmentParticipantEntity | undefined {
  return assessmentParticipantsTable.get(participantKey(assessmentId, studentId));
}

export function getParticipantRecords(assessmentId: string): AssessmentParticipantEntity[] {
  return Array.from(assessmentParticipantsTable.values()).filter(
    (p) => p.assessmentId === assessmentId
  );
}

export function getStudentAdmissionStatus(
  assessmentId: string,
  studentId: string
): AdmissionStatus {
  const rec = assessmentParticipantsTable.get(participantKey(assessmentId, studentId));
  return rec?.admissionStatus ?? 'not_admitted';
}

export function isStudentAdmitted(assessmentId: string, studentId: string): boolean {
  return getStudentAdmissionStatus(assessmentId, studentId) === 'admitted';
}

export function admitStudents(
  assessmentId: string,
  studentIds: string[],
  actor: { id: string; name: string },
  options: { overrideDeadline?: boolean; overrideReason?: string; isAdmitAll?: boolean } = {}
): { admitted: string[]; alreadyAdmitted: string[]; usedOverride: boolean } {
  const assessment = assessmentsTable.get(assessmentId);
  if (!assessment) throw new Error('ASSESSMENT_NOT_FOUND');

  const closed = isAdmissionClosed(assessment);
  if (closed && !options.overrideDeadline) {
    throw new Error('ADMISSION_CLOSED');
  }
  if (closed && options.overrideDeadline && (!options.overrideReason || options.overrideReason.trim().length < 4)) {
    throw new Error('OVERRIDE_REASON_REQUIRED');
  }

  const now = new Date().toISOString();
  const admitted: string[] = [];
  const alreadyAdmitted: string[] = [];

  for (const rawId of studentIds) {
    const user = usersTable.get(rawId);
    if (!user || user.role !== 'student') continue;
    const key = participantKey(assessmentId, user.id);
    const existing = assessmentParticipantsTable.get(key);

    if (existing?.admissionStatus === 'admitted') {
      alreadyAdmitted.push(user.id);
      continue;
    }

    assessmentParticipantsTable.set(key, {
      id: existing?.id ?? `part-${crypto.randomUUID().slice(0, 8)}`,
      assessmentId,
      studentId: user.id,
      admissionStatus: 'admitted',
      admittedBy: actor.id,
      admittedAt: now,
      revokedAt: null,
    });
    admitted.push(user.id);
  }

  if (closed && options.overrideDeadline && admitted.length > 0) {
    recordAuditLog({
      assessmentId,
      assessmentType: assessment.assessmentType,
      action: 'ADMISSION_DEADLINE_OVERRIDDEN',
      actorId: actor.id,
      actorName: actor.name,
      actorRole: 'admin',
      targetStudentIds: admitted,
      detail: `Overrode closed admission deadline to admit ${admitted.length} student(s). Reason: ${options.overrideReason!.trim()}`,
    });
  } else if (admitted.length > 0) {
    recordAuditLog({
      assessmentId,
      assessmentType: assessment.assessmentType,
      action: options.isAdmitAll ? 'ALL_STUDENTS_ADMITTED' : 'STUDENT_ADMITTED',
      actorId: actor.id,
      actorName: actor.name,
      actorRole: 'admin',
      targetStudentIds: admitted,
      detail: options.isAdmitAll
        ? `Manually admitted all remaining registered students (${admitted.length}) to "${assessment.title}".`
        : `Manually admitted ${admitted.length} student${admitted.length === 1 ? '' : 's'} to "${assessment.title}".`,
    });
  }

  return { admitted, alreadyAdmitted, usedOverride: closed && Boolean(options.overrideDeadline) };
}

export function revokeAdmission(
  assessmentId: string,
  studentId: string,
  actor: { id: string; name: string },
  options: { reason?: string; overrideStarted?: boolean } = {}
): AssessmentParticipantEntity {
  const assessment = assessmentsTable.get(assessmentId);
  if (!assessment) throw new Error('ASSESSMENT_NOT_FOUND');

  const student = usersTable.get(studentId);
  if (!student || student.role !== 'student') throw new Error('STUDENT_NOT_FOUND');

  const submission = assessmentSubmissionsTable.get(participantKey(assessmentId, studentId));
  if (submission?.status === 'submitted') {
    throw new Error('ALREADY_SUBMITTED');
  }

  const startMs = new Date(assessment.startDate).getTime();
  const hasStarted = !Number.isNaN(startMs) && Date.now() >= startMs;
  if (hasStarted && !options.overrideStarted) {
    throw new Error('ASSESSMENT_ALREADY_STARTED');
  }

  const key = participantKey(assessmentId, studentId);
  const existing = assessmentParticipantsTable.get(key);
  const now = new Date().toISOString();

  const updated: AssessmentParticipantEntity = {
    id: existing?.id ?? `part-${crypto.randomUUID().slice(0, 8)}`,
    assessmentId,
    studentId,
    admissionStatus: 'revoked',
    admittedBy: existing?.admittedBy ?? actor.id,
    admittedAt: existing?.admittedAt ?? null,
    revokedAt: now,
  };
  assessmentParticipantsTable.set(key, updated);

  recordAuditLog({
    assessmentId,
    assessmentType: assessment.assessmentType,
    action: 'STUDENT_REVOKED',
    actorId: actor.id,
    actorName: actor.name,
    actorRole: 'admin',
    targetStudentIds: [studentId],
    detail: `Revoked admission for ${student.name} (${student.studentId ?? student.id})${
      options.reason ? `. Reason: ${options.reason.trim()}` : '.'
    }`,
  });

  return updated;
}

// Legacy compatibility helpers (mapped onto explicit manual admission records)
export function addParticipants(
  assessmentId: string,
  studentIds: string[],
  actor: { id: string; name: string }
) {
  const result = admitStudents(assessmentId, studentIds, actor, {
    overrideDeadline: true,
    overrideReason: 'Direct participant list synchronization',
  });
  return { added: result.admitted, duplicatesSkipped: result.alreadyAdmitted };
}

export function removeParticipant(
  assessmentId: string,
  studentId: string,
  actor: { id: string; name: string }
): boolean {
  try {
    revokeAdmission(assessmentId, studentId, actor, { overrideStarted: true });
    return true;
  } catch {
    return false;
  }
}

export function replaceParticipants(
  assessmentId: string,
  nextStudentIds: string[],
  _allowAllStudents: boolean,
  actor: { id: string; name: string }
) {
  const validNext = Array.from(
    new Set(
      nextStudentIds.filter((id) => {
        const u = usersTable.get(id);
        return Boolean(u && u.role === 'student');
      })
    )
  );
  const currentAdmitted = getParticipantRecords(assessmentId)
    .filter((r) => r.admissionStatus === 'admitted')
    .map((r) => r.studentId);

  const currentSet = new Set(currentAdmitted);
  const nextSet = new Set(validNext);

  const toAdd = validNext.filter((id) => !currentSet.has(id));
  const toRevoke = currentAdmitted.filter((id) => !nextSet.has(id));

  if (toAdd.length > 0) {
    admitStudents(assessmentId, toAdd, actor, {
      overrideDeadline: true,
      overrideReason: 'Updated participant roster from assessment editor',
    });
  }
  for (const id of toRevoke) {
    try {
      revokeAdmission(assessmentId, id, actor, { overrideStarted: true });
    } catch {
      // Skip students who already submitted
    }
  }
  return { added: toAdd, removed: toRevoke };
}

export function getEffectiveParticipationStatus(
  assessment: AssessmentEntity,
  submission: AssessmentSubmissionEntity | undefined,
  admissionStatus: AdmissionStatus
): ParticipationStatus {
  if (submission?.status === 'submitted') return 'submitted';
  if (submission?.status === 'in_progress') return 'in_progress';
  const endMs = new Date(assessment.endDate).getTime();
  if (admissionStatus === 'admitted' && !Number.isNaN(endMs) && Date.now() > endMs) {
    return 'absent';
  }
  return 'not_started';
}

/**
 * Full admin admission + live monitoring payload containing ALL registered students.
 */
export function getParticipantsDetailed(assessmentId: string) {
  const assessment = assessmentsTable.get(assessmentId);
  if (!assessment) return null;

  const allStudents = listStudents();
  const admissionClosed = isAdmissionClosed(assessment);
  const startMs = new Date(assessment.startDate).getTime();
  const assessmentStarted = !Number.isNaN(startMs) && Date.now() >= startMs;

  const allRows = allStudents.map((student) => {
    const rec = assessmentParticipantsTable.get(participantKey(assessmentId, student.id));
    const admissionStatus: AdmissionStatus = rec?.admissionStatus ?? 'not_admitted';
    const submission = assessmentSubmissionsTable.get(participantKey(assessmentId, student.id));
    const participationStatus = getEffectiveParticipationStatus(
      assessment,
      submission,
      admissionStatus
    );
    const admittedByUser = rec?.admittedBy ? usersTable.get(rec.admittedBy) : undefined;

    return {
      studentId: student.id,
      studentName: student.name,
      rollNumber: student.studentId ?? student.id,
      email: student.email,
      department: student.department,
      batch: student.batch ?? '',
      admissionStatus,
      admittedBy: admittedByUser?.name ?? rec?.admittedBy ?? null,
      admittedAt: rec?.admittedAt ?? null,
      revokedAt: rec?.revokedAt ?? null,
      assignmentStatus:
        admissionStatus === 'admitted'
          ? 'Admitted'
          : admissionStatus === 'revoked'
            ? 'Revoked'
            : 'Not Admitted',
      assignedAt: rec?.admittedAt ?? '',
      participationStatus,
      startedAt: submission?.startedAt ?? null,
      submittedAt: submission?.submittedAt ?? null,
      score: submission?.score ?? null,
      maxScore: submission?.maxScore ?? null,
    };
  });

  const totalAdmitted = allRows.filter((r) => r.admissionStatus === 'admitted').length;
  const totalNotAdmitted = allRows.filter((r) => r.admissionStatus === 'not_admitted').length;
  const totalRevoked = allRows.filter((r) => r.admissionStatus === 'revoked').length;
  const totalStarted = allRows.filter(
    (r) => r.participationStatus === 'in_progress' || r.participationStatus === 'submitted'
  ).length;
  const totalSubmitted = allRows.filter((r) => r.participationStatus === 'submitted').length;
  const totalAbsent = allRows.filter((r) => r.participationStatus === 'absent').length;
  const totalNotStarted = allRows.filter(
    (r) => r.admissionStatus === 'admitted' && r.participationStatus === 'not_started'
  ).length;

  const summary = {
    // Live admission monitoring counters
    totalRegistered: allStudents.length,
    totalAdmitted,
    totalNotAdmitted,
    totalRevoked,
    totalStarted,
    totalSubmitted,
    totalAbsent,
    // Legacy compatibility keys
    totalAssigned: totalAdmitted,
    notStarted: totalNotStarted,
    inProgress: totalStarted - totalSubmitted,
    submitted: totalSubmitted,
    absent: totalAbsent,
  };

  return {
    assessment,
    admissionClosed,
    assessmentStarted,
    summary,
    // All registered students for the Student Admission table
    students: allRows,
    // Legacy field kept as admitted + revoked subset for backwards compatibility
    participants: allRows.filter((r) => r.admissionStatus !== 'not_admitted'),
    auditLogs: getAuditLogsForAssessment(assessmentId),
  };
}

/**
 * Core server-side student access validation applied identically across
 * MCQ, Coding, and Project assessments.
 * Validates:
 * 1. Authenticated (enforced by requireAuth/requireStudent middleware)
 * 2. Assessment is published
 * 3. Student is manually admitted by admin (not_admitted or revoked are blocked!)
 * 4. Current time is within scheduled window
 * 5. Student has not already submitted
 */
export function validateStudentAssessmentAccess(
  assessmentId: string,
  studentId: string,
  options: { logDenied?: boolean } = {}
): StudentAccessCheckResult {
  const assessment = assessmentsTable.get(assessmentId);
  const student = usersTable.get(studentId);

  if (!assessment) {
    return {
      allowed: false,
      code: 'NOT_FOUND',
      admissionStatus: 'not_admitted',
      message:
        'Access Denied. You are not authorized to attend this assessment. Please contact your administrator.',
    };
  }

  const admissionStatus = getStudentAdmissionStatus(assessmentId, studentId);

  if (assessment.status !== 'Published' && assessment.status !== 'Scheduled') {
    if (options.logDenied && student) {
      recordAuditLog({
        assessmentId,
        assessmentType: assessment.assessmentType,
        action: 'UNAUTHORIZED_ACCESS_BLOCKED',
        actorId: student.id,
        actorName: student.name,
        actorRole: 'student',
        targetStudentIds: [student.id],
        detail: `Blocked access attempt to unpublished assessment "${assessment.title}".`,
      });
    }
    return {
      allowed: false,
      code: 'UNPUBLISHED',
      admissionStatus,
      message:
        'Access Denied. You are not authorized to attend this assessment. Please contact your administrator.',
      assessment,
    };
  }

  if (admissionStatus === 'revoked') {
    if (options.logDenied && student) {
      recordAuditLog({
        assessmentId,
        assessmentType: assessment.assessmentType,
        action: 'UNAUTHORIZED_ACCESS_BLOCKED',
        actorId: student.id,
        actorName: student.name,
        actorRole: 'student',
        targetStudentIds: [student.id],
        detail: `Blocked student ${student.name} (${student.studentId ?? student.id}) with revoked admission from "${assessment.title}".`,
      });
    }
    return {
      allowed: false,
      code: 'REVOKED',
      admissionStatus,
      message: ADMISSION_DASHBOARD_MESSAGES.revoked,
      assessment,
    };
  }

  if (admissionStatus !== 'admitted') {
    if (options.logDenied && student) {
      recordAuditLog({
        assessmentId,
        assessmentType: assessment.assessmentType,
        action: 'UNAUTHORIZED_ACCESS_BLOCKED',
        actorId: student.id,
        actorName: student.name,
        actorRole: 'student',
        targetStudentIds: [student.id],
        detail: `Blocked unadmitted student ${student.name} (${student.studentId ?? student.id}) from starting "${assessment.title}".`,
      });
    }
    return {
      allowed: false,
      code: 'NOT_ADMITTED',
      admissionStatus,
      message: ADMISSION_DENIAL_MESSAGE,
      assessment,
    };
  }

  const submission = assessmentSubmissionsTable.get(participantKey(assessmentId, studentId)) ?? null;
  if (submission?.status === 'submitted') {
    return {
      allowed: false,
      code: 'ALREADY_SUBMITTED',
      admissionStatus,
      message: 'You have already submitted this assessment.',
      assessment,
      submission,
    };
  }

  const nowMs = Date.now();
  const startMs = new Date(assessment.startDate).getTime();
  const endMs = new Date(assessment.endDate).getTime();

  if (!Number.isNaN(startMs) && nowMs < startMs) {
    return {
      allowed: false,
      code: 'NOT_STARTED',
      admissionStatus,
      message: 'This assessment has not started yet.',
      assessment,
      submission,
    };
  }

  if (!Number.isNaN(endMs) && nowMs > endMs) {
    return {
      allowed: false,
      code: 'EXPIRED',
      admissionStatus,
      message: 'The assessment time has expired.',
      assessment,
      submission,
    };
  }

  return {
    allowed: true,
    code: 'ALLOWED',
    admissionStatus,
    message: ADMISSION_DASHBOARD_MESSAGES.admitted,
    assessment,
    submission,
  };
}

export function markAssessmentStarted(
  assessmentId: string,
  studentId: string
): AssessmentSubmissionEntity {
  const key = participantKey(assessmentId, studentId);
  const existing = assessmentSubmissionsTable.get(key);
  if (existing) return existing;

  const created: AssessmentSubmissionEntity = {
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    assessmentId,
    studentId,
    status: 'in_progress',
    startedAt: new Date().toISOString(),
    submittedAt: null,
    score: null,
    maxScore: null,
  };
  assessmentSubmissionsTable.set(key, created);
  return created;
}

export function markAssessmentSubmitted(
  assessmentId: string,
  studentId: string,
  score: number | null = null,
  maxScore: number | null = null
): AssessmentSubmissionEntity {
  const key = participantKey(assessmentId, studentId);
  const existing = assessmentSubmissionsTable.get(key);
  const now = new Date().toISOString();
  const updated: AssessmentSubmissionEntity = {
    id: existing?.id ?? `sub-${crypto.randomUUID().slice(0, 8)}`,
    assessmentId,
    studentId,
    status: 'submitted',
    startedAt: existing?.startedAt ?? now,
    submittedAt: now,
    score,
    maxScore,
  };
  assessmentSubmissionsTable.set(key, updated);
  return updated;
}

/**
 * Returns ALL PUBLISHED assessments so every registered student can see
 * name, type, date, time, duration, instructions, and their personal admission status.
 * NEVER returns assessment questions or hidden test cases.
 */
export function listPublishedAssessmentsForStudent(
  studentId: string,
  type?: ManagedAssessmentType
) {
  const all = listAssessments(type).filter(
    (a) => a.status === 'Published' || a.status === 'Scheduled'
  );

  return all.map((assessment) => {
    const admissionStatus = getStudentAdmissionStatus(assessment.id, studentId);
    const check = validateStudentAssessmentAccess(assessment.id, studentId, {
      logDenied: false,
    });
    const submission =
      assessmentSubmissionsTable.get(participantKey(assessment.id, studentId)) ?? null;

    return {
      ...assessment,
      admissionStatus,
      admissionMessage: ADMISSION_DASHBOARD_MESSAGES[admissionStatus],
      access: {
        allowed: check.allowed,
        code: check.code,
        message: check.message,
      },
      participationStatus: getEffectiveParticipationStatus(
        assessment,
        submission ?? undefined,
        admissionStatus
      ),
      startedAt: submission?.startedAt ?? null,
      submittedAt: submission?.submittedAt ?? null,
    };
  });
}

// Keep alias exported for compatibility
export const listAssignedAssessmentsForStudent = listPublishedAssessmentsForStudent;
