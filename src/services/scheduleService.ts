import { INITIAL_ASSESSMENT_SCHEDULES } from '@/src/data/mockSchedules';
import {
  ScheduleStatus,
  type AssessmentSchedule,
  type User,
} from '@/src/types';
import { studentService } from './portalDataService';

const SCHEDULES_STORAGE_KEY = 'meridian_assessment_schedules_v1';

function readSchedules(): AssessmentSchedule[] {
  try {
    const raw = window.localStorage.getItem(SCHEDULES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AssessmentSchedule[]) : INITIAL_ASSESSMENT_SCHEDULES;
  } catch {
    return INITIAL_ASSESSMENT_SCHEDULES;
  }
}

function writeSchedules(items: AssessmentSchedule[]): void {
  try {
    window.localStorage.setItem(SCHEDULES_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export type SaveSchedulePayload = Omit<
  AssessmentSchedule,
  'id' | 'code' | 'createdAt' | 'updatedAt'
>;

export const scheduleService = {
  getSchedules(): AssessmentSchedule[] {
    return readSchedules().sort(
      (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    );
  },

  getScheduleById(id: string): AssessmentSchedule | undefined {
    return readSchedules().find((s) => s.id === id);
  },

  saveSchedule(
    payload: SaveSchedulePayload,
    existingId?: string
  ): AssessmentSchedule {
    const current = readSchedules();
    const now = new Date().toISOString();

    if (existingId) {
      let updatedItem: AssessmentSchedule | undefined;
      const next = current.map((item) => {
        if (item.id === existingId) {
          updatedItem = { ...item, ...payload, updatedAt: now };
          return updatedItem;
        }
        return item;
      });
      if (updatedItem) {
        writeSchedules(next);
        return updatedItem;
      }
    }

    const created: AssessmentSchedule = {
      ...payload,
      id: `sch-${Date.now()}`,
      code: `SCH-${2601 + current.length}`,
      createdAt: now,
      updatedAt: now,
    };
    writeSchedules([created, ...current]);
    return created;
  },

  deleteSchedule(id: string): AssessmentSchedule[] {
    const updated = readSchedules().filter((item) => item.id !== id);
    writeSchedules(updated);
    return updated.sort(
      (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    );
  },

  /** Computes unique students covered by explicit student IDs or assigned batches. */
  getAssignedStudentCount(schedule: Pick<AssessmentSchedule, 'assignedStudentIds' | 'assignedBatches'>): number {
    const students = studentService.getStudents();
    const matched = new Set<string>();
    const explicit = new Set(schedule.assignedStudentIds);
    const batches = new Set(schedule.assignedBatches);

    students.forEach((student) => {
      if (explicit.has(student.id) || (student.batch && batches.has(student.batch))) {
        matched.add(student.id);
      }
    });

    // Include any explicit IDs that may not be present in the filtered student list
    schedule.assignedStudentIds.forEach((id) => matched.add(id));
    return matched.size;
  },

  /**
   * Student-facing filter: excludes drafts and returns ONLY schedules explicitly
   * assigned to the student by ID or matching batch.
   */
  getAssignedSchedulesForStudent(student: User | null | undefined): AssessmentSchedule[] {
    if (!student) return [];
    return this.getSchedules().filter((schedule) => {
      if (schedule.status === ScheduleStatus.DRAFT) return false;
      const byStudent = schedule.assignedStudentIds.includes(student.id);
      const byBatch = Boolean(
        student.batch && schedule.assignedBatches.includes(student.batch)
      );
      return byStudent || byBatch;
    });
  },
};
