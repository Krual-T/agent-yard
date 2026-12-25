export interface FeishuAccount { name: string; organization?: string; avatarUrl?: string; taskAccess?: true; documentAccess?: true; documentSearchAccess?: true; selectorAccess?: true; memberProfileAccess?: true }
export type FeishuStatus = { state: 'unconfigured' | 'disconnected' } | { state: 'connected' | 'reconnect'; account: FeishuAccount };
export interface FeishuAuthorization { id: string; url: string; retryAfterMs: number }
export type FeishuAuthorizationResult = { state: 'pending'; retryAfterMs: number } | { state: 'connected' };
export interface FeishuEvent {
  id: string;
  title: string;
  start: number | string;
  end: number | string;
  url?: string;
  recurringEventId?: string;
  organizerName?: string;
  meetingUrl?: string;
  rsvpStatus?: 'accept' | 'tentative' | 'decline' | 'needs_action';
}
export interface FeishuTask { id: string; title: string; description: string; due?: number | string; url: string }
export interface FeishuTasks { items: FeishuTask[]; nextPageToken?: string }
export type FeishuWebComponentKind = 'selector' | 'profile';
export interface FeishuComponentSignature<T extends string> { openId: string; appId: string; timestamp: number; nonceStr: string; url: string; signature: string; jsApiList: [T] }
export interface FeishuDocumentPreview { src: string; auth: FeishuComponentSignature<'DocsComponent'> }
export interface FeishuWebComponent { auth: FeishuComponentSignature<'selector' | 'user_profile'>; member?: string }
export interface FeishuDocumentSearch { items: { title: string; url: string; snippet?: string }[]; nextPageToken?: string }
