import { DEMO_ADMIN_USER, DEMO_STUDENT_USER, MOCK_STUDENTS } from '@/src/data/mockUsers';
import { UserRole, type User } from '@/src/types';

export interface AdminLoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface StudentLoginPayload {
  identifier: string;
  password: string;
  rememberMe: boolean;
}

export interface StudentRegisterPayload {
  fullName: string;
  email: string;
  department: string;
  password: string;
}

export interface AuthSession {
  user: User;
  token: string;
  rememberMe: boolean;
}

export class AuthError extends Error {
  code: 'INVALID_CREDENTIALS' | 'ACCOUNT_NOT_FOUND' | 'ROLE_MISMATCH' | 'EMAIL_IN_USE';

  constructor(
    code: 'INVALID_CREDENTIALS' | 'ACCOUNT_NOT_FOUND' | 'ROLE_MISMATCH' | 'EMAIL_IN_USE',
    message: string
  ) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

export interface AuthServiceContract {
  loginAdmin(payload: AdminLoginPayload): Promise<AuthSession>;
  loginStudent(payload: StudentLoginPayload): Promise<AuthSession>;
  registerStudent(payload: StudentRegisterPayload): Promise<AuthSession>;
  requestPasswordReset(identifier: string): Promise<{ maskedTarget: string }>;
  getStoredSession(): User | null;
  persistSession(user: User, rememberMe: boolean): void;
  clearSession(): void;
}

export const SESSION_STORAGE_KEY = 'meridian_active_user_v1';
const REGISTERED_STUDENTS_KEY = 'meridian_registered_students_v1';

/** Demo credentials surfaced in UI hints for frontend-only testing. */
export const MOCK_ADMIN_CREDENTIALS = {
  email: DEMO_ADMIN_USER.email,
  password: 'password123',
};

export const MOCK_STUDENT_CREDENTIALS = {
  studentId: DEMO_STUDENT_USER.studentId ?? 'MRD-2026-0412',
  email: DEMO_STUDENT_USER.email,
  password: 'password123',
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function readRegisteredStudents(): User[] {
  try {
    const raw = window.localStorage.getItem(REGISTERED_STUDENTS_KEY);
    return raw ? (JSON.parse(raw) as User[]) : [];
  } catch {
    return [];
  }
}

function maskIdentifier(value: string): string {
  const trimmed = value.trim();
  if (trimmed.includes('@')) {
    const [local, domain] = trimmed.split('@');
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}${'*'.repeat(Math.max(local.length - 2, 2))}@${domain}`;
  }
  if (trimmed.length > 4) {
    return `${trimmed.slice(0, 4)}••••${trimmed.slice(-2)}`;
  }
  return 'your registered email';
}

/**
 * Frontend-only mock authentication adapter.
 * Swap this object for an HTTP client adapter in authService.ts
 * when connecting to a real backend API.
 */
export const mockAuthAdapter: AuthServiceContract = {
  async loginAdmin({ email, password, rememberMe }) {
    await delay(650);
    const normalized = email.trim().toLowerCase();

    if (normalized !== DEMO_ADMIN_USER.email.toLowerCase()) {
      throw new AuthError(
        'ACCOUNT_NOT_FOUND',
        'No administrator account matches that email address.'
      );
    }

    if (password !== MOCK_ADMIN_CREDENTIALS.password) {
      throw new AuthError(
        'INVALID_CREDENTIALS',
        'Incorrect password. Please try again or reset your password.'
      );
    }

    mockAuthAdapter.persistSession(DEMO_ADMIN_USER, rememberMe);
    return {
      user: DEMO_ADMIN_USER,
      token: `mock-admin-token-${Date.now()}`,
      rememberMe,
    };
  },

  async loginStudent({ identifier, password, rememberMe }) {
    await delay(650);
    const normalized = identifier.trim().toLowerCase();
    const allStudents = [...MOCK_STUDENTS, ...readRegisteredStudents()];

    const matched = allStudents.find(
      (student) =>
        student.email.toLowerCase() === normalized ||
        (student.studentId && student.studentId.toLowerCase() === normalized)
    );

    if (!matched) {
      throw new AuthError(
        'ACCOUNT_NOT_FOUND',
        'No student record matches that Student ID or email address.'
      );
    }

    if (password !== MOCK_STUDENT_CREDENTIALS.password) {
      throw new AuthError(
        'INVALID_CREDENTIALS',
        'Incorrect password. Please verify your password or reset it below.'
      );
    }

    mockAuthAdapter.persistSession(matched, rememberMe);
    return {
      user: matched,
      token: `mock-student-token-${Date.now()}`,
      rememberMe,
    };
  },

  async registerStudent({ fullName, email, department }) {
    await delay(700);
    const normalized = email.trim().toLowerCase();
    const allStudents = [...MOCK_STUDENTS, ...readRegisteredStudents()];

    if (allStudents.some((s) => s.email.toLowerCase() === normalized)) {
      throw new AuthError(
        'EMAIL_IN_USE',
        'An account with this email address is already registered.'
      );
    }

    const nextNum = 500 + allStudents.length;
    const newStudent: User = {
      id: `stu-${Date.now()}`,
      name: fullName.trim(),
      email: normalized,
      role: UserRole.STUDENT,
      department,
      studentId: `MRD-2026-0${nextNum}`,
      cohort: 'Fall 2026 · New Enrollment',
      gpa: 0.0,
      enrolledCourses: ['CS-301', 'STAT-210'],
      standing: 'Good Standing',
      attendanceRate: 100,
      lastActive: new Date().toISOString(),
    };

    try {
      const updated = [...readRegisteredStudents(), newStudent];
      window.localStorage.setItem(REGISTERED_STUDENTS_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage quota errors
    }

    mockAuthAdapter.persistSession(newStudent, true);
    return {
      user: newStudent,
      token: `mock-student-token-${Date.now()}`,
      rememberMe: true,
    };
  },

  async requestPasswordReset(identifier) {
    await delay(650);
    const trimmed = identifier.trim();
    const allUsers = [DEMO_ADMIN_USER, ...MOCK_STUDENTS, ...readRegisteredStudents()];
    const matched = allUsers.find(
      (u) =>
        u.email.toLowerCase() === trimmed.toLowerCase() ||
        (u.studentId && u.studentId.toLowerCase() === trimmed.toLowerCase())
    );

    if (matched) {
      return { maskedTarget: maskIdentifier(matched.email) };
    }
    // Avoid disclosing account existence on reset requests
    return { maskedTarget: maskIdentifier(trimmed) };
  },

  getStoredSession() {
    try {
      const sessionRaw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (sessionRaw) return JSON.parse(sessionRaw) as User;

      const localRaw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (localRaw && localRaw !== 'signed_out') return JSON.parse(localRaw) as User;
    } catch {
      // ignore parse errors
    }
    return null;
  },

  persistSession(user, rememberMe) {
    try {
      const serialized = JSON.stringify(user);
      if (rememberMe) {
        window.localStorage.setItem(SESSION_STORAGE_KEY, serialized);
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, serialized);
        window.localStorage.setItem(SESSION_STORAGE_KEY, 'signed_out');
      }
    } catch {
      // ignore storage quota errors
    }
  },

  clearSession() {
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      window.localStorage.setItem(SESSION_STORAGE_KEY, 'signed_out');
    } catch {
      // ignore
    }
  },
};
