import type { AssessmentStatus } from './assessment';
import type { DifficultyLevel } from './mcq';

export enum ProgrammingLanguage {
  PYTHON = 'Python',
  JAVA = 'Java',
  CPP = 'C++',
}

export type TestCaseVisibility = 'public' | 'hidden';

export interface CodingTestCase {
  id: string;
  name: string;
  input: string;
  expectedOutput: string;
  marks: number;
  enabled: boolean;
  visibility: TestCaseVisibility;
}

/** Public-safe portion of a coding question (contains zero hidden test cases). */
export interface PublicCodingQuestion {
  id: string;
  code: string;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  languages: ProgrammingLanguage[];
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  timeLimitSeconds: number;
  memoryLimitMb: number;
  maxMarks: number;
  publicTestCases: CodingTestCase[];
  status: AssessmentStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * Full admin-only coding question model combining public definition
 * with separately stored hidden test cases.
 */
export interface CodingQuestion extends PublicCodingQuestion {
  hiddenTestCases: CodingTestCase[];
}

/**
 * Student-facing projection that intentionally excludes all hidden test case
 * data and disabled public test cases.
 */
export interface StudentSafeCodingQuestion {
  id: string;
  code: string;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  languages: ProgrammingLanguage[];
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  sampleInput: string;
  sampleOutput: string;
  timeLimitSeconds: number;
  memoryLimitMb: number;
  maxMarks: number;
  publicTestCases: Array<{
    id: string;
    name: string;
    input: string;
    expectedOutput: string;
    marks: number;
  }>;
}
