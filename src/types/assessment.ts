export enum AssessmentType {
  EXAM = 'Exam',
  QUIZ = 'Quiz',
  ASSIGNMENT = 'Assignment',
  PROJECT = 'Project',
  LAB = 'Lab',
}

export enum AssessmentStatus {
  PUBLISHED = 'Published',
  DRAFT = 'Draft',
  SCHEDULED = 'Scheduled',
  CLOSED = 'Closed',
}

export enum SubmissionStatus {
  GRADED = 'Graded',
  PENDING = 'Pending Review',
  LATE = 'Late',
  NOT_SUBMITTED = 'Not Submitted',
  IN_PROGRESS = 'In Progress',
}

export interface Course {
  id: string;
  code: string;
  name: string;
  instructor: string;
  term: string;
  enrolledCount: number;
  averageScore: number;
}

export interface RubricCriterion {
  id: string;
  label: string;
  weight: number;
  maxPoints: number;
}

export interface Assessment {
  id: string;
  code: string;
  title: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  type: AssessmentType;
  status: AssessmentStatus;
  dueDate: string;
  durationMinutes?: number;
  totalPoints: number;
  weightPercent: number;
  submissionsCount: number;
  totalStudents: number;
  averageScore?: number;
  instructions: string;
  rubric?: RubricCriterion[];
}

export interface Submission {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  courseCode: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentAvatar?: string;
  submittedAt: string | null;
  status: SubmissionStatus;
  score: number | null;
  maxScore: number;
  feedback: string;
  reviewer?: string;
  attempt: number;
}

export interface TrendPoint {
  month: string;
  cohortAvg: number;
  passRate: number;
  submissions: number;
}

export interface DistributionBucket {
  range: string;
  count: number;
}

export interface SubjectMetric {
  courseCode: string;
  courseName: string;
  average: number;
  target: number;
  completionRate: number;
}
