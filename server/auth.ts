import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';

export type ServerRole = 'admin' | 'student';

export interface ServerUserRecord {
  id: string;
  studentId?: string;
  name: string;
  email: string;
  role: ServerRole;
  department: string;
  year?: string;
  section?: string;
  batch?: string;
  title?: string;
  avatarUrl?: string;
  accountStatus: 'Active' | 'Inactive';
  cohort?: string;
  gpa?: number;
  attendanceRate?: number;
  standing?: string;
  enrolledCourses?: string[];
  passwordHash: string;
}

export interface SafeServerUser {
  id: string;
  studentId?: string;
  name: string;
  email: string;
  role: ServerRole;
  department: string;
  year?: string;
  section?: string;
  batch?: string;
  title?: string;
  avatarUrl?: string;
  accountStatus: 'Active' | 'Inactive';
  cohort?: string;
  gpa?: number;
  attendanceRate?: number;
  standing?: string;
  enrolledCourses?: string[];
}

interface TokenPayload {
  sub: string;
  role: ServerRole;
  jti: string;
  exp: number;
}

// Signing secret read from environment, with safe ephemeral random fallback
const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const revokedTokenIds = new Set<string>();

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function toSafeUser(record: ServerUserRecord): SafeServerUser {
  const { passwordHash: _omitted, ...safe } = record;
  return safe;
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const padLen = (4 - (input.length % 4)) % 4;
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat(padLen);
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function sign(data: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function issueSessionToken(user: Pick<ServerUserRecord, 'id' | 'role'>): string {
  const payload: TokenPayload = {
    sub: user.id,
    role: user.role,
    jti: crypto.randomUUID(),
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encoded);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string): TokenPayload | null {
  const segments = token.split('.');
  if (segments.length !== 2) return null;
  const [encoded, providedSig] = segments;
  if (!encoded || !providedSig) return null;

  const expectedSig = sign(encoded);
  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as TokenPayload;
    if (!parsed.sub || !parsed.role || !parsed.jti || !parsed.exp) return null;
    if (Date.now() > parsed.exp) return null;
    if (revokedTokenIds.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function revokeSessionToken(token: string): void {
  const payload = verifySessionToken(token);
  if (payload) {
    revokedTokenIds.add(payload.jti);
  }
}

export interface AuthenticatedRequest extends Request {
  auth?: {
    userId: string;
    role: ServerRole;
    jti: string;
    token: string;
  };
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({
      code: 'UNAUTHENTICATED',
      message: 'Authentication required. Please sign in to continue.',
    });
    return;
  }

  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({
      code: 'INVALID_SESSION',
      message: 'Your session has expired or is invalid. Please sign in again.',
    });
    return;
  }

  req.auth = {
    userId: payload.sub,
    role: payload.role,
    jti: payload.jti,
    token,
  };
  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.auth || req.auth.role !== 'admin') {
    res.status(403).json({
      code: 'ADMIN_REQUIRED',
      message: 'Administrator privileges are required to perform this action.',
    });
    return;
  }
  next();
}

export function requireStudent(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.auth || req.auth.role !== 'student') {
    res.status(403).json({
      code: 'STUDENT_REQUIRED',
      message: 'Student credentials are required to access this resource.',
    });
    return;
  }
  next();
}
