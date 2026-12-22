export type ThemePreference = 'light' | 'dark' | 'system';

export type NotificationType =
  | 'assessment_published'
  | 'assessment_reminder'
  | 'assessment_deadline'
  | 'results_published'
  | 'project_feedback'
  | 'account';

export interface PortalNotification {
  id: string;
  role: 'admin' | 'student' | 'both';
  recipientId?: string;
  type: NotificationType;
  title: string;
  description: string;
  createdAt: string;
  read: boolean;
  href: string;
}

export interface NotificationPreferences {
  assessmentPublished: boolean;
  assessmentReminder: boolean;
  assessmentDeadline: boolean;
  resultsPublished: boolean;
  projectFeedback: boolean;
  accountNotifications: boolean;
  emailDigest: boolean;
}

export interface InstitutionSettings {
  institutionName: string;
  shortName: string;
  domain: string;
  academicTerm: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  timezone: string;
  passingPercentage: number;
  maxLoginAttempts: number;
}
