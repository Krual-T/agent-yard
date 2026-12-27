import type {
  AcpFollowUpMode,
  AcpPermissionPolicy,
  AcpPromptAttachment,
  AcpQueuedPrompt,
  AcpSessionInfo,
} from '@agent-yard/agent-core';
import {
  deleteAcpQueuedPrompt,
  forkAcpSession,
  sendAcpPrompt,
  setAcpConfigOption,
  setAcpModel,
  setAcpPermissionPolicy,
  setAcpPlanMode,
} from './acp-client.ts';

export interface AcpSidechatOverrides {
  modelId?: string | null;
  thoughtLevel?: string | null;
  permissionPolicy?: AcpPermissionPolicy;
  planMode?: boolean;
}

export interface AcpSidechatDraftState {
  session: AcpSessionInfo | null;
  applied: AcpSidechatOverrides;
}

export interface AcpSidechatFlowClient {
  forkSession(
    parentId: string,
    options: {
      cwd?: string;
      harnessId?: string;
      title?: string;
      projectId?: string | null;
      sidechat: true;
      modelId?: string;
      thoughtLevel?: string;
      permissionPolicy?: AcpPermissionPolicy;
      planMode?: boolean;
    },
  ): Promise<AcpSessionInfo>;
  sendPrompt(
    sessionId: string,
    text: string,
    attachments?: AcpPromptAttachment[],
    mode?: AcpFollowUpMode,
    harnessId?: string,
  ): Promise<unknown>;
  deleteQueuedPrompt(
    sessionId: string,
    itemId: string,
    harnessId?: string,
  ): Promise<{ deleted: boolean; item?: AcpQueuedPrompt }>;
  setModel(sessionId: string, modelId: string, harnessId?: string): Promise<unknown>;
  setConfigOption(sessionId: string, configId: string, value: string, harnessId?: string): Promise<unknown>;
  setPermissionPolicy(sessionId: string, policy: AcpPermissionPolicy, harnessId?: string): Promise<unknown>;
  setPlanMode(sessionId: string, enabled: boolean, harnessId?: string): Promise<unknown>;
}

const defaultClient: AcpSidechatFlowClient = {
  forkSession: forkAcpSession,
  sendPrompt: sendAcpPrompt,
  deleteQueuedPrompt: deleteAcpQueuedPrompt,
  setModel: setAcpModel,
  setConfigOption: setAcpConfigOption,
  setPermissionPolicy: setAcpPermissionPolicy,
  setPlanMode: setAcpPlanMode,
};

export function deriveSidechatTitle(text: string, attachments?: readonly AcpPromptAttachment[]): string {
  const firstLine = text.trim().split('\n')[0]?.slice(0, 240);
  if (firstLine) return firstLine;
  const attachmentName = attachments?.[0]?.name;
  return attachmentName || 'Side chat';
}

export function createAcpSidechatDraftState(): AcpSidechatDraftState {
  return { session: null, applied: {} };
}

function forkOverrides(overrides: AcpSidechatOverrides): {
  modelId?: string;
  thoughtLevel?: string;
  permissionPolicy?: AcpPermissionPolicy;
  planMode?: boolean;
} {
  return {
    ...(overrides.modelId ? { modelId: overrides.modelId } : {}),
    ...(overrides.thoughtLevel ? { thoughtLevel: overrides.thoughtLevel } : {}),
    ...(overrides.permissionPolicy !== undefined ? { permissionPolicy: overrides.permissionPolicy } : {}),
    ...(overrides.planMode !== undefined ? { planMode: overrides.planMode } : {}),
  };
}

export async function submitAcpDraftSidechat(params: {
  parentId: string;
  cwd?: string;
  harnessId?: string;
  projectId?: string | null;
  text: string;
  attachments: AcpPromptAttachment[];
  overrides: AcpSidechatOverrides;
  hasConfigModel?: boolean;
  state: AcpSidechatDraftState;
  client?: AcpSidechatFlowClient;
  onCreated?(session: AcpSessionInfo): void;
}): Promise<{ sessionId: string; title: string; session: AcpSessionInfo }> {
  const client = params.client ?? defaultClient;
  const title = deriveSidechatTitle(params.text, params.attachments);
  if (params.state.session === null) {
    const session = await client.forkSession(params.parentId, {
      ...(params.cwd ? { cwd: params.cwd } : {}),
      ...(params.harnessId ? { harnessId: params.harnessId } : {}),
      title,
      ...(params.projectId !== undefined ? { projectId: params.projectId } : {}),
      sidechat: true,
      ...forkOverrides(params.overrides),
    });
    params.state.session = session;
    params.state.applied = { ...params.overrides };
    params.onCreated?.(session);
  } else {
    const session = params.state.session;
    const applied = params.state.applied;
    if (params.overrides.modelId !== applied.modelId && params.overrides.modelId) {
      if (params.hasConfigModel) {
        await client.setConfigOption(session.sessionId, 'model', params.overrides.modelId, params.harnessId);
      } else {
        await client.setModel(session.sessionId, params.overrides.modelId, params.harnessId);
      }
      applied.modelId = params.overrides.modelId;
    }
    if (params.overrides.thoughtLevel !== applied.thoughtLevel && params.overrides.thoughtLevel) {
      await client.setConfigOption(session.sessionId, 'thought_level', params.overrides.thoughtLevel, params.harnessId);
      applied.thoughtLevel = params.overrides.thoughtLevel;
    }
    if (params.overrides.permissionPolicy !== applied.permissionPolicy && params.overrides.permissionPolicy !== undefined) {
      await client.setPermissionPolicy(session.sessionId, params.overrides.permissionPolicy, params.harnessId);
      applied.permissionPolicy = params.overrides.permissionPolicy;
    }
    if (params.overrides.planMode !== applied.planMode && params.overrides.planMode !== undefined) {
      await client.setPlanMode(session.sessionId, params.overrides.planMode, params.harnessId);
      applied.planMode = params.overrides.planMode;
    }
  }

  const session = params.state.session;
  if (!session) throw new Error('ACP side chat was not created.');
  await client.sendPrompt(session.sessionId, params.text, params.attachments, undefined, params.harnessId);
  return {
    sessionId: session.sessionId,
    title: session.title?.trim() || title,
    session,
  };
}

export type TransferQueuedAcpSidechatResult =
  | { status: 'sent'; sessionId: string; title: string; session: AcpSessionInfo }
  | {
    status: 'recovered';
    sessionId: string;
    title: string;
    session: AcpSessionInfo;
    error: string;
    draft: { text: string; attachments?: readonly AcpPromptAttachment[] };
  };

export async function transferQueuedAcpToSidechat(params: {
  parentId: string;
  item: AcpQueuedPrompt;
  cwd?: string;
  harnessId?: string;
  projectId?: string | null;
  client?: AcpSidechatFlowClient;
  onCreated?(session: AcpSessionInfo): void;
}): Promise<TransferQueuedAcpSidechatResult> {
  const client = params.client ?? defaultClient;
  const title = deriveSidechatTitle(params.item.text, params.item.attachments);
  const session = await client.forkSession(params.parentId, {
    ...(params.cwd ? { cwd: params.cwd } : {}),
    ...(params.harnessId ? { harnessId: params.harnessId } : {}),
    ...(params.projectId !== undefined ? { projectId: params.projectId } : {}),
    title,
    sidechat: true,
  });
  params.onCreated?.(session);

  const deleted = await client.deleteQueuedPrompt(params.parentId, params.item.id, params.harnessId);
  if (!deleted.deleted) throw new Error('This message is no longer queued.');

  try {
    await client.sendPrompt(session.sessionId, params.item.text, params.item.attachments, undefined, params.harnessId);
    return {
      status: 'sent',
      sessionId: session.sessionId,
      title: session.title?.trim() || title,
      session,
    };
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    return {
      status: 'recovered',
      sessionId: session.sessionId,
      title: session.title?.trim() || title,
      session,
      error: 'The message is back in the side chat draft. ' + message,
      draft: {
        text: params.item.text,
        ...(params.item.attachments ? { attachments: params.item.attachments } : {}),
      },
    };
  }
}
