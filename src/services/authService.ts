import { mockAuthAdapter, type AuthServiceContract } from './mockAuthAdapter';

/**
 * Active authentication service entry point.
 *
 * Currently backed by `mockAuthAdapter` for frontend development.
 * To connect a real backend API, create an `apiAuthAdapter` that implements
 * `AuthServiceContract` and export it here instead — no UI components need changes.
 */
export const authService: AuthServiceContract = mockAuthAdapter;

export {
  AuthError,
  MOCK_ADMIN_CREDENTIALS,
  MOCK_STUDENT_CREDENTIALS,
  type AdminLoginPayload,
  type AuthServiceContract,
  type AuthSession,
  type StudentLoginPayload,
  type StudentRegisterPayload,
} from './mockAuthAdapter';
