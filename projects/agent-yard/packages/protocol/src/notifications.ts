export type NotificationKind = 'completed' | 'failed' | 'waiting';
export type NotificationPreferences = Record<NotificationKind, boolean>;
export const defaultNotificationPreferences: NotificationPreferences = { completed: true, failed: true, waiting: true };
export interface BrowserNotification {
  id: string; title: string; body: string; url: string; kind: NotificationKind | 'test';
}
