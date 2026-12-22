import { INITIAL_STUDENT_ATTEMPTS } from '@/src/data/mockMcq';
import {
  AssessmentStatus,
  ResultReleaseMode,
  type McqAssessment,
  type McqQuestion,
  type StudentExamQuestion,
  type StudentExamSession,
  type StudentMcqAttempt,
  type StudentQuestionOutcome,
} from '@/src/types';
import { formatDate } from '@/src/utils/format';
import { mcqService } from './mcqService';

const SESSIONS_KEY = 'meridian_student_mcq_sessions_v1';
const ATTEMPTS_KEY = 'meridian_student_mcq_attempts_v1';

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

function sameOptionSet(selected: string[], correct: string[]): boolean {
  if (selected.length !== correct.length) return false;
  const s = [...selected].sort();
  const c = [...correct].sort();
  return s.every((val, idx) => val === c[idx]);
}

export type StudentExamAvailability = 'available' | 'upcoming' | 'in_progress' | 'completed';

export interface ResultReleaseStatus {
  answerKeyAllowed: boolean;
  label: string;
  reason: string;
}

export const studentExamService = {
  /** Returns non-draft assessments visible to the student portal. */
  getStudentAssessments(): McqAssessment[] {
    return mcqService
      .getAssessments()
      .filter((a) => a.status !== AssessmentStatus.DRAFT)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  },

  getAssessmentById(assessmentId: string): McqAssessment | undefined {
    return mcqService.getAssessmentById(assessmentId);
  },

  /** Projects assessment questions into a student-safe shape without correct answers or explanations. */
  toStudentQuestions(questions: McqQuestion[]): StudentExamQuestion[] {
    return questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      type: q.type,
      difficulty: q.difficulty,
      category: q.category,
      marks: q.marks,
      negativeMarking: q.negativeMarking,
      negativeMarksValue: q.negativeMarksValue,
      imageUrl: q.imageUrl,
      imageCaption: q.imageCaption,
      options: q.options.map((o) => ({
        id: o.id,
        text: o.text,
      })),
    }));
  },

  /** Determines whether correct answers & explanations may be disclosed to the student. */
  getResultReleaseStatus(assessment: McqAssessment): ResultReleaseStatus {
    const mode = assessment.resultReleaseMode ?? ResultReleaseMode.IMMEDIATE;

    if (mode === ResultReleaseMode.IMMEDIATE) {
      return {
        answerKeyAllowed: true,
        label: 'Answer key available',
        reason: 'Result release policy allows full answer review immediately after submission.',
      };
    }

    if (mode === ResultReleaseMode.AFTER_END_DATE) {
      const releaseTarget = assessment.resultReleaseDate ?? assessment.endDate;
      const releaseMs = new Date(releaseTarget).getTime();
      if (!Number.isNaN(releaseMs) && Date.now() >= releaseMs) {
        return {
          answerKeyAllowed: true,
          label: 'Answer key released',
          reason: `The assessment window closed on ${formatDate(releaseTarget)}, so full explanations are now unlocked.`,
        };
      }
      return {
        answerKeyAllowed: false,
        label: 'Answer key scheduled',
        reason: `Correct answers and explanations remain hidden until the release window opens on ${formatDate(releaseTarget)}.`,
      };
    }

    if (assessment.resultsReleased) {
      return {
        answerKeyAllowed: true,
        label: 'Released by instructor',
        reason: 'Your instructor has released the verified answer key and explanations.',
      };
    }

    return {
      answerKeyAllowed: false,
      label: 'Pending instructor release',
      reason: 'Correct answers and explanations are withheld until your instructor publishes the final review key.',
    };
  },

  getAttempts(studentId: string): StudentMcqAttempt[] {
    const all = readStorage<StudentMcqAttempt[]>(ATTEMPTS_KEY, INITIAL_STUDENT_ATTEMPTS);
    return all.filter((att) => att.studentId === studentId);
  },

  getAttemptForAssessment(
    assessmentId: string,
    studentId: string
  ): StudentMcqAttempt | undefined {
    return this.getAttempts(studentId).find((att) => att.assessmentId === assessmentId);
  },

  getActiveSessions(): Record<string, StudentExamSession> {
    return readStorage<Record<string, StudentExamSession>>(SESSIONS_KEY, {});
  },

  getSession(assessmentId: string, studentId: string): StudentExamSession | undefined {
    const key = `${studentId}:${assessmentId}`;
    return this.getActiveSessions()[key];
  },

  startOrResumeSession(
    assessment: McqAssessment,
    studentId: string
  ): StudentExamSession {
    const sessions = this.getActiveSessions();
    const key = `${studentId}:${assessment.id}`;
    const existing = sessions[key];
    if (existing) {
      return existing;
    }
    const now = Date.now();
    const session: StudentExamSession = {
      assessmentId: assessment.id,
      studentId,
      startedAt: new Date(now).toISOString(),
      endTimeMs: now + assessment.durationMinutes * 60 * 1000,
      currentIndex: 0,
      answers: {},
      markedForReview: [],
    };
    sessions[key] = session;
    writeStorage(SESSIONS_KEY, sessions);
    return session;
  },

  saveSession(session: StudentExamSession): void {
    const sessions = this.getActiveSessions();
    sessions[`${session.studentId}:${session.assessmentId}`] = session;
    writeStorage(SESSIONS_KEY, sessions);
  },

  clearSession(assessmentId: string, studentId: string): void {
    const sessions = this.getActiveSessions();
    delete sessions[`${studentId}:${assessmentId}`];
    writeStorage(SESSIONS_KEY, sessions);
  },

  getAvailability(
    assessment: McqAssessment,
    studentId: string
  ): StudentExamAvailability {
    if (this.getAttemptForAssessment(assessment.id, studentId)) {
      return 'completed';
    }
    if (this.getSession(assessment.id, studentId)) {
      return 'in_progress';
    }
    if (assessment.status === AssessmentStatus.SCHEDULED) {
      const startMs = new Date(assessment.startDate).getTime();
      if (!Number.isNaN(startMs) && startMs > Date.now()) {
        return 'upcoming';
      }
    }
    return 'available';
  },

  /**
   * Grades the submitted session internally and saves the summarized StudentMcqAttempt.
   * Does not leak answer keys or explanations into the stored attempt payload.
   */
  submitAttempt(
    assessment: McqAssessment,
    session: StudentExamSession,
    autoSubmitted = false
  ): StudentMcqAttempt {
    const questionOutcomes: StudentQuestionOutcome[] = [];
    let rawEarned = 0;
    let negativeDeduction = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    assessment.questions.forEach((question) => {
      const selected = session.answers[question.id] ?? [];
      if (selected.length === 0) {
        unansweredCount += 1;
        questionOutcomes.push({
          questionId: question.id,
          selectedOptionIds: [],
          status: 'unanswered',
          marksAwarded: 0,
        });
        return;
      }

      const correctIds = question.options.filter((o) => o.isCorrect).map((o) => o.id);
      if (sameOptionSet(selected, correctIds)) {
        correctCount += 1;
        rawEarned += question.marks;
        questionOutcomes.push({
          questionId: question.id,
          selectedOptionIds: selected,
          status: 'correct',
          marksAwarded: question.marks,
        });
      } else {
        incorrectCount += 1;
        const penalty = question.negativeMarking ? question.negativeMarksValue : 0;
        negativeDeduction += penalty;
        questionOutcomes.push({
          questionId: question.id,
          selectedOptionIds: selected,
          status: 'incorrect',
          marksAwarded: penalty > 0 ? -penalty : 0,
        });
      }
    });

    const totalMarks =
      assessment.questions.reduce((sum, q) => sum + q.marks, 0) || assessment.totalMarks;
    const marksObtained = Math.max(0, Number((rawEarned - negativeDeduction).toFixed(2)));
    const percentage =
      totalMarks > 0 ? Number(((marksObtained / totalMarks) * 100).toFixed(1)) : 0;
    const passPercentage = assessment.passPercentage ?? 60;
    const startedMs = new Date(session.startedAt).getTime();
    const submittedMs = Date.now();
    const maxSeconds = assessment.durationMinutes * 60;
    const elapsedSeconds = Math.min(
      maxSeconds,
      Math.max(1, Math.round((submittedMs - startedMs) / 1000))
    );

    const attempt: StudentMcqAttempt = {
      id: `att-${Date.now()}`,
      assessmentId: assessment.id,
      studentId: session.studentId,
      startedAt: session.startedAt,
      submittedAt: new Date(submittedMs).toISOString(),
      timeTakenSeconds: elapsedSeconds,
      autoSubmitted,
      answers: { ...session.answers },
      markedForReview: [...session.markedForReview],
      questionOutcomes,
      totalMarks,
      marksObtained,
      negativeDeduction: Number(negativeDeduction.toFixed(2)),
      correctCount,
      incorrectCount,
      unansweredCount,
      percentage,
      passPercentage,
      passed: percentage >= passPercentage,
    };

    const all = readStorage<StudentMcqAttempt[]>(ATTEMPTS_KEY, INITIAL_STUDENT_ATTEMPTS);
    const filtered = all.filter(
      (item) => !(item.assessmentId === assessment.id && item.studentId === session.studentId)
    );
    writeStorage(ATTEMPTS_KEY, [attempt, ...filtered]);
    this.clearSession(assessment.id, session.studentId);

    return attempt;
  },
};

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

export function formatDurationCompact(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}
