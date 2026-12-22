export enum ScheduleStatus {
  UPCOMING = 'Upcoming',
  ACTIVE = 'Active',
  COMPLETED = 'Completed',
  DRAFT = 'Draft',
}

export enum ScheduleAssessmentType {
  MCQ = 'MCQ',
  CODING = 'Coding',
  PROJECT = 'Project',
  LAB = 'Lab',
  VIVA = 'Viva',
}

export interface LateSubmissionSettings {
  allowed: boolean;
  gracePeriodMinutes: number;
  penaltyPercent: number;
  maxLateHours: number;
}

export interface AssessmentSchedule {
  id: string;
  code: string;
  title: string;
  subject: string;
  assessmentType: ScheduleAssessmentType;
  status: ScheduleStatus;
  startDate: string; // YYYY-MM-DDTHH:mm
  endDate: string; // YYYY-MM-DDTHH:mm
  durationMinutes: number;
  attemptLimit: number; // 0 = unlimited
  totalMarks: number;
  instructions: string;
  assignedStudentIds: string[];
  assignedBatches: string[];
  lateSubmission: LateSubmissionSettings;
  createdAt: string;
  updatedAt: string;
}
