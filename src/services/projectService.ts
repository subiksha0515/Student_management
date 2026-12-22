import {
  INITIAL_PROJECT_ASSIGNMENTS,
  INITIAL_PROJECT_SUBMISSIONS,
  MOCK_PROJECT_TEAMS,
} from '@/src/data/mockProjects';
import {
  ProjectStatus,
  type ProjectAssignment,
  type ProjectSubmission,
  type ProjectTeam,
  type ProjectUploadedFile,
  type User,
} from '@/src/types';
import { studentService } from './portalDataService';

const PROJECTS_KEY = 'meridian_project_assignments_v1';
const SUBMISSIONS_KEY = 'meridian_project_submissions_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export type SaveProjectPayload = Omit<
  ProjectAssignment,
  'id' | 'code' | 'createdAt' | 'updatedAt'
>;

export interface StudentProjectEntry {
  project: ProjectAssignment;
  assigneeType: 'student' | 'team';
  assigneeId: string;
  assigneeName: string;
  submission: ProjectSubmission | null;
  status: ProjectStatus;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isValidHttpUrl(value: string): boolean {
  if (!value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const projectService = {
  getTeams(): ProjectTeam[] {
    return MOCK_PROJECT_TEAMS;
  },

  getTeamById(teamId: string): ProjectTeam | undefined {
    return MOCK_PROJECT_TEAMS.find((t) => t.id === teamId);
  },

  getTeamMemberNames(team: ProjectTeam): string[] {
    const students = studentService.getStudents();
    return team.memberIds.map(
      (id) => students.find((s) => s.id === id)?.name ?? id
    );
  },

  getProjects(): ProjectAssignment[] {
    return readStorage<ProjectAssignment[]>(
      PROJECTS_KEY,
      INITIAL_PROJECT_ASSIGNMENTS
    ).sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
  },

  getProjectById(id: string): ProjectAssignment | undefined {
    return this.getProjects().find((p) => p.id === id);
  },

  saveProject(
    payload: SaveProjectPayload,
    existingId?: string
  ): ProjectAssignment {
    const current = readStorage<ProjectAssignment[]>(
      PROJECTS_KEY,
      INITIAL_PROJECT_ASSIGNMENTS
    );
    const now = new Date().toISOString();

    if (existingId) {
      let updatedItem: ProjectAssignment | undefined;
      const next = current.map((item) => {
        if (item.id === existingId) {
          updatedItem = { ...item, ...payload, updatedAt: now };
          return updatedItem;
        }
        return item;
      });
      if (updatedItem) {
        writeStorage(PROJECTS_KEY, next);
        return updatedItem;
      }
    }

    const created: ProjectAssignment = {
      ...payload,
      id: `prj-${Date.now()}`,
      code: `PRJ-${4101 + current.length}`,
      createdAt: now,
      updatedAt: now,
    };
    writeStorage(PROJECTS_KEY, [created, ...current]);
    return created;
  },

  deleteProject(id: string): void {
    const current = readStorage<ProjectAssignment[]>(
      PROJECTS_KEY,
      INITIAL_PROJECT_ASSIGNMENTS
    );
    writeStorage(
      PROJECTS_KEY,
      current.filter((item) => item.id !== id)
    );
    const submissions = readStorage<ProjectSubmission[]>(
      SUBMISSIONS_KEY,
      INITIAL_PROJECT_SUBMISSIONS
    );
    writeStorage(
      SUBMISSIONS_KEY,
      submissions.filter((sub) => sub.projectId !== id)
    );
  },

  getSubmissions(): ProjectSubmission[] {
    return readStorage<ProjectSubmission[]>(
      SUBMISSIONS_KEY,
      INITIAL_PROJECT_SUBMISSIONS
    ).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  },

  getSubmissionsForProject(projectId: string): ProjectSubmission[] {
    return this.getSubmissions().filter((s) => s.projectId === projectId);
  },

  /** Returns all projects assigned to a student directly or through one of their teams. */
  getAssignedProjectsForStudent(student: User | null | undefined): StudentProjectEntry[] {
    if (!student) return [];
    const studentTeams = MOCK_PROJECT_TEAMS.filter((team) =>
      team.memberIds.includes(student.id)
    );
    const studentTeamIds = new Set(studentTeams.map((t) => t.id));
    const allSubmissions = this.getSubmissions();

    const entries: StudentProjectEntry[] = [];

    this.getProjects().forEach((project) => {
      if (project.assignmentMode === 'teams') {
        const matchedTeam = studentTeams.find((team) =>
          project.assignedTeamIds.includes(team.id) && studentTeamIds.has(team.id)
        );
        if (!matchedTeam) return;
        const submission =
          allSubmissions.find(
            (s) =>
              s.projectId === project.id &&
              s.assigneeType === 'team' &&
              s.assigneeId === matchedTeam.id
          ) ?? null;

        entries.push({
          project,
          assigneeType: 'team',
          assigneeId: matchedTeam.id,
          assigneeName: matchedTeam.name,
          submission,
          status: submission?.status ?? ProjectStatus.NOT_STARTED,
        });
      } else {
        if (!project.assignedStudentIds.includes(student.id)) return;
        const submission =
          allSubmissions.find(
            (s) =>
              s.projectId === project.id &&
              s.assigneeType === 'student' &&
              s.assigneeId === student.id
          ) ?? null;

        entries.push({
          project,
          assigneeType: 'student',
          assigneeId: student.id,
          assigneeName: student.name,
          submission,
          status: submission?.status ?? ProjectStatus.NOT_STARTED,
        });
      }
    });

    return entries;
  },

  /** Saves student draft (In Progress) or formal submission (Submitted). */
  saveStudentSubmission(input: {
    projectId: string;
    assigneeType: 'student' | 'team';
    assigneeId: string;
    assigneeName: string;
    studentId: string;
    repositoryUrl: string;
    projectSummary: string;
    files: ProjectUploadedFile[];
    submitNow: boolean;
  }): ProjectSubmission {
    const all = readStorage<ProjectSubmission[]>(
      SUBMISSIONS_KEY,
      INITIAL_PROJECT_SUBMISSIONS
    );
    const now = new Date().toISOString();
    const existing = all.find(
      (s) =>
        s.projectId === input.projectId &&
        s.assigneeType === input.assigneeType &&
        s.assigneeId === input.assigneeId
    );

    const nextStatus = input.submitNow
      ? ProjectStatus.SUBMITTED
      : existing?.status === ProjectStatus.RESUBMISSION_REQUIRED
        ? ProjectStatus.RESUBMISSION_REQUIRED
        : ProjectStatus.IN_PROGRESS;

    if (existing) {
      const updatedRecord: ProjectSubmission = {
        ...existing,
        submittedByStudentId: input.studentId,
        repositoryUrl: input.repositoryUrl.trim(),
        projectSummary: input.projectSummary.trim(),
        files: input.files,
        status: nextStatus,
        submittedAt: input.submitNow ? now : existing.submittedAt,
        updatedAt: now,
      };
      writeStorage(
        SUBMISSIONS_KEY,
        all.map((s) => (s.id === existing.id ? updatedRecord : s))
      );
      return updatedRecord;
    }

    const created: ProjectSubmission = {
      id: `psub-${Date.now()}`,
      projectId: input.projectId,
      assigneeType: input.assigneeType,
      assigneeId: input.assigneeId,
      assigneeName: input.assigneeName,
      submittedByStudentId: input.studentId,
      status: nextStatus,
      repositoryUrl: input.repositoryUrl.trim(),
      projectSummary: input.projectSummary.trim(),
      files: input.files,
      submittedAt: input.submitNow ? now : null,
      marksAwarded: null,
      feedback: '',
      reviewedAt: null,
      updatedAt: now,
    };
    writeStorage(SUBMISSIONS_KEY, [created, ...all]);
    return created;
  },

  /** Admin review: update status, award marks, and save feedback. */
  reviewSubmission(input: {
    submissionId: string;
    status: ProjectStatus;
    marksAwarded: number | null;
    feedback: string;
  }): ProjectSubmission | undefined {
    const all = readStorage<ProjectSubmission[]>(
      SUBMISSIONS_KEY,
      INITIAL_PROJECT_SUBMISSIONS
    );
    const now = new Date().toISOString();
    let saved: ProjectSubmission | undefined;
    const updated = all.map((s) => {
      if (s.id === input.submissionId) {
        saved = {
          ...s,
          status: input.status,
          marksAwarded: input.marksAwarded,
          feedback: input.feedback.trim(),
          reviewedAt: now,
          updatedAt: now,
        };
        return saved;
      }
      return s;
    });
    writeStorage(SUBMISSIONS_KEY, updated);
    return saved;
  },
};
