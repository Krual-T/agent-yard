export interface CodeupAccount {
  organizationId: string;
  name: string;
}

export type CodeupStatus =
  | { state: 'disconnected' }
  | { state: 'connected' | 'reconnect'; account: CodeupAccount };

export type CodeupView = 'review' | 'opened';

export interface CodeupChange {
  id: string;
  title: string;
  repository: string;
  source: string;
  target: string;
  author: string;
  updatedAt: string;
  draft: boolean;
  url?: string;
}

export interface CodeupChanges {
  items: CodeupChange[];
  nextPage?: number;
}
