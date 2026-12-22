import {
  INITIAL_ADMIN_HIDDEN_TEST_CASES,
  INITIAL_PUBLIC_CODING_QUESTIONS,
} from '@/src/data/mockCoding';
import {
  AssessmentStatus,
  UserRole,
  type CodingQuestion,
  type CodingTestCase,
  type PublicCodingQuestion,
  type StudentSafeCodingQuestion,
} from '@/src/types';

/**
 * Public coding question definitions and admin-only hidden test cases are kept
 * in separate storage keys to mirror a backend authorization boundary.
 */
const PUBLIC_QUESTIONS_KEY = 'meridian_public_coding_questions_v1';
const ADMIN_HIDDEN_TESTS_KEY = 'meridian_admin_hidden_testcases_v1';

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

function assertAdminRole(role: UserRole | undefined): void {
  if (role !== UserRole.ADMIN) {
    throw new Error('Unauthorized: hidden test cases are restricted to administrators.');
  }
}

export function toStudentSafeCodingQuestion(
  question: PublicCodingQuestion
): StudentSafeCodingQuestion {
  return {
    id: question.id,
    code: question.code,
    title: question.title,
    description: question.description,
    difficulty: question.difficulty,
    languages: [...question.languages],
    inputFormat: question.inputFormat,
    outputFormat: question.outputFormat,
    constraints: question.constraints,
    sampleInput: question.sampleInput,
    sampleOutput: question.sampleOutput,
    timeLimitSeconds: question.timeLimitSeconds,
    memoryLimitMb: question.memoryLimitMb,
    maxMarks: question.maxMarks,
    publicTestCases: question.publicTestCases
      .filter((tc) => tc.enabled && tc.visibility === 'public')
      .map((tc) => ({
        id: tc.id,
        name: tc.name,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        marks: tc.marks,
      })),
  };
}

export interface SaveCodingQuestionPayload {
  title: string;
  description: string;
  difficulty: CodingQuestion['difficulty'];
  languages: CodingQuestion['languages'];
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  timeLimitSeconds: number;
  memoryLimitMb: number;
  maxMarks: number;
  publicTestCases: CodingTestCase[];
  hiddenTestCases: CodingTestCase[];
  status: AssessmentStatus;
}

export const codingService = {
  /**
   * Student-facing reader: reads ONLY the public store and strips disabled
   * test cases. Never touches ADMIN_HIDDEN_TESTS_KEY.
   */
  getPublishedQuestionsForStudent(): StudentSafeCodingQuestion[] {
    const publicItems = readStorage<PublicCodingQuestion[]>(
      PUBLIC_QUESTIONS_KEY,
      INITIAL_PUBLIC_CODING_QUESTIONS
    );
    return publicItems
      .filter((q) => q.status === AssessmentStatus.PUBLISHED)
      .map(toStudentSafeCodingQuestion);
  },

  /** Admin-only reader returning full questions including hidden test cases. */
  getAllQuestionsForAdmin(role: UserRole | undefined): CodingQuestion[] {
    assertAdminRole(role);
    const publicItems = readStorage<PublicCodingQuestion[]>(
      PUBLIC_QUESTIONS_KEY,
      INITIAL_PUBLIC_CODING_QUESTIONS
    );
    const hiddenMap = readStorage<Record<string, CodingTestCase[]>>(
      ADMIN_HIDDEN_TESTS_KEY,
      INITIAL_ADMIN_HIDDEN_TEST_CASES
    );
    return publicItems.map((item) => ({
      ...item,
      hiddenTestCases: (hiddenMap[item.id] ?? []).map((tc) => ({ ...tc })),
    }));
  },

  /** Admin-only reader for a single coding question. */
  getQuestionByIdForAdmin(
    id: string,
    role: UserRole | undefined
  ): CodingQuestion | undefined {
    assertAdminRole(role);
    return this.getAllQuestionsForAdmin(role).find((q) => q.id === id);
  },

  /** Admin-only create/update storing public and hidden test cases separately. */
  saveQuestionForAdmin(
    payload: SaveCodingQuestionPayload,
    role: UserRole | undefined,
    existingId?: string
  ): CodingQuestion {
    assertAdminRole(role);
    const publicItems = readStorage<PublicCodingQuestion[]>(
      PUBLIC_QUESTIONS_KEY,
      INITIAL_PUBLIC_CODING_QUESTIONS
    );
    const hiddenMap = readStorage<Record<string, CodingTestCase[]>>(
      ADMIN_HIDDEN_TESTS_KEY,
      INITIAL_ADMIN_HIDDEN_TEST_CASES
    );
    const now = new Date().toISOString();

    const cleanPublicTests = payload.publicTestCases.map((tc) => ({
      ...tc,
      visibility: 'public' as const,
    }));
    const cleanHiddenTests = payload.hiddenTestCases.map((tc) => ({
      ...tc,
      visibility: 'hidden' as const,
    }));

    if (existingId) {
      let savedPublic: PublicCodingQuestion | undefined;
      const updated = publicItems.map((item) => {
        if (item.id === existingId) {
          savedPublic = {
            ...item,
            title: payload.title,
            description: payload.description,
            difficulty: payload.difficulty,
            languages: payload.languages,
            inputFormat: payload.inputFormat,
            outputFormat: payload.outputFormat,
            constraints: payload.constraints,
            sampleInput: payload.sampleInput,
            sampleOutput: payload.sampleOutput,
            timeLimitSeconds: payload.timeLimitSeconds,
            memoryLimitMb: payload.memoryLimitMb,
            maxMarks: payload.maxMarks,
            publicTestCases: cleanPublicTests,
            status: payload.status,
            updatedAt: now,
          };
          return savedPublic;
        }
        return item;
      });

      if (savedPublic) {
        writeStorage(PUBLIC_QUESTIONS_KEY, updated);
        hiddenMap[existingId] = cleanHiddenTests;
        writeStorage(ADMIN_HIDDEN_TESTS_KEY, hiddenMap);
        return {
          ...savedPublic,
          hiddenTestCases: cleanHiddenTests,
        };
      }
    }

    const newId = `cod-${Date.now()}`;
    const nextCodeNum = 3101 + publicItems.length;
    const createdPublic: PublicCodingQuestion = {
      id: newId,
      code: `COD-${nextCodeNum}`,
      title: payload.title,
      description: payload.description,
      difficulty: payload.difficulty,
      languages: payload.languages,
      inputFormat: payload.inputFormat,
      outputFormat: payload.outputFormat,
      constraints: payload.constraints,
      sampleInput: payload.sampleInput,
      sampleOutput: payload.sampleOutput,
      timeLimitSeconds: payload.timeLimitSeconds,
      memoryLimitMb: payload.memoryLimitMb,
      maxMarks: payload.maxMarks,
      publicTestCases: cleanPublicTests,
      status: payload.status,
      createdAt: now,
      updatedAt: now,
    };

    writeStorage(PUBLIC_QUESTIONS_KEY, [createdPublic, ...publicItems]);
    hiddenMap[newId] = cleanHiddenTests;
    writeStorage(ADMIN_HIDDEN_TESTS_KEY, hiddenMap);

    return {
      ...createdPublic,
      hiddenTestCases: cleanHiddenTests,
    };
  },

  /** Admin-only status update (Publish / Revert to Draft). */
  setQuestionStatusForAdmin(
    id: string,
    status: AssessmentStatus,
    role: UserRole | undefined
  ): CodingQuestion[] {
    assertAdminRole(role);
    const publicItems = readStorage<PublicCodingQuestion[]>(
      PUBLIC_QUESTIONS_KEY,
      INITIAL_PUBLIC_CODING_QUESTIONS
    );
    const now = new Date().toISOString();
    const updated = publicItems.map((item) =>
      item.id === id ? { ...item, status, updatedAt: now } : item
    );
    writeStorage(PUBLIC_QUESTIONS_KEY, updated);
    return this.getAllQuestionsForAdmin(role);
  },

  /** Admin-only delete removing both public definition and hidden test cases. */
  deleteQuestionForAdmin(
    id: string,
    role: UserRole | undefined
  ): CodingQuestion[] {
    assertAdminRole(role);
    const publicItems = readStorage<PublicCodingQuestion[]>(
      PUBLIC_QUESTIONS_KEY,
      INITIAL_PUBLIC_CODING_QUESTIONS
    );
    const hiddenMap = readStorage<Record<string, CodingTestCase[]>>(
      ADMIN_HIDDEN_TESTS_KEY,
      INITIAL_ADMIN_HIDDEN_TEST_CASES
    );
    writeStorage(
      PUBLIC_QUESTIONS_KEY,
      publicItems.filter((item) => item.id !== id)
    );
    delete hiddenMap[id];
    writeStorage(ADMIN_HIDDEN_TESTS_KEY, hiddenMap);
    return this.getAllQuestionsForAdmin(role);
  },
};
