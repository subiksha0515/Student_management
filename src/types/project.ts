export enum ProjectStatus {
  NOT_STARTED = 'Not Started',
  IN_PROGRESS = 'In Progress',
  SUBMITTED = 'Submitted',
  UNDER_REVIEW = 'Under Review',
  EVALUATED = 'Evaluated',
  RESUBMISSION_REQUIRED = 'Resubmission Required',
}

export type ProjectAssignmentMode = 'students' | 'teams';

export interface ProjectTeam {
  id: string;
  name: string;
  memberIds: string[];
}

export interface ProjectUploadedFile {
  id: string;
  name: string;
  sizeBytes: number;
  mimeType: string;
  uploadedAt: string;
}

export interface ProjectAssignment {
  id: string;
  code: string;
  title: string;
  subject: string;
  description: string;
  requirements: string[];
  deadline: string; // YYYY-MM-DDTHH:mm
  maxMarks: number;
  assignmentMode: ProjectAssignmentMode;
  assignedStudentIds: string[];
  assignedTeamIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSubmission {
  id: string;
  projectId: string;
  assigneeType: 'student' | 'team';
  assigneeId: string;
  assigneeName: string;
  submittedByStudentId: string | null;
  status: ProjectStatus;
  repositoryUrl: string;
  projectSummary: string;
  files: ProjectUploadedFile[];
  submittedAt: string | null;
  marksAwarded: number | null;
  feedback: string;
  reviewedAt: string | null;
  updatedAt: string;
}
