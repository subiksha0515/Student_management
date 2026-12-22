export enum UserRole {
  ADMIN = 'admin',
  STUDENT = 'student',
}

export enum AccountStatus {
  ACTIVE = 'Active',
  INACTIVE = 'Inactive',
}

export type AcademicYear = '1st Year' | '2nd Year' | '3rd Year' | '4th Year';
export type StudentSection = 'A' | 'B' | 'C';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  department: string;
  title?: string;
  studentId?: string;
  year?: AcademicYear;
  section?: StudentSection;
  batch?: string;
  accountStatus?: AccountStatus;
  phone?: string;
  advisor?: string;
  cohort?: string;
  gpa?: number;
  enrolledCourses?: string[];
  standing?: 'Good Standing' | 'Honors' | 'Academic Review';
  attendanceRate?: number;
  lastActive: string;
}
