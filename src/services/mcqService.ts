import {
  INITIAL_MCQ_ASSESSMENTS,
  INITIAL_QUESTION_BANK,
  INITIAL_QUESTION_CATEGORIES,
} from '@/src/data/mockMcq';
import type {
  McqAssessment,
  McqQuestion,
  QuestionCategory,
} from '@/src/types';

const ASSESSMENTS_KEY = 'meridian_mcq_assessments_v2';
const QUESTION_BANK_KEY = 'meridian_question_bank_v1';
const CATEGORIES_KEY = 'meridian_question_categories_v1';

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

export const mcqService = {
  /* MCQ Assessments */
  getAssessments(): McqAssessment[] {
    return readStorage<McqAssessment[]>(ASSESSMENTS_KEY, INITIAL_MCQ_ASSESSMENTS);
  },

  getAssessmentById(id: string): McqAssessment | undefined {
    return this.getAssessments().find((a) => a.id === id);
  },

  saveAssessment(
    payload: Omit<McqAssessment, 'id' | 'code' | 'createdAt'>,
    existingId?: string
  ): McqAssessment {
    const current = this.getAssessments();
    if (existingId) {
      let updatedItem: McqAssessment | undefined;
      const updated = current.map((item) => {
        if (item.id === existingId) {
          updatedItem = { ...item, ...payload };
          return updatedItem;
        }
        return item;
      });
      writeStorage(ASSESSMENTS_KEY, updated);
      if (updatedItem) return updatedItem;
    }

    const created: McqAssessment = {
      ...payload,
      id: `mcq-${Date.now()}`,
      code: `MCQ-${2604 + current.length}`,
      createdAt: new Date().toISOString(),
    };
    writeStorage(ASSESSMENTS_KEY, [created, ...current]);
    return created;
  },

  deleteAssessment(id: string): McqAssessment[] {
    const updated = this.getAssessments().filter((a) => a.id !== id);
    writeStorage(ASSESSMENTS_KEY, updated);
    return updated;
  },

  /* Question Bank */
  getQuestions(): McqQuestion[] {
    return readStorage<McqQuestion[]>(QUESTION_BANK_KEY, INITIAL_QUESTION_BANK);
  },

  saveQuestion(
    question: Omit<McqQuestion, 'id' | 'createdAt'>,
    existingId?: string
  ): McqQuestion {
    const current = this.getQuestions();
    if (existingId) {
      let saved: McqQuestion | undefined;
      const updated = current.map((q) => {
        if (q.id === existingId) {
          saved = { ...q, ...question };
          return saved;
        }
        return q;
      });
      writeStorage(QUESTION_BANK_KEY, updated);
      if (saved) return saved;
    }
    const created: McqQuestion = {
      ...question,
      id: `qb-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    writeStorage(QUESTION_BANK_KEY, [created, ...current]);
    return created;
  },

  deleteQuestion(id: string): McqQuestion[] {
    const updated = this.getQuestions().filter((q) => q.id !== id);
    writeStorage(QUESTION_BANK_KEY, updated);
    return updated;
  },

  /* Categories */
  getCategories(): QuestionCategory[] {
    return readStorage<QuestionCategory[]>(CATEGORIES_KEY, INITIAL_QUESTION_CATEGORIES);
  },

  addCategory(name: string, description: string): QuestionCategory {
    const current = this.getCategories();
    if (current.some((c) => c.name.toLowerCase() === name.trim().toLowerCase())) {
      throw new Error(`Category "${name.trim()}" already exists.`);
    }
    const created: QuestionCategory = {
      id: `cat-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || 'Custom question category.',
    };
    writeStorage(CATEGORIES_KEY, [...current, created]);
    return created;
  },

  deleteCategory(id: string): QuestionCategory[] {
    const updated = this.getCategories().filter((c) => c.id !== id);
    writeStorage(CATEGORIES_KEY, updated);
    return updated;
  },
};
