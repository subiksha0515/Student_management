import {
  DEFAULT_ADMIN_NOTIFICATION_PREFS,
  DEFAULT_INSTITUTION_SETTINGS,
  DEFAULT_STUDENT_NOTIFICATION_PREFS,
  INITIAL_PORTAL_NOTIFICATIONS,
} from '@/src/data/mockPortalSettings';
import type {
  InstitutionSettings,
  NotificationPreferences,
  PortalNotification,
} from '@/src/types';

const INSTITUTION_STORAGE_KEY = 'meridian_institution_settings_v1';
const NOTIFICATIONS_STORAGE_KEY = 'meridian_notifications_v1';
const NOTIF_PREFS_PREFIX = 'meridian_notification_prefs_v1_';

const PORTAL_SETTINGS_EVENT = 'meridian:portal-settings-changed';

function emitChange() {
  window.dispatchEvent(new CustomEvent(PORTAL_SETTINGS_EVENT));
}

export function subscribePortalSettings(listener: () => void): () => void {
  window.addEventListener(PORTAL_SETTINGS_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(PORTAL_SETTINGS_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
  emitChange();
}

export const settingsService = {
  getInstitutionSettings(): InstitutionSettings {
    return {
      ...DEFAULT_INSTITUTION_SETTINGS,
      ...readJson<Partial<InstitutionSettings>>(INSTITUTION_STORAGE_KEY, {}),
    };
  },

  saveInstitutionSettings(next: InstitutionSettings): InstitutionSettings {
    writeJson(INSTITUTION_STORAGE_KEY, next);
    return next;
  },

  getNotificationPreferences(role: 'admin' | 'student'): NotificationPreferences {
    const defaults =
      role === 'admin'
        ? DEFAULT_ADMIN_NOTIFICATION_PREFS
        : DEFAULT_STUDENT_NOTIFICATION_PREFS;
    return {
      ...defaults,
      ...readJson<Partial<NotificationPreferences>>(`${NOTIF_PREFS_PREFIX}${role}`, {}),
    };
  },

  saveNotificationPreferences(
    role: 'admin' | 'student',
    prefs: NotificationPreferences
  ): NotificationPreferences {
    writeJson(`${NOTIF_PREFS_PREFIX}${role}`, prefs);
    return prefs;
  },

  getAllNotifications(): PortalNotification[] {
    return readJson<PortalNotification[]>(
      NOTIFICATIONS_STORAGE_KEY,
      INITIAL_PORTAL_NOTIFICATIONS
    );
  },

  getNotificationsForRole(role: 'admin' | 'student'): PortalNotification[] {
    return this.getAllNotifications()
      .filter((n) => n.role === role || n.role === 'both')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  getUnreadCount(role: 'admin' | 'student'): number {
    return this.getNotificationsForRole(role).filter((n) => !n.read).length;
  },

  markNotificationRead(id: string): void {
    const updated = this.getAllNotifications().map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    writeJson(NOTIFICATIONS_STORAGE_KEY, updated);
  },

  markAllNotificationsRead(role: 'admin' | 'student'): void {
    const updated = this.getAllNotifications().map((n) =>
      n.role === role || n.role === 'both' ? { ...n, read: true } : n
    );
    writeJson(NOTIFICATIONS_STORAGE_KEY, updated);
  },

  deleteNotification(id: string): void {
    const updated = this.getAllNotifications().filter((n) => n.id !== id);
    writeJson(NOTIFICATIONS_STORAGE_KEY, updated);
  },

  resetNotifications(): void {
    writeJson(NOTIFICATIONS_STORAGE_KEY, INITIAL_PORTAL_NOTIFICATIONS);
  },

  async changePasswordMock(payload: {
    currentPassword: string;
    newPassword: string;
  }): Promise<void> {
    await new Promise((resolve) => window.setTimeout(resolve, 600));
    if (payload.currentPassword !== 'password123') {
      throw new Error('Current password is incorrect. (Demo password: password123)');
    }
    if (payload.newPassword === payload.currentPassword) {
      throw new Error('New password must be different from your current password.');
    }
  },
};
