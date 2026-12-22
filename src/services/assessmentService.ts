import { MOCK_ASSESSMENTS } from '@/src/data/mockAssessments';
import { MOCK_COURSES } from '@/src/data/mockCourses';
import { MOCK_SUBMISSIONS } from '@/src/data/mockSubmissions';
import {
  AssessmentStatus,
  SubmissionStatus,
  type Assessment,
  type Course,
  type Submission,
} from '@/src/types';
import type { CreateAssessmentFormValues } from '@/src/utils/validation';

const ASSESSMENTS_KEY = 'meridian_assessments_v1';
const SUBMISSIONS_KEY = 'meridian_submissions_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export const assessmentService = {
  getCourses(): Course[] {
    return MOCK_COURSES;
  },

  getAssessments(): Assessment[] {
    return readStorage<Assessment[]>(ASSESSMENTS_KEY, MOCK_ASSESSMENTS);
  },

  createAssessment(values: CreateAssessmentFormValues): Assessment {
    const current = this.getAssessments();
    const course = MOCK_COURSES.find((c) => c.id === values.courseId) ?? MOCK_COURSES[0];
    const nextNum = 2609 + current.length;
    const created: Assessment = {
      id: `asm-${Date.now()}`,
      code: `ASM-${nextNum}`,
      title: values.title,
      courseId: course.id,
      courseCode: course.code,
      courseName: course.name,
      type: values.type,
      status: values.status,
      dueDate: new Date(values.dueDate).toISOString(),
      durationMinutes: values.durationMinutes ?? 0,
      totalPoints: values.totalPoints,
      weightPercent: values.weightPercent,
      submissionsCount: 0,
      totalStudents: course.enrolledCount,
      instructions: values.instructions,
    };
    const updated = [created, ...current];
    writeStorage(ASSESSMENTS_KEY, updated);
    return created;
  },

  updateAssessmentStatus(id: string, status: AssessmentStatus): Assessment[] {
    const updated = this.getAssessments().map((item) =>
      item.id === id ? { ...item, status } : item
    );
    writeStorage(ASSESSMENTS_KEY, updated);
    return updated;
  },

  deleteAssessment(id: string): Assessment[] {
    const updated = this.getAssessments().filter((item) => item.id !== id);
    writeStorage(ASSESSMENTS_KEY, updated);
    return updated;
  },

  getSubmissions(): Submission[] {
    return readStorage<Submission[]>(SUBMISSIONS_KEY, MOCK_SUBMISSIONS);
  },

  gradeSubmission(
    id: string,
    score: number,
    feedback: string,
    reviewer: string
  ): Submission[] {
    const updated = this.getSubmissions().map((item) =>
      item.id === id
        ? {
            ...item,
            score,
            feedback,
            reviewer,
            status: SubmissionStatus.GRADED,
          }
        : item
    );
    writeStorage(SUBMISSIONS_KEY, updated);
    return updated;
  },

  resetSampleData(): void {
    writeStorage(ASSESSMENTS_KEY, MOCK_ASSESSMENTS);
    writeStorage(SUBMISSIONS_KEY, MOCK_SUBMISSIONS);
  },
};
