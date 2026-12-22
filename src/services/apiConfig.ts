/**
 * Centralized API configuration for future FastAPI integration.
 *
 * Set VITE_API_BASE_URL in `.env` and VITE_USE_MOCK_API="false"
 * when connecting the frontend to a live FastAPI backend.
 */
export const API_CONFIG = {
  baseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000',
  useMockApi: (import.meta.env.VITE_USE_MOCK_API as string | undefined) !== 'false',
  timeoutMs: 15000,
  endpoints: {
    auth: {
      adminLogin: '/api/v1/auth/admin/login',
      studentLogin: '/api/v1/auth/student/login',
      register: '/api/v1/auth/student/register',
      forgotPassword: '/api/v1/auth/forgot-password',
      changePassword: '/api/v1/auth/change-password',
      logout: '/api/v1/auth/logout',
    },
    students: '/api/v1/students',
    mcqAssessments: '/api/v1/mcq-assessments',
    questionBank: '/api/v1/question-bank',
    codingQuestions: '/api/v1/coding-assessments',
    schedules: '/api/v1/schedules',
    projects: '/api/v1/projects',
    reports: {
      admin: '/api/v1/reports/admin',
      student: '/api/v1/reports/student',
    },
    notifications: '/api/v1/notifications',
    settings: {
      profile: '/api/v1/settings/profile',
      preferences: '/api/v1/settings/notifications',
      institution: '/api/v1/settings/institution',
    },
  },
} as const;

export class ApiError extends Error {
  status: number;
  detail?: unknown;

  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const url = `${API_CONFIG.baseUrl.replace(/\/$/, '')}${path}`;

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);

  try {
    const response = await fetch(url, {
      ...rest,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
    });

    if (!response.ok) {
      let body: unknown = undefined;
      try {
        body = await response.json();
      } catch {
        // non-JSON response body
      }
      const message =
        typeof body === 'object' && body !== null && 'detail' in body
          ? String((body as { detail: unknown }).detail)
          : `Request failed with status ${response.status}`;
      throw new ApiError(response.status, message, body);
    }

    if (response.status === 204) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timeout);
  }
}
