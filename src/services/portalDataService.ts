import { MOCK_STUDENTS } from '@/src/data/mockUsers';
import {
  PERFORMANCE_TREND_DATA,
  SCORE_DISTRIBUTION_DATA,
  STUDENT_TERM_PROGRESS,
  SUBJECT_PERFORMANCE_DATA,
} from '@/src/data/mockAnalytics';
import { buildStudentDetailedProfile } from '@/src/data/mockStudentDetails';
import { AccountStatus, UserRole, type User } from '@/src/types';
import type { StudentFormValues } from '@/src/utils/validation';

const STUDENTS_STORAGE_KEY = 'meridian_students_directory_v1';

function readStudents(): User[] {
  try {
    const raw = window.localStorage.getItem(STUDENTS_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as User[];
    }
  } catch {
    // ignore storage errors
  }
  return MOCK_STUDENTS;
}

function writeStudents(students: User[]): void {
  try {
    window.localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(students));
  } catch {
    // ignore storage errors
  }
}

export const studentService = {
  getStudents(): User[] {
    return readStudents();
  },

  getStudentById(id: string): User | undefined {
    return readStudents().find((s) => s.id === id || s.studentId === id);
  },

  getStudentDetail(id: string) {
    const student = this.getStudentById(id);
    if (!student) return null;
    return {
      student,
      detail: buildStudentDetailedProfile(student),
    };
  },

  createStudent(values: StudentFormValues): User {
    const current = readStudents();
    const normalizedEmail = values.email.trim().toLowerCase();
    const normalizedStudentId = values.studentId.trim().toUpperCase();

    if (current.some((s) => s.studentId?.toUpperCase() === normalizedStudentId)) {
      throw new Error(`Student ID ${normalizedStudentId} already exists.`);
    }
    if (current.some((s) => s.email.toLowerCase() === normalizedEmail)) {
      throw new Error(`Email ${normalizedEmail} is already registered.`);
    }

    const newStudent: User = {
      id: `stu-${Date.now()}`,
      studentId: normalizedStudentId,
      name: values.name.trim(),
      email: normalizedEmail,
      role: UserRole.STUDENT,
      department: values.department,
      year: values.year,
      section: values.section,
      batch: values.batch,
      accountStatus: values.accountStatus,
      phone: values.phone?.trim() || '+1 (555) 000-0100',
      advisor: 'Faculty Advisor Assigned',
      cohort: `Fall 2026 · ${values.year}`,
      gpa: 3.4,
      attendanceRate: 95,
      standing: 'Good Standing',
      enrolledCourses: ['CS-301', 'STAT-210'],
      lastActive: new Date().toISOString(),
    };

    const updated = [newStudent, ...current];
    writeStudents(updated);
    return newStudent;
  },

  updateStudent(id: string, values: StudentFormValues): User[] {
    const current = readStudents();
    const normalizedEmail = values.email.trim().toLowerCase();
    const normalizedStudentId = values.studentId.trim().toUpperCase();

    if (
      current.some(
        (s) => s.id !== id && s.studentId?.toUpperCase() === normalizedStudentId
      )
    ) {
      throw new Error(`Student ID ${normalizedStudentId} is already assigned to another student.`);
    }
    if (
      current.some((s) => s.id !== id && s.email.toLowerCase() === normalizedEmail)
    ) {
      throw new Error(`Email ${normalizedEmail} is already used by another student.`);
    }

    const updated = current.map((student) =>
      student.id === id
        ? {
            ...student,
            studentId: normalizedStudentId,
            name: values.name.trim(),
            email: normalizedEmail,
            department: values.department,
            year: values.year,
            section: values.section,
            batch: values.batch,
            accountStatus: values.accountStatus,
            phone: values.phone?.trim() || student.phone,
            cohort: `Fall 2026 · ${values.year}`,
          }
        : student
    );

    writeStudents(updated);
    return updated;
  },

  toggleStudentStatus(id: string, nextStatus: AccountStatus): User[] {
    const updated = readStudents().map((student) =>
      student.id === id ? { ...student, accountStatus: nextStatus } : student
    );
    writeStudents(updated);
    return updated;
  },

  bulkImportStudents(rows: StudentFormValues[]): {
    importedCount: number;
    skippedCount: number;
    students: User[];
  } {
    const current = readStudents();
    const existingIds = new Set(current.map((s) => s.studentId?.toUpperCase()));
    const existingEmails = new Set(current.map((s) => s.email.toLowerCase()));

    const additions: User[] = [];
    let skippedCount = 0;

    rows.forEach((row, idx) => {
      const sId = row.studentId.trim().toUpperCase();
      const email = row.email.trim().toLowerCase();
      if (!sId || !email || existingIds.has(sId) || existingEmails.has(email)) {
        skippedCount += 1;
        return;
      }
      existingIds.add(sId);
      existingEmails.add(email);
      additions.push({
        id: `stu-imp-${Date.now()}-${idx}`,
        studentId: sId,
        name: row.name.trim(),
        email,
        role: UserRole.STUDENT,
        department: row.department,
        year: row.year,
        section: row.section,
        batch: row.batch,
        accountStatus: row.accountStatus,
        phone: row.phone?.trim() || '+1 (555) 000-0199',
        advisor: 'Faculty Advisor Assigned',
        cohort: `Fall 2026 · ${row.year}`,
        gpa: 3.3,
        attendanceRate: 93,
        standing: 'Good Standing',
        enrolledCourses: ['CS-301', 'STAT-210'],
        lastActive: new Date().toISOString(),
      });
    });

    const updated = [...additions, ...current];
    writeStudents(updated);
    return {
      importedCount: additions.length,
      skippedCount,
      students: updated,
    };
  },
};

export const analyticsService = {
  getPerformanceTrend() {
    return PERFORMANCE_TREND_DATA;
  },

  getScoreDistribution() {
    return SCORE_DISTRIBUTION_DATA;
  },

  getSubjectPerformance() {
    return SUBJECT_PERFORMANCE_DATA;
  },

  getStudentProgress() {
    return STUDENT_TERM_PROGRESS;
  },
};
