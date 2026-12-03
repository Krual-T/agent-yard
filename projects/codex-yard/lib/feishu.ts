export interface FeishuAccount {
  name: string;
  organization?: string;
  avatarUrl?: string;
}

export type FeishuStatus =
  | { state: 'unconfigured' | 'disconnected' }
  | { state: 'connected' | 'reconnect'; account: FeishuAccount };

export interface FeishuEvent {
  id: string;
  title: string;
  start: number | string;
  end: number | string;
  url?: string;
}
