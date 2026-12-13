export type NotificationKind = 'completed' | 'failed' | 'waiting';
export type NotificationPreferences = Record<NotificationKind, boolean>;
export const defaultNotificationPreferences: NotificationPreferences = { completed: true, failed: true, waiting: true };
