import type { AssessmentStatus } from './assessment';

export enum QuestionType {
  SINGLE_CHOICE = 'Single Correct',
  MULTIPLE_CHOICE = 'Multiple Correct',
  TRUE_FALSE = 'True or False',
  IMAGE_BASED = 'Image-based',
}

export enum DifficultyLevel {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard',
}

export interface McqOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface McqQuestion {
  id: string;
  prompt: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  category: string;
  marks: number;
  negativeMarking: boolean;
  negativeMarksValue: number;
  imageUrl?: string;
  imageCaption?: string;
  explanation?: string;
  options: McqOption[];
  createdAt: string;
}

export interface QuestionCategory {
  id: string;
  name: string;
  description: string;
}

export interface McqAssignmentConfig {
  studentIds: string[];
  batches: string[];
  departments: string[];
  sections: string[];
}

export enum ResultReleaseMode {
  IMMEDIATE = 'Immediate',
  AFTER_END_DATE = 'After End Date',
  MANUAL = 'Instructor Release',
}

export interface McqAssessment {
  id: string;
  code: string;
  title: string;
  subject: string;
  description: string;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  totalMarks: number;
  startDate: string;
  endDate: string;
  status: AssessmentStatus;
  questions: McqQuestion[];
  assignment: McqAssignmentConfig;
  passPercentage?: number;
  resultReleaseMode?: ResultReleaseMode;
  resultsReleased?: boolean;
  resultReleaseDate?: string;
  createdAt: string;
}

/** Student-safe option projection that intentionally omits `isCorrect`. */
export interface StudentExamOption {
  id: string;
  text: string;
}

/** Student-safe question projection that omits correct answers and explanations. */
export interface StudentExamQuestion {
  id: string;
  prompt: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  category: string;
  marks: number;
  negativeMarking: boolean;
  negativeMarksValue: number;
  imageUrl?: string;
  imageCaption?: string;
  options: StudentExamOption[];
}

export interface StudentExamSession {
  assessmentId: string;
  studentId: string;
  startedAt: string;
  endTimeMs: number;
  currentIndex: number;
  /** Map of questionId -> selected optionIds */
  answers: Record<string, string[]>;
  markedForReview: string[];
}

export interface StudentQuestionOutcome {
  questionId: string;
  selectedOptionIds: string[];
  status: 'correct' | 'incorrect' | 'unanswered';
  marksAwarded: number;
}

export interface StudentMcqAttempt {
  id: string;
  assessmentId: string;
  studentId: string;
  startedAt: string;
  submittedAt: string;
  timeTakenSeconds: number;
  autoSubmitted: boolean;
  answers: Record<string, string[]>;
  markedForReview: string[];
  questionOutcomes: StudentQuestionOutcome[];
  totalMarks: number;
  marksObtained: number;
  negativeDeduction: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  percentage: number;
  passPercentage: number;
  passed: boolean;
}

