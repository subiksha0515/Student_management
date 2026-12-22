import type { User } from '@/src/types';

export type ManagedAssessmentType = 'MCQ' | 'Coding' | 'Project';
export type ManagedAssessmentStatus = 'Draft' | 'Published' | 'Scheduled' | 'Closed';
export type AdmissionStatus = 'not_admitted' | 'admitted' | 'revoked';
export type ParticipationStatus = 'not_started' | 'in_progress' | 'submitted' | 'absent';

export type AccessDenialCode =
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'UNPUBLISHED'
  | 'NOT_ADMITTED'
  | 'REVOKED'
  | 'NOT_ASSIGNED'
  | 'NOT_STARTED'
  | 'EXPIRED'
  | 'ALREADY_SUBMITTED';

export const ADMISSION_MESSAGES: Record<AdmissionStatus, string> = {
  not_admitted:
    'Assessment published. Waiting for admin admission. You cannot start the assessment until the admin admits you.',
  admitted:
    'You have been admitted to this assessment. You can attend it during the scheduled time.',
  revoked: 'Your admission has been revoked. Please contact the administrator.',
};

export interface ParticipantSummaryCounts {
  totalRegistered: number;
  totalAdmitted: number;
  totalNotAdmitted: number;
  totalRevoked: number;
  totalStarted: number;
  totalSubmitted: number;
  totalAbsent: number;
  // Backward-compatible aliases
  totalAssigned: number;
  notStarted: number;
  inProgress: number;
  submitted: number;
  absent: number;
}

export interface ManagedAssessmentRecord {
  id: string;
  code: string;
  title: string;
  subject: string;
  instructions: string;
  assessmentType: ManagedAssessmentType;
  status: ManagedAssessmentStatus;
  startDate: string;
  endDate: string;
  admissionDeadline: string | null;
  durationMinutes: number;
  allowAllStudents: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ParticipantRow {
  studentId: string;
  studentName: string;
  rollNumber: string;
  email: string;
  department: string;
  batch: string;
  admissionStatus: AdmissionStatus;
  admittedBy: string | null;
  admittedAt: string | null;
  revokedAt: string | null;
  // Backward-compatible aliases
  assignmentStatus: string;
  assignedAt: string;
  participationStatus: ParticipationStatus;
  startedAt: string | null;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
}

export interface AuditLogEntry {
  id: string;
  assessmentId: string;
  assessmentType: ManagedAssessmentType;
  action:
    | 'STUDENT_ADMITTED'
    | 'STUDENT_REVOKED'
    | 'ALL_STUDENTS_ADMITTED'
    | 'ADMISSION_DEADLINE_UPDATED'
    | 'ADMISSION_DEADLINE_OVERRIDDEN'
    | 'PARTICIPANT_ADDED'
    | 'PARTICIPANT_REMOVED'
    | 'ALL_STUDENTS_TOGGLED'
    | 'ASSESSMENT_PUBLISHED'
    | 'ASSESSMENT_SAVED_DRAFT'
    | 'UNAUTHORIZED_ACCESS_BLOCKED';
  actorId: string;
  actorName: string;
  actorRole: 'admin' | 'student';
  targetStudentIds: string[];
  detail: string;
  timestamp: string;
}

export interface AssessmentParticipantsPayload {
  assessment: ManagedAssessmentRecord;
  admissionClosed: boolean;
  assessmentStarted: boolean;
  summary: ParticipantSummaryCounts;
  students: ParticipantRow[];
  participants: ParticipantRow[];
  auditLogs: AuditLogEntry[];
}

export interface StudentAccessResponse {
  allowed: boolean;
  code: 'ALLOWED' | AccessDenialCode | 'SUBMITTED';
  admissionStatus?: AdmissionStatus;
  message: string;
  assessment?: ManagedAssessmentRecord;
}

export interface StudentAdmissionCheckResponse {
  assessmentId: string;
  admissionStatus: AdmissionStatus;
  admissionMessage: string;
  admittedAt: string | null;
  revokedAt: string | null;
  access: {
    allowed: boolean;
    code: 'ALLOWED' | AccessDenialCode;
    message: string;
  };
}

export interface StudentAssignedAssessment extends ManagedAssessmentRecord {
  admissionStatus: AdmissionStatus;
  admissionMessage: string;
  admittedAt: string | null;
  revokedAt: string | null;
  access: {
    allowed: boolean;
    code: 'ALLOWED' | AccessDenialCode;
    message: string;
  };
  participationStatus: ParticipationStatus;
  startedAt: string | null;
  submittedAt: string | null;
}

export interface AdmitOptions {
  overrideDeadline?: boolean;
  overrideReason?: string;
}

export interface RevokeOptions {
  reason?: string;
  overrideStarted?: boolean;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * In-memory Bearer token store — never written to localStorage or sessionStorage.
 */
let activeBearerToken: string | null = null;

export function setAuthToken(token: string | null): void {
  activeBearerToken = token;
}

export function getAuthToken(): string | null {
  return activeBearerToken;
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: T }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string> | undefined) ?? {}),
  };
  if (activeBearerToken) {
    headers.Authorization = `Bearer ${activeBearerToken}`;
  }
  const response = await fetch(path, {
    ...options,
    headers,
  });
  let data: unknown = {};
  if (response.status !== 204) {
    try {
      data = await response.json();
    } catch {
      data = {};
    }
  }
  return { ok: response.ok, status: response.status, data: data as T };
}

export const participantAuthService = {
  // ---------------- Auth API ----------------
  async loginAdmin(email: string, password: string): Promise<{ user: User; token: string }> {
    const res = await requestJson<{ user?: User; token?: string; message?: string }>(
      '/api/auth/admin/login',
      { method: 'POST', body: JSON.stringify({ email, password }) }
    );
    if (!res.ok || !res.data.user || !res.data.token) {
      throw new Error(res.data.message || 'Invalid administrator credentials.');
    }
    setAuthToken(res.data.token);
    return { user: res.data.user, token: res.data.token };
  },

  async loginStudent(identifier: string, password: string): Promise<{ user: User; token: string }> {
    const res = await requestJson<{ user?: User; token?: string; message?: string }>(
      '/api/auth/student/login',
      { method: 'POST', body: JSON.stringify({ identifier, password }) }
    );
    if (!res.ok || !res.data.user || !res.data.token) {
      throw new Error(res.data.message || 'Invalid student credentials.');
    }
    setAuthToken(res.data.token);
    return { user: res.data.user, token: res.data.token };
  },

  async registerStudent(payload: {
    fullName: string;
    email: string;
    department: string;
    password: string;
  }): Promise<{ user: User; token: string }> {
    const res = await requestJson<{ user?: User; token?: string; message?: string }>(
      '/api/auth/student/register',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    if (!res.ok || !res.data.user || !res.data.token) {
      throw new Error(res.data.message || 'Unable to register student account.');
    }
    setAuthToken(res.data.token);
    return { user: res.data.user, token: res.data.token };
  },

  async logout(): Promise<void> {
    if (activeBearerToken) {
      await requestJson('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    }
    setAuthToken(null);
  },

  // ---------------- Admin API ----------------
  async listRegisteredStudents(): Promise<User[]> {
    const res = await requestJson<{ students: User[]; message?: string }>('/api/admin/students');
    if (!res.ok) throw new Error(res.data.message || 'Failed to load registered students.');
    return res.data.students;
  },

  async listAdminAssessments(type?: ManagedAssessmentType) {
    const qs = type ? `?type=${encodeURIComponent(type)}` : '';
    const res = await requestJson<{
      assessments: Array<
        ManagedAssessmentRecord & { admissionClosed?: boolean; summary: ParticipantSummaryCounts }
      >;
      message?: string;
    }>(`/api/admin/assessments${qs}`);
    if (!res.ok) throw new Error(res.data.message || 'Failed to load assessments.');
    return res.data.assessments;
  },

  async getAssessmentParticipants(assessmentId: string): Promise<AssessmentParticipantsPayload> {
    const res = await requestJson<AssessmentParticipantsPayload & { message?: string }>(
      `/api/admin/assessments/${encodeURIComponent(assessmentId)}/admission`
    );
    if (!res.ok) throw new Error(res.data.message || 'Failed to load assessment admission data.');
    return res.data;
  },

  async getAdmissionDetails(assessmentId: string): Promise<AssessmentParticipantsPayload> {
    return this.getAssessmentParticipants(assessmentId);
  },

  async upsertAssessmentWithParticipants(
    assessmentId: string,
    payload: {
      code?: string;
      title: string;
      subject?: string;
      instructions?: string;
      assessmentType: ManagedAssessmentType;
      status: ManagedAssessmentStatus;
      startDate: string;
      endDate: string;
      admissionDeadline?: string | null;
      durationMinutes: number;
      allowAllStudents?: boolean;
      participantStudentIds?: string[];
    }
  ): Promise<AssessmentParticipantsPayload> {
    const res = await requestJson<AssessmentParticipantsPayload & { message?: string }>(
      `/api/admin/assessments/${encodeURIComponent(assessmentId)}`,
      { method: 'PUT', body: JSON.stringify(payload) }
    );
    if (!res.ok) {
      throw new Error(res.data.message || 'Failed to save assessment.');
    }
    return res.data;
  },

  async publishAssessment(
    assessmentId: string,
    allowAllStudents?: boolean
  ): Promise<AssessmentParticipantsPayload> {
    const res = await requestJson<AssessmentParticipantsPayload & { message?: string }>(
      `/api/admin/assessments/${encodeURIComponent(assessmentId)}/publish`,
      {
        method: 'POST',
        body: JSON.stringify(
          allowAllStudents !== undefined ? { allowAllStudents } : {}
        ),
      }
    );
    if (!res.ok) throw new Error(res.data.message || 'Failed to publish assessment.');
    return res.data;
  },

  async updateAdmissionDeadline(
    assessmentId: string,
    admissionDeadline: string | null
  ): Promise<AssessmentParticipantsPayload> {
    const res = await requestJson<AssessmentParticipantsPayload & { message?: string }>(
      `/api/admin/assessments/${encodeURIComponent(assessmentId)}/admission-deadline`,
      {
        method: 'PUT',
        body: JSON.stringify({ admissionDeadline }),
      }
    );
    if (!res.ok) throw new Error(res.data.message || 'Failed to update admission deadline.');
    return res.data;
  },

  async admitStudent(
    assessmentId: string,
    studentId: string,
    options: AdmitOptions = {}
  ): Promise<AssessmentParticipantsPayload> {
    const res = await requestJson<{
      data?: AssessmentParticipantsPayload;
      code?: string;
      message?: string;
    }>(`/api/admin/assessments/${encodeURIComponent(assessmentId)}/admit`, {
      method: 'POST',
      body: JSON.stringify({ studentId, ...options }),
    });
    if (!res.ok || !res.data.data) {
      throw new ApiError(
        res.data.message || 'Failed to admit student.',
        res.status,
        res.data.code || 'ADMIT_FAILED'
      );
    }
    return res.data.data;
  },

  async admitStudentsBulk(
    assessmentId: string,
    studentIds: string[],
    options: AdmitOptions = {}
  ): Promise<AssessmentParticipantsPayload> {
    const res = await requestJson<{
      data?: AssessmentParticipantsPayload;
      code?: string;
      message?: string;
    }>(`/api/admin/assessments/${encodeURIComponent(assessmentId)}/admit-bulk`, {
      method: 'POST',
      body: JSON.stringify({ studentIds, ...options }),
    });
    if (!res.ok || !res.data.data) {
      throw new ApiError(
        res.data.message || 'Failed to admit selected students.',
        res.status,
        res.data.code || 'ADMIT_BULK_FAILED'
      );
    }
    return res.data.data;
  },

  async admitAllStudents(
    assessmentId: string,
    options: AdmitOptions = {}
  ): Promise<AssessmentParticipantsPayload> {
    const res = await requestJson<{
      data?: AssessmentParticipantsPayload;
      code?: string;
      message?: string;
    }>(`/api/admin/assessments/${encodeURIComponent(assessmentId)}/admit-all`, {
      method: 'POST',
      body: JSON.stringify(options),
    });
    if (!res.ok || !res.data.data) {
      throw new ApiError(
        res.data.message || 'Failed to admit all students.',
        res.status,
        res.data.code || 'ADMIT_ALL_FAILED'
      );
    }
    return res.data.data;
  },

  async revokeStudentAdmission(
    assessmentId: string,
    studentId: string,
    options: RevokeOptions = {}
  ): Promise<AssessmentParticipantsPayload> {
    const res = await requestJson<
      AssessmentParticipantsPayload & { code?: string; message?: string }
    >(`/api/admin/assessments/${encodeURIComponent(assessmentId)}/revoke`, {
      method: 'POST',
      body: JSON.stringify({ studentId, ...options }),
    });
    if (!res.ok) {
      throw new ApiError(
        res.data.message || 'Failed to revoke student admission.',
        res.status,
        res.data.code || 'REVOKE_FAILED'
      );
    }
    return res.data;
  },

  async addParticipants(
    assessmentId: string,
    studentIds: string[]
  ): Promise<AssessmentParticipantsPayload> {
    return this.admitStudentsBulk(assessmentId, studentIds);
  },

  async removeParticipant(
    assessmentId: string,
    studentId: string
  ): Promise<AssessmentParticipantsPayload> {
    return this.revokeStudentAdmission(assessmentId, studentId);
  },

  // ---------------- Student API ----------------
  async getStudentAssignedAssessments(
    type?: ManagedAssessmentType
  ): Promise<StudentAssignedAssessment[]> {
    const qs = type ? `?type=${encodeURIComponent(type)}` : '';
    const res = await requestJson<{
      assessments: StudentAssignedAssessment[];
      message?: string;
    }>(`/api/student/assessments${qs}`);
    if (!res.ok) {
      throw new Error(res.data.message || 'Unable to load published assessments.');
    }
    return res.data.assessments;
  },

  async checkStudentAdmission(assessmentId: string): Promise<StudentAdmissionCheckResponse> {
    const res = await requestJson<StudentAdmissionCheckResponse & { message?: string }>(
      `/api/student/assessments/${encodeURIComponent(assessmentId)}/admission`
    );
    if (!res.ok) {
      throw new Error(res.data.message || 'Unable to verify admission status.');
    }
    return res.data;
  },

  async checkStudentAccess(assessmentId: string): Promise<StudentAccessResponse> {
    const res = await requestJson<StudentAccessResponse>(
      `/api/student/assessments/${encodeURIComponent(assessmentId)}/access`
    );
    if (res.status === 401) {
      return {
        allowed: false,
        code: 'UNAUTHENTICATED',
        message: 'Authentication required. Please sign in to continue.',
      };
    }
    return res.data;
  },

  async startStudentAssessment(assessmentId: string): Promise<StudentAccessResponse> {
    const res = await requestJson<StudentAccessResponse>(
      `/api/student/assessments/${encodeURIComponent(assessmentId)}/start`,
      { method: 'POST' }
    );
    return res.data;
  },

  async submitStudentAssessment(
    assessmentId: string,
    score?: number | null,
    maxScore?: number | null
  ): Promise<StudentAccessResponse> {
    const res = await requestJson<StudentAccessResponse>(
      `/api/student/assessments/${encodeURIComponent(assessmentId)}/submit`,
      {
        method: 'POST',
        body: JSON.stringify({ score: score ?? null, maxScore: maxScore ?? null }),
      }
    );
    return res.data;
  },
};
