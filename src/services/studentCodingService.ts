import { getStarterTemplate } from '@/src/data/mockCoding';
import {
  ProgrammingLanguage,
  type StudentSafeCodingQuestion,
} from '@/src/types';
import { codingService } from './codingService';

const CODE_DRAFTS_KEY = 'meridian_student_coding_drafts_v1';
const TIMERS_KEY = 'meridian_student_coding_timers_v1';
const SUBMISSIONS_KEY = 'meridian_student_coding_submissions_v1';

const DEFAULT_EXAM_DURATION_MINUTES = 60;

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

export interface SampleCaseRunResult {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  runtimeMs: number;
  memoryMb: number;
  marks: number;
}

export type MockSubmissionStatus =
  | 'Accepted (Simulated)'
  | 'Partially Accepted (Simulated)'
  | 'Compilation Error (Simulated)'
  | 'Runtime Error (Simulated)'
  | 'Wrong Answer (Simulated)';

export interface MockRunResponse {
  mode: 'run';
  simulated: true;
  executedAt: string;
  language: ProgrammingLanguage;
  sampleResults: SampleCaseRunResult[];
  compilationError: string | null;
  runtimeError: string | null;
  passedCount: number;
  totalCount: number;
  totalRuntimeMs: number;
}

export interface MockSubmissionRecord {
  id: string;
  questionId: string;
  studentId: string;
  language: ProgrammingLanguage;
  status: MockSubmissionStatus;
  simulated: true;
  submittedAt: string;
  timeTakenSeconds: number;
  passedTestCases: number;
  totalTestCases: number;
  marksObtained: number;
  maxMarks: number;
  compilationError: string | null;
  runtimeError: string | null;
  sampleResults: SampleCaseRunResult[];
}

function detectMockError(
  language: ProgrammingLanguage,
  code: string
): { compilationError: string | null; runtimeError: string | null } {
  const trimmed = code.trim();
  const nonCommentLines = trimmed
    .split('\n')
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length > 0 &&
        !line.startsWith('#') &&
        !line.startsWith('//') &&
        !line.startsWith('/*') &&
        !line.startsWith('*')
    );

  if (nonCommentLines.length < 3 || trimmed.includes('SYNTAX_ERROR')) {
    const message =
      language === ProgrammingLanguage.PYTHON
        ? 'SyntaxError: invalid syntax (mock check — add solution logic before running)\n  File "solution.py", line 8'
        : language === ProgrammingLanguage.JAVA
          ? 'Main.java:6: error: incomplete statement or missing return (mock check)\n1 error'
          : 'solution.cpp:9:5: error: expected expression before \';\' token (mock check)';
    return { compilationError: message, runtimeError: null };
  }

  if (
    trimmed.includes('RUNTIME_ERROR') ||
    /\/\s*0\b/.test(trimmed) ||
    trimmed.includes('raise ') ||
    trimmed.includes('throw ')
  ) {
    const message =
      language === ProgrammingLanguage.PYTHON
        ? 'ZeroDivisionError: division by zero (simulated runtime exception)\n  File "solution.py", line 9, in solve'
        : language === ProgrammingLanguage.JAVA
          ? 'Exception in thread "main" java.lang.ArithmeticException: / by zero (simulated)\n    at Main.main(Main.java:7)'
          : 'Segmentation fault / SIGFPE raised during execution (simulated exit code 136)';
    return { compilationError: null, runtimeError: message };
  }

  return { compilationError: null, runtimeError: null };
}

function buildMockSampleResults(
  question: StudentSafeCodingQuestion,
  code: string,
  allPassHint: boolean
): SampleCaseRunResult[] {
  const hasRealBody =
    code.includes('print') ||
    code.includes('System.out') ||
    code.includes('cout') ||
    code.includes('return') ||
    allPassHint;

  return question.publicTestCases.map((tc, index) => {
    const passed = allPassHint ? true : index === 0 ? true : hasRealBody && code.length > 140;
    return {
      id: tc.id,
      name: tc.name,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      actualOutput: passed
        ? tc.expectedOutput
        : `${tc.expectedOutput ? '(mismatch — simulated output)' : '(empty)'}`,
      passed,
      runtimeMs: 18 + index * 14,
      memoryMb: 12 + index * 2,
      marks: tc.marks,
    };
  });
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const studentCodingService = {
  /** Reads ONLY published, sanitized coding questions — never touches hidden test cases. */
  getAvailableQuestions(): StudentSafeCodingQuestion[] {
    return codingService.getPublishedQuestionsForStudent();
  },

  getQuestionById(id: string): StudentSafeCodingQuestion | undefined {
    return this.getAvailableQuestions().find((q) => q.id === id);
  },

  getSavedCode(
    questionId: string,
    language: ProgrammingLanguage,
    studentId: string,
    title: string
  ): string {
    const drafts = readStorage<Record<string, string>>(CODE_DRAFTS_KEY, {});
    const key = `${studentId}:${questionId}:${language}`;
    return drafts[key] ?? getStarterTemplate(language, title);
  },

  saveCode(
    questionId: string,
    language: ProgrammingLanguage,
    studentId: string,
    code: string
  ): void {
    const drafts = readStorage<Record<string, string>>(CODE_DRAFTS_KEY, {});
    drafts[`${studentId}:${questionId}:${language}`] = code;
    writeStorage(CODE_DRAFTS_KEY, drafts);
  },

  resetCode(
    questionId: string,
    language: ProgrammingLanguage,
    studentId: string,
    title: string
  ): string {
    const template = getStarterTemplate(language, title);
    this.saveCode(questionId, language, studentId, template);
    return template;
  },

  getOrStartTimer(
    questionId: string,
    studentId: string
  ): { startedAtMs: number; endTimeMs: number } {
    const timers = readStorage<
      Record<string, { startedAtMs: number; endTimeMs: number }>
    >(TIMERS_KEY, {});
    const key = `${studentId}:${questionId}`;
    const existing = timers[key];
    if (existing) return existing;

    const now = Date.now();
    const record = {
      startedAtMs: now,
      endTimeMs: now + DEFAULT_EXAM_DURATION_MINUTES * 60 * 1000,
    };
    timers[key] = record;
    writeStorage(TIMERS_KEY, timers);
    return record;
  },

  getSubmissionsForStudent(studentId: string): MockSubmissionRecord[] {
    const all = readStorage<MockSubmissionRecord[]>(SUBMISSIONS_KEY, []);
    return all.filter((item) => item.studentId === studentId);
  },

  getLatestSubmission(
    questionId: string,
    studentId: string
  ): MockSubmissionRecord | undefined {
    return this.getSubmissionsForStudent(studentId).find(
      (item) => item.questionId === questionId
    );
  },

  /**
   * Simulates running ONLY public sample test cases.
   * Does not compile or execute user code, and never accesses hidden test cases.
   */
  async simulateRunCode(
    question: StudentSafeCodingQuestion,
    language: ProgrammingLanguage,
    code: string
  ): Promise<MockRunResponse> {
    await wait(550);
    const { compilationError, runtimeError } = detectMockError(language, code);

    if (compilationError || runtimeError) {
      return {
        mode: 'run',
        simulated: true,
        executedAt: new Date().toISOString(),
        language,
        sampleResults: [],
        compilationError,
        runtimeError,
        passedCount: 0,
        totalCount: question.publicTestCases.length,
        totalRuntimeMs: 0,
      };
    }

    const forcePass = code.includes('print') || code.includes('System.out') || code.includes('cout');
    const sampleResults = buildMockSampleResults(question, code, forcePass);
    const passedCount = sampleResults.filter((r) => r.passed).length;

    return {
      mode: 'run',
      simulated: true,
      executedAt: new Date().toISOString(),
      language,
      sampleResults,
      compilationError: null,
      runtimeError: null,
      passedCount,
      totalCount: sampleResults.length,
      totalRuntimeMs: sampleResults.reduce((sum, r) => sum + r.runtimeMs, 0),
    };
  },

  /**
   * Simulates grading a submission for UI preview purposes.
   * Does not run real code or inspect hidden test case data.
   */
  async simulateSubmitCode(
    question: StudentSafeCodingQuestion,
    studentId: string,
    language: ProgrammingLanguage,
    code: string,
    timeTakenSeconds: number
  ): Promise<MockSubmissionRecord> {
    await wait(750);
    const { compilationError, runtimeError } = detectMockError(language, code);
    const totalPublic = Math.max(question.publicTestCases.length, 1);

    let status: MockSubmissionStatus;
    let sampleResults: SampleCaseRunResult[] = [];
    let passedTestCases = 0;
    let marksObtained = 0;

    if (compilationError) {
      status = 'Compilation Error (Simulated)';
    } else if (runtimeError) {
      status = 'Runtime Error (Simulated)';
    } else {
      const hasOutputStatement =
        code.includes('print') || code.includes('System.out') || code.includes('cout');
      sampleResults = buildMockSampleResults(question, code, hasOutputStatement);
      passedTestCases = sampleResults.filter((r) => r.passed).length;

      if (passedTestCases === totalPublic) {
        status = 'Accepted (Simulated)';
        marksObtained = question.maxMarks;
      } else if (passedTestCases > 0) {
        status = 'Partially Accepted (Simulated)';
        marksObtained = Math.round((passedTestCases / totalPublic) * question.maxMarks);
      } else {
        status = 'Wrong Answer (Simulated)';
        marksObtained = 0;
      }
    }

    const record: MockSubmissionRecord = {
      id: `sub-${Date.now()}`,
      questionId: question.id,
      studentId,
      language,
      status,
      simulated: true,
      submittedAt: new Date().toISOString(),
      timeTakenSeconds: Math.max(1, Math.round(timeTakenSeconds)),
      passedTestCases,
      totalTestCases: question.publicTestCases.length,
      marksObtained,
      maxMarks: question.maxMarks,
      compilationError,
      runtimeError,
      sampleResults,
    };

    const all = readStorage<MockSubmissionRecord[]>(SUBMISSIONS_KEY, []);
    writeStorage(SUBMISSIONS_KEY, [record, ...all]);
    return record;
  },
};
