import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { DEMO_ADMIN_USER, DEMO_STUDENT_USER } from '@/src/data/mockUsers';
import {
  AuthError,
  MOCK_ADMIN_CREDENTIALS,
  MOCK_STUDENT_CREDENTIALS,
  type AdminLoginPayload,
  type StudentLoginPayload,
  type StudentRegisterPayload,
} from '@/src/services/authService';
import {
  getAuthToken,
  participantAuthService,
  setAuthToken,
} from '@/src/services/participantAuthService';
import { UserRole, type User } from '@/src/types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loginAdmin: (payload: AdminLoginPayload) => Promise<User>;
  loginStudent: (payload: StudentLoginPayload) => Promise<User>;
  registerStudent: (payload: StudentRegisterPayload) => Promise<User>;
  requestPasswordReset: (identifier: string) => Promise<{ maskedTarget: string }>;
  switchRole: (role: UserRole) => Promise<User>;
  updateProfile: (patch: Partial<Pick<User, 'name' | 'email' | 'department' | 'title'>>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function maskIdentifier(value: string): string {
  const trimmed = value.trim();
  if (trimmed.includes('@')) {
    const [local, domain] = trimmed.split('@');
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}${'*'.repeat(Math.max(local.length - 2, 2))}@${domain}`;
  }
  return 'your registered email';
}

/**
 * AuthProvider stores the signed server Bearer token strictly in memory
 * (never in localStorage or sessionStorage).
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => getAuthToken());

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(user && token),
      loginAdmin: async (payload) => {
        try {
          const session = await participantAuthService.loginAdmin(
            payload.email,
            payload.password
          );
          setUser(session.user);
          setToken(session.token);
          return session.user;
        } catch (err) {
          throw new AuthError(
            'INVALID_CREDENTIALS',
            err instanceof Error ? err.message : 'Unable to sign in as administrator.'
          );
        }
      },
      loginStudent: async (payload) => {
        try {
          const session = await participantAuthService.loginStudent(
            payload.identifier,
            payload.password
          );
          setUser(session.user);
          setToken(session.token);
          return session.user;
        } catch (err) {
          throw new AuthError(
            'INVALID_CREDENTIALS',
            err instanceof Error ? err.message : 'Unable to sign in as student.'
          );
        }
      },
      registerStudent: async (payload) => {
        try {
          const session = await participantAuthService.registerStudent(payload);
          setUser(session.user);
          setToken(session.token);
          return session.user;
        } catch (err) {
          throw new AuthError(
            'EMAIL_IN_USE',
            err instanceof Error ? err.message : 'Unable to register student account.'
          );
        }
      },
      requestPasswordReset: async (identifier) => {
        await new Promise((r) => window.setTimeout(r, 450));
        return { maskedTarget: maskIdentifier(identifier) };
      },
      switchRole: async (role) => {
        // Real server-side authentication switch using demo portal credentials
        const session =
          role === UserRole.ADMIN
            ? await participantAuthService.loginAdmin(
                MOCK_ADMIN_CREDENTIALS.email,
                MOCK_ADMIN_CREDENTIALS.password
              )
            : await participantAuthService.loginStudent(
                MOCK_STUDENT_CREDENTIALS.email,
                MOCK_STUDENT_CREDENTIALS.password
              );
        setUser(session.user);
        setToken(session.token);
        return session.user;
      },
      updateProfile: (patch) => {
        if (!user) return;
        setUser({ ...user, ...patch });
      },
      logout: () => {
        void participantAuthService.logout();
        setAuthToken(null);
        setToken(null);
        setUser(null);
      },
    }),
    [user, token]
  );

  // Keep reference to prevent unused import warnings in case UI hints read them
  void DEMO_ADMIN_USER;
  void DEMO_STUDENT_USER;

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
