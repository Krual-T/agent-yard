export interface FeishuAccount {
  name: string;
  organization?: string;
  avatarUrl?: string;
  taskAccess?: true;
}

export type FeishuStatus =
  | { state: 'unconfigured' | 'disconnected' }
  | { state: 'connected' | 'reconnect'; account: FeishuAccount };

export interface FeishuAuthorization {
  id: string;
  url: string;
  retryAfterMs: number;
}

export type FeishuAuthorizationResult =
  | { state: 'pending'; retryAfterMs: number }
  | { state: 'connected' };

export interface FeishuEvent {
  id: string;
  title: string;
  start: number | string;
  end: number | string;
  url?: string;
}

export interface FeishuTask {
  id: string;
  title: string;
  description: string;
  due?: number | string;
  url: string;
}

export interface FeishuTasks {
  items: FeishuTask[];
  nextPageToken?: string;
}
