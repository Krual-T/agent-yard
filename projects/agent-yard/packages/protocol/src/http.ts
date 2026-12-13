/** The public configuration transport used by the pinned renderer's httpFetch RPC. */
export interface HttpRequest {
  url: string;
  method: string;
  headers?: Record<string, string>;
  body?: string | Uint8Array;
  keepalive?: boolean;
  returnErrorResponse?: boolean;
}

export interface HttpWireRequest extends Omit<HttpRequest, 'body'> {
  body?: string | number[];
}

export interface HttpFailure {
  error: string;
  status: number;
  responseStatus: null;
  errorKind: 'network';
}

// These endpoints use the renderer's public Statsig client key. They require no
// Codex token; the desktop host explicitly excludes ab.chatgpt.com from auth.
