export interface CodeupAccount {
  organizationId: string;
  name: string;
}

export type CodeupStatus =
  | { state: 'disconnected' }
  | { state: 'connected' | 'reconnect'; account: CodeupAccount };

export type CodeupView = 'all' | 'review' | 'opened';
export type CodeupStateFilter = 'opened' | 'merged' | 'closed';

export interface CodeupChange {
  id: string;
  title: string;
  repository: string;
  source: string;
  target: string;
  author: string;
  updatedAt: string;
  state: string;
  draft: boolean;
  url?: string;
}

export interface CodeupChanges {
  items: CodeupChange[];
  nextPage?: number;
}

export interface CodeupChangeDetail {
  description: string;
  status: string;
  conflictStatus: string;
  requirementsPass?: boolean;
  reviewers: { name: string; status: 'approved' | 'not-approved' | 'reviewed' | 'pending' }[];
  totalComments?: number;
  unresolvedComments?: number;
}

export interface CodeupChangeFile {
  path: string;
  previousPath?: string;
  kind: 'added' | 'deleted' | 'renamed' | 'modified';
  binary: boolean;
  additions?: number;
  deletions?: number;
}

export interface CodeupChangeFiles {
  files: CodeupChangeFile[];
  total: number;
  additions?: number;
  deletions?: number;
}
