/** App 26.1013.40934's AppHost.services.terminal contract. */
export interface TerminalCreate {
  sessionId: string;
  hostId?: string | null;
  cwd?: string | null;
  conversationId?: string;
  environmentId?: string | null;
  cols?: number;
  rows?: number;
}
export interface TerminalSnapshot { cwd: string; shell: string; buffer: string; truncated: boolean }
export type TerminalEvent =
  | { type: 'attached'; sessionId: string; cwd: string; shell: string }
  | { type: 'data'; sessionId: string; data: string }
  | { type: 'init-log'; sessionId: string; log: string }
  | { type: 'exit'; sessionId: string; code: number | null; signal: string | null; error?: string }
  | { type: 'error'; sessionId: string; message: string }
  | { type: 'input-status'; sessionId: string; error: string | null };
export type TerminalOperation = 'create' | 'attach' | 'attachExisting' | 'close' | 'write' | 'resize' | 'getShellCwd' | 'getThreadSnapshot';
