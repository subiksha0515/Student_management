import { z } from 'zod';
import { AccountStatus, AssessmentStatus, AssessmentType } from '@/src/types';

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Enter a valid administrator email address.'),
  password: z
    .string()
    .min(1, 'Password is required.')
    .min(6, 'Password must be at least 6 characters.'),
  rememberMe: z.boolean().default(true),
});

export type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

const STUDENT_ID_PATTERN = /^[A-Za-z]{2,5}-\d{4}-\d{3,6}$/;

export const studentLoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Enter your Student ID or registered email.')
    .refine(
      (value) =>
        z.string().email().safeParse(value).success ||
        STUDENT_ID_PATTERN.test(value),
      'Enter a valid email address or Student ID (e.g., MRD-2026-0412).'
    ),
  password: z
    .string()
    .min(1, 'Password is required.')
    .min(6, 'Password must be at least 6 characters.'),
  rememberMe: z.boolean().default(true),
});

export type StudentLoginFormValues = z.infer<typeof studentLoginSchema>;

export const forgotPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Enter your registered email address or Student ID.')
    .refine(
      (value) =>
        z.string().email().safeParse(value).success ||
        STUDENT_ID_PATTERN.test(value),
      'Enter a valid email address or Student ID (e.g., MRD-2026-0412).'
    ),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

/** Public registration is strictly for students; admin accounts are provisioned internally. */
export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name.'),
    email: z
      .string()
      .trim()
      .min(1, 'Institutional email is required.')
      .email('Enter a valid institutional email address.'),
    department: z.string().trim().min(2, 'Select a department.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const createAssessmentSchema = z.object({
  title: z.string().trim().min(4, 'Assessment title must be at least 4 characters.').max(100),
  courseId: z.string().min(1, 'Select a course.'),
  type: z.nativeEnum(AssessmentType),
  status: z.nativeEnum(AssessmentStatus),
  dueDate: z.string().min(1, 'Choose a due date.'),
  totalPoints: z.coerce
    .number()
    .finite()
    .min(10, 'Total points must be at least 10.')
    .max(500, 'Total points cannot exceed 500.'),
  weightPercent: z.coerce
    .number()
    .finite()
    .min(1, 'Weight must be at least 1%.')
    .max(60, 'Weight cannot exceed 60%.'),
  durationMinutes: z.coerce
    .number()
    .finite()
    .min(0)
    .max(360)
    .optional(),
  instructions: z
    .string()
    .trim()
    .min(12, 'Add brief instructions (at least 12 characters).')
    .max(1000),
});

export type CreateAssessmentFormValues = z.infer<typeof createAssessmentSchema>;

export const gradeSubmissionSchema = z.object({
  score: z.coerce.number().finite().min(0, 'Score cannot be negative.'),
  feedback: z
    .string()
    .trim()
    .min(5, 'Include brief constructive feedback.')
    .max(800),
});

export type GradeSubmissionFormValues = z.infer<typeof gradeSubmissionSchema>;

export const profileSettingsSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.'),
  email: z.string().trim().email('Enter a valid email address.'),
  department: z.string().trim().min(2, 'Department is required.'),
  title: z.string().trim().optional(),
});

export type ProfileSettingsFormValues = z.infer<typeof profileSettingsSchema>;

export const studentFormSchema = z.object({
  studentId: z
    .string()
    .trim()
    .min(3, 'Student ID is required.')
    .regex(
      /^[A-Za-z]{2,5}-\d{4}-\d{3,6}$/,
      'Use format like MRD-2026-0512.'
    ),
  name: z.string().trim().min(2, 'Full name is required.').max(80),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Enter a valid email address.'),
  department: z.string().trim().min(2, 'Select a department.'),
  year: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year']),
  section: z.enum(['A', 'B', 'C']),
  batch: z.string().trim().min(4, 'Select a batch.'),
  accountStatus: z.nativeEnum(AccountStatus),
  phone: z.string().trim().optional(),
});

export type StudentFormValues = z.infer<typeof studentFormSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: z
      .string()
      .min(8, 'New password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/\d/, 'Include at least one number.'),
    confirmPassword: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const institutionSettingsSchema = z.object({
  institutionName: z.string().trim().min(3, 'Institution name is required.').max(120),
  shortName: z.string().trim().min(2, 'Short name is required.').max(40),
  domain: z.string().trim().min(3, 'Enter a valid domain (e.g., meridian.edu).'),
  academicTerm: z.string().trim().min(3, 'Active academic term is required.'),
  supportEmail: z.string().trim().email('Enter a valid support email address.'),
  supportPhone: z.string().trim().min(6, 'Enter a valid support phone number.'),
  address: z.string().trim().min(6, 'Enter the institutional address.'),
  timezone: z.string().min(1, 'Select a timezone.'),
  passingPercentage: z.coerce
    .number()
    .finite()
    .min(30, 'Passing threshold must be at least 30%.')
    .max(90, 'Passing threshold cannot exceed 90%.'),
  maxLoginAttempts: z.coerce
    .number()
    .finite()
    .min(3, 'Minimum 3 attempts.')
    .max(12, 'Maximum 12 attempts.'),
});

export type InstitutionSettingsFormValues = z.infer<typeof institutionSettingsSchema>;


