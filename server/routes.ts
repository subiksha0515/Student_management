import { Router } from 'express';
import { z } from 'zod';
import {
  issueSessionToken,
  requireAdmin,
  requireAuth,
  requireStudent,
  revokeSessionToken,
  toSafeUser,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth';
import {
  ADMISSION_DASHBOARD_MESSAGES,
  addParticipants,
  admitStudents,
  createStudentUser,
  findStudentByIdentifier,
  findUserByEmail,
  findUserById,
  getAssessment,
  getAuditLogsForAssessment,
  getParticipantRecord,
  getParticipantsDetailed,
  getStudentAdmissionStatus,
  listAssessments,
  listPublishedAssessmentsForStudent,
  listStudents,
  markAssessmentStarted,
  markAssessmentSubmitted,
  recordAuditLog,
  removeParticipant,
  replaceParticipants,
  revokeAdmission,
  updateAdmissionDeadline,
  upsertAssessment,
  validateStudentAssessmentAccess,
  type ManagedAssessmentType,
} from './store';

export const apiRouter = Router();

const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const studentLoginSchema = z.object({
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
});

const registerStudentSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  department: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(128),
});

const upsertAssessmentSchema = z.object({
  code: z.string().trim().min(2).max(40).optional(),
  title: z.string().trim().min(2).max(160),
  subject: z.string().trim().min(1).max(120).optional(),
  instructions: z.string().trim().max(2000).optional(),
  assessmentType: z.enum(['MCQ', 'Coding', 'Project']),
  status: z.enum(['Draft', 'Published', 'Scheduled', 'Closed']),
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  admissionDeadline: z.string().nullable().optional(),
  durationMinutes: z.coerce.number().finite().min(0).max(600).default(60),
  allowAllStudents: z.boolean().optional(),
  participantStudentIds: z.array(z.string().min(1)).optional(),
});

const admitSingleSchema = z.object({
  studentId: z.string().min(1),
  overrideDeadline: z.boolean().optional(),
  overrideReason: z.string().trim().max(500).optional(),
});

const admitBulkSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1),
  overrideDeadline: z.boolean().optional(),
  overrideReason: z.string().trim().max(500).optional(),
});

const admitAllSchema = z.object({
  overrideDeadline: z.boolean().optional(),
  overrideReason: z.string().trim().max(500).optional(),
});

const revokeSchema = z.object({
  studentId: z.string().min(1),
  reason: z.string().trim().max(500).optional(),
  overrideStarted: z.boolean().optional(),
});

const updateDeadlineSchema = z.object({
  admissionDeadline: z.string().nullable(),
});

const addParticipantsSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1),
});

const replaceParticipantsSchema = z.object({
  studentIds: z.array(z.string().min(1)),
  allowAllStudents: z.boolean().default(false),
});

const submitSchema = z.object({
  score: z.number().finite().nullable().optional(),
  maxScore: z.number().finite().nullable().optional(),
});

function getActor(req: AuthenticatedRequest): { id: string; name: string } {
  const user = req.auth ? findUserById(req.auth.userId) : undefined;
  return {
    id: user?.id ?? 'usr-admin-01',
    name: user?.name ?? 'Administrator',
  };
}

// ---------------------------------------------------------------------------
// Auth Routes
// ---------------------------------------------------------------------------

apiRouter.post('/auth/admin/login', (req, res) => {
  const parsed = adminLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ code: 'VALIDATION_ERROR', message: 'Enter a valid email and password.' });
    return;
  }
  const user = findUserByEmail(parsed.data.email);
  if (!user || user.role !== 'admin') {
    res.status(401).json({
      code: 'ACCOUNT_NOT_FOUND',
      message: 'No administrator account matches that email address.',
    });
    return;
  }
  if (!verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      message: 'Incorrect password. Please try again or reset your password.',
    });
    return;
  }

  const token = issueSessionToken(user);
  res.json({ user: toSafeUser(user), token });
});

apiRouter.post('/auth/student/login', (req, res) => {
  const parsed = studentLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Enter your Student ID or registered email and password.',
    });
    return;
  }
  const user = findStudentByIdentifier(parsed.data.identifier);
  if (!user) {
    res.status(401).json({
      code: 'ACCOUNT_NOT_FOUND',
      message: 'No student record matches that Student ID or email address.',
    });
    return;
  }
  if (!verifyPassword(parsed.data.password, user.passwordHash)) {
    res.status(401).json({
      code: 'INVALID_CREDENTIALS',
      message: 'Incorrect password. Please verify your password or reset it below.',
    });
    return;
  }

  const token = issueSessionToken(user);
  res.json({ user: toSafeUser(user), token });
});

apiRouter.post('/auth/student/register', (req, res) => {
  const parsed = registerStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      code: 'VALIDATION_ERROR',
      message: 'Please provide valid registration details (password min 8 characters).',
    });
    return;
  }
  try {
    const user = createStudentUser({
      name: parsed.data.fullName,
      email: parsed.data.email,
      department: parsed.data.department,
      password: parsed.data.password,
    });
    const token = issueSessionToken(user);
    res.status(201).json({ user: toSafeUser(user), token });
  } catch (err) {
    if (err instanceof Error && err.message === 'EMAIL_IN_USE') {
      res.status(409).json({
        code: 'EMAIL_IN_USE',
        message: 'An account with this email address is already registered.',
      });
      return;
    }
    res.status(500).json({ code: 'SERVER_ERROR', message: 'Unable to complete registration.' });
  }
});

apiRouter.post('/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.auth?.token) {
    revokeSessionToken(req.auth.token);
  }
  res.status(204).end();
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.auth ? findUserById(req.auth.userId) : undefined;
  if (!user) {
    res.status(401).json({ code: 'USER_NOT_FOUND', message: 'Session user not found.' });
    return;
  }
  res.json({ user: toSafeUser(user) });
});

// ---------------------------------------------------------------------------
// Admin-Only Assessment Publishing & Manual Student Admission APIs
// ---------------------------------------------------------------------------

apiRouter.get('/admin/students', requireAuth, requireAdmin, (_req, res) => {
  const students = listStudents().map(toSafeUser);
  res.json({ students });
});

apiRouter.get('/admin/assessments', requireAuth, requireAdmin, (req, res) => {
  const typeParam = typeof req.query.type === 'string' ? req.query.type : undefined;
  const type: ManagedAssessmentType | undefined =
    typeParam === 'MCQ' || typeParam === 'Coding' || typeParam === 'Project'
      ? typeParam
      : undefined;

  const list = listAssessments(type).map((assessment) => {
    const detailed = getParticipantsDetailed(assessment.id);
    return {
      ...assessment,
      admissionClosed: detailed?.admissionClosed ?? false,
      summary: detailed?.summary ?? {
        totalRegistered: listStudents().length,
        totalAdmitted: 0,
        totalNotAdmitted: listStudents().length,
        totalRevoked: 0,
        totalStarted: 0,
        totalSubmitted: 0,
        totalAbsent: 0,
        totalAssigned: 0,
        notStarted: 0,
        inProgress: 0,
        submitted: 0,
        absent: 0,
      },
    };
  });

  res.json({ assessments: list });
});

apiRouter.get('/admin/assessments/:assessmentId', requireAuth, requireAdmin, (req, res) => {
  const assessmentId = String(req.params.assessmentId);
  const detailed = getParticipantsDetailed(assessmentId);
  if (!detailed) {
    res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
    return;
  }
  res.json(detailed);
});

apiRouter.put(
  '/admin/assessments/:assessmentId',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const parsed = upsertAssessmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        code: 'VALIDATION_ERROR',
        message: 'Invalid assessment payload.',
        details: parsed.error.flatten(),
      });
      return;
    }

    const actor = getActor(req);

    // Publishing and student admission are strictly separate operations:
    // Publishing makes the assessment visible to ALL students with status = 'not_admitted'
    // until the admin manually admits them.
    const assessment = upsertAssessment({
      id: assessmentId,
      code: parsed.data.code ?? '',
      title: parsed.data.title,
      subject: parsed.data.subject ?? 'General',
      instructions: parsed.data.instructions,
      assessmentType: parsed.data.assessmentType,
      status: parsed.data.status,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      admissionDeadline: parsed.data.admissionDeadline,
      durationMinutes: parsed.data.durationMinutes,
      allowAllStudents: false,
    });

    recordAuditLog({
      assessmentId: assessment.id,
      assessmentType: assessment.assessmentType,
      action:
        assessment.status === 'Published'
          ? 'ASSESSMENT_PUBLISHED'
          : 'ASSESSMENT_SAVED_DRAFT',
      actorId: actor.id,
      actorName: actor.name,
      actorRole: 'admin',
      targetStudentIds: [],
      detail:
        assessment.status === 'Published'
          ? `Published "${assessment.title}". Visible to all registered students; admission must be granted manually.`
          : `Saved "${assessment.title}" as draft.`,
    });

    res.json(getParticipantsDetailed(assessment.id));
  }
);

apiRouter.post(
  '/admin/assessments/:assessmentId/publish',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const assessment = getAssessment(assessmentId);
    if (!assessment) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
      return;
    }

    const actor = getActor(req);

    // Publishing makes the assessment visible to all students WITHOUT auto-admitting them
    upsertAssessment({
      ...assessment,
      status: 'Published',
      allowAllStudents: false,
    });

    recordAuditLog({
      assessmentId,
      assessmentType: assessment.assessmentType,
      action: 'ASSESSMENT_PUBLISHED',
      actorId: actor.id,
      actorName: actor.name,
      actorRole: 'admin',
      targetStudentIds: [],
      detail: `Published "${assessment.title}". Visible to all registered students; manual admission required to attend.`,
    });

    res.json(getParticipantsDetailed(assessmentId));
  }
);

apiRouter.get(
  '/admin/assessments/:assessmentId/admission',
  requireAuth,
  requireAdmin,
  (req, res) => {
    const assessmentId = String(req.params.assessmentId);
    const detailed = getParticipantsDetailed(assessmentId);
    if (!detailed) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
      return;
    }
    res.json(detailed);
  }
);

apiRouter.put(
  '/admin/assessments/:assessmentId/admission-deadline',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const parsed = updateDeadlineSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Invalid admission deadline.' });
      return;
    }
    try {
      updateAdmissionDeadline(assessmentId, parsed.data.admissionDeadline, getActor(req));
      res.json(getParticipantsDetailed(assessmentId));
    } catch {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
    }
  }
);

apiRouter.post(
  '/admin/assessments/:assessmentId/admit',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const parsed = admitSingleSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Select a valid student to admit.' });
      return;
    }

    try {
      const result = admitStudents(assessmentId, [parsed.data.studentId], getActor(req), {
        overrideDeadline: parsed.data.overrideDeadline,
        overrideReason: parsed.data.overrideReason,
      });
      res.json({
        ...result,
        data: getParticipantsDetailed(assessmentId),
      });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'SERVER_ERROR';
      if (code === 'ADMISSION_CLOSED') {
        res.status(403).json({
          code: 'ADMISSION_CLOSED',
          message:
            'The admission deadline has passed. Provide an authorized override with a reason to admit additional students.',
        });
        return;
      }
      if (code === 'OVERRIDE_REASON_REQUIRED') {
        res.status(400).json({
          code: 'OVERRIDE_REASON_REQUIRED',
          message: 'Please provide an override reason (minimum 4 characters).',
        });
        return;
      }
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
    }
  }
);

apiRouter.post(
  '/admin/assessments/:assessmentId/admit-bulk',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const parsed = admitBulkSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Select at least one student to admit.' });
      return;
    }

    try {
      const result = admitStudents(assessmentId, parsed.data.studentIds, getActor(req), {
        overrideDeadline: parsed.data.overrideDeadline,
        overrideReason: parsed.data.overrideReason,
      });
      res.json({
        ...result,
        data: getParticipantsDetailed(assessmentId),
      });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'SERVER_ERROR';
      if (code === 'ADMISSION_CLOSED') {
        res.status(403).json({
          code: 'ADMISSION_CLOSED',
          message:
            'The admission deadline has passed. Provide an authorized override with a reason to admit additional students.',
        });
        return;
      }
      if (code === 'OVERRIDE_REASON_REQUIRED') {
        res.status(400).json({
          code: 'OVERRIDE_REASON_REQUIRED',
          message: 'Please provide an override reason (minimum 4 characters).',
        });
        return;
      }
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
    }
  }
);

apiRouter.post(
  '/admin/assessments/:assessmentId/admit-all',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const parsed = admitAllSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Invalid request payload.' });
      return;
    }

    const allStudentIds = listStudents().map((s) => s.id);
    try {
      const result = admitStudents(assessmentId, allStudentIds, getActor(req), {
        overrideDeadline: parsed.data.overrideDeadline,
        overrideReason: parsed.data.overrideReason,
        isAdmitAll: true,
      });
      res.json({
        ...result,
        data: getParticipantsDetailed(assessmentId),
      });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'SERVER_ERROR';
      if (code === 'ADMISSION_CLOSED') {
        res.status(403).json({
          code: 'ADMISSION_CLOSED',
          message:
            'The admission deadline has passed. Provide an authorized override with a reason to admit all students.',
        });
        return;
      }
      if (code === 'OVERRIDE_REASON_REQUIRED') {
        res.status(400).json({
          code: 'OVERRIDE_REASON_REQUIRED',
          message: 'Please provide an override reason (minimum 4 characters).',
        });
        return;
      }
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
    }
  }
);

apiRouter.post(
  '/admin/assessments/:assessmentId/revoke',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const parsed = revokeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Select a valid student to revoke.' });
      return;
    }

    try {
      revokeAdmission(assessmentId, parsed.data.studentId, getActor(req), {
        reason: parsed.data.reason,
        overrideStarted: parsed.data.overrideStarted,
      });
      res.json(getParticipantsDetailed(assessmentId));
    } catch (err) {
      const code = err instanceof Error ? err.message : 'SERVER_ERROR';
      if (code === 'ASSESSMENT_ALREADY_STARTED') {
        res.status(403).json({
          code: 'ASSESSMENT_ALREADY_STARTED',
          message:
            'This assessment has already started. Confirm an administrative override to revoke admission.',
        });
        return;
      }
      if (code === 'ALREADY_SUBMITTED') {
        res.status(409).json({
          code: 'ALREADY_SUBMITTED',
          message: 'Cannot revoke admission after the student has already submitted.',
        });
        return;
      }
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment or student not found.' });
    }
  }
);

// Legacy participant endpoints preserved cleanly
apiRouter.get(
  '/admin/assessments/:assessmentId/participants',
  requireAuth,
  requireAdmin,
  (req, res) => {
    const assessmentId = String(req.params.assessmentId);
    const detailed = getParticipantsDetailed(assessmentId);
    if (!detailed) {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
      return;
    }
    res.json(detailed);
  }
);

apiRouter.post(
  '/admin/assessments/:assessmentId/participants',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const parsed = addParticipantsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Select at least one student.' });
      return;
    }
    try {
      const result = addParticipants(assessmentId, parsed.data.studentIds, getActor(req));
      res.status(201).json({
        ...result,
        data: getParticipantsDetailed(assessmentId),
      });
    } catch {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
    }
  }
);

apiRouter.put(
  '/admin/assessments/:assessmentId/participants',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const parsed = replaceParticipantsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ code: 'VALIDATION_ERROR', message: 'Invalid participant payload.' });
      return;
    }
    try {
      const diff = replaceParticipants(
        assessmentId,
        parsed.data.studentIds,
        parsed.data.allowAllStudents,
        getActor(req)
      );
      res.json({
        ...diff,
        data: getParticipantsDetailed(assessmentId),
      });
    } catch {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
    }
  }
);

apiRouter.delete(
  '/admin/assessments/:assessmentId/participants/:studentId',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const studentId = String(req.params.studentId);
    try {
      removeParticipant(assessmentId, studentId, getActor(req));
      res.json(getParticipantsDetailed(assessmentId));
    } catch {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Assessment not found.' });
    }
  }
);

apiRouter.get(
  '/admin/assessments/:assessmentId/audit-log',
  requireAuth,
  requireAdmin,
  (req, res) => {
    const assessmentId = String(req.params.assessmentId);
    res.json({ auditLogs: getAuditLogsForAssessment(assessmentId) });
  }
);

// ---------------------------------------------------------------------------
// Student-Only Authorized Assessment Endpoints (Backend Enforcement!)
// ---------------------------------------------------------------------------

// Returns ALL published assessments with each student's individual admission status
// (NO assessment questions or hidden test cases returned here)
apiRouter.get('/student/assessments', requireAuth, requireStudent, (req: AuthenticatedRequest, res) => {
  const typeParam = typeof req.query.type === 'string' ? req.query.type : undefined;
  const type: ManagedAssessmentType | undefined =
    typeParam === 'MCQ' || typeParam === 'Coding' || typeParam === 'Project'
      ? typeParam
      : undefined;

  const studentId = req.auth!.userId;
  const assessments = listPublishedAssessmentsForStudent(studentId, type);
  res.json({ assessments });
});

// Check a student's individual admission status for an assessment
apiRouter.get(
  '/student/assessments/:assessmentId/admission',
  requireAuth,
  requireStudent,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const studentId = req.auth!.userId;
    const assessment = getAssessment(assessmentId);
    if (!assessment || (assessment.status !== 'Published' && assessment.status !== 'Scheduled')) {
      res.status(404).json({
        code: 'NOT_FOUND',
        message: 'Assessment not found or not published.',
      });
      return;
    }
    const admissionStatus = getStudentAdmissionStatus(assessmentId, studentId);
    const record = getParticipantRecord(assessmentId, studentId);
    res.json({
      assessmentId,
      admissionStatus,
      admissionMessage: ADMISSION_DASHBOARD_MESSAGES[admissionStatus],
      admittedAt: record?.admittedAt ?? null,
      revokedAt: record?.revokedAt ?? null,
      access: validateStudentAssessmentAccess(assessmentId, studentId, { logDenied: false }),
    });
  }
);

apiRouter.get(
  '/student/assessments/:assessmentId/access',
  requireAuth,
  requireStudent,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const studentId = req.auth!.userId;
    const check = validateStudentAssessmentAccess(assessmentId, studentId, {
      logDenied: true,
    });

    if (!check.allowed) {
      res.status(403).json(check);
      return;
    }

    res.json(check);
  }
);

apiRouter.post(
  '/student/assessments/:assessmentId/start',
  requireAuth,
  requireStudent,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const studentId = req.auth!.userId;
    const check = validateStudentAssessmentAccess(assessmentId, studentId, {
      logDenied: true,
    });
    if (!check.allowed) {
      res.status(403).json(check);
      return;
    }
    const submission = markAssessmentStarted(assessmentId, studentId);
    res.json({
      allowed: true,
      code: 'ALLOWED',
      admissionStatus: check.admissionStatus,
      message: check.message,
      submission,
    });
  }
);

apiRouter.post(
  '/student/assessments/:assessmentId/submit',
  requireAuth,
  requireStudent,
  (req: AuthenticatedRequest, res) => {
    const assessmentId = String(req.params.assessmentId);
    const studentId = req.auth!.userId;
    const check = validateStudentAssessmentAccess(assessmentId, studentId, {
      logDenied: true,
    });
    if (!check.allowed) {
      res.status(403).json(check);
      return;
    }
    const parsed = submitSchema.safeParse(req.body ?? {});
    const submission = markAssessmentSubmitted(
      assessmentId,
      studentId,
      parsed.success ? (parsed.data.score ?? null) : null,
      parsed.success ? (parsed.data.maxScore ?? null) : null
    );
    res.json({
      allowed: true,
      code: 'SUBMITTED',
      admissionStatus: check.admissionStatus,
      submission,
    });
  }
);
