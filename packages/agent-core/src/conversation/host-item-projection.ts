import type { AppServerItem } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';

/**
 * App Server → Webview item projection for host-generated external messages.
 *
 * The Codex App host keeps these rules in its adapter layer rather than in
 * the transcript role table. The conversion is order-preserving: each raw
 * item either stays in place, is replaced by an external assistant message,
 * or (for tools that stay visible in Work) keeps the raw tool followed by
 * the external message at the same position.
 */

export type ExternalDeliveryState = 'accepted' | 'sent' | 'failed' | 'unknown' | 'incoming';
export type ExternalDeliveryProvider = 'phone' | 'slack' | 'whatsapp' | 'imessage' | 'rcs' | 'tibro' | 'teams' | (string & {});

export interface ExternalDeliveryChannel {
  id: string;
  teamId?: string;
  thread?: { rootId?: string };
}

export interface ExternalDelivery {
  provider: ExternalDeliveryProvider;
  state: ExternalDeliveryState;
  attachmentCount?: number;
  channel?: ExternalDeliveryChannel;
}

function recordOf(value: unknown) {
  return record(value);
}

function str(value: unknown) {
  return typeof value === 'string' ? value : undefined;
}

function strArray(value: unknown) {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0) : [];
}

function finishExternalMessage(args: {
  id: string;
  content: string;
  provider: ExternalDeliveryProvider;
  state: ExternalDeliveryState;
  attachmentCount?: number;
  channel?: ExternalDeliveryChannel;
  completed: boolean;
  sentAtMs?: number | null;
  searchItemId?: string;
  aeonImessageAction?: unknown;
  nativeMessage?: { roomId: string; messageId: string };
  externalDelivery?: boolean;
}) {
  return {
    id: `external:${args.id}`,
    type: 'assistant-message',
    content: args.content,
    searchItemId: args.searchItemId ?? args.id,
    sentAtMs: args.sentAtMs ?? null,
    completed: args.completed,
    phase: null,
    structuredOutput: undefined,
    aeonSentMessage: true,
    ...(args.externalDelivery === false ? {} : {
      externalDelivery: {
        provider: args.provider,
        state: args.state,
        ...(args.attachmentCount !== undefined ? { attachmentCount: args.attachmentCount } : {}),
        ...(args.channel ? { channel: args.channel } : {}),
      },
    }),
    ...(args.aeonImessageAction !== undefined ? { aeonImessageAction: args.aeonImessageAction } : {}),
    ...(args.nativeMessage ? { nativeMessage: args.nativeMessage } : {}),
  };
}

function mcpView(item: AppServerItem) {
  const invocation = recordOf(item.invocation);
  return {
    server: str(item.server) ?? str(invocation.server) ?? '',
    tool: str(item.tool) ?? str(invocation.tool) ?? '',
    appContext: recordOf(item.appContext ?? invocation.appContext),
    arguments: item.arguments ?? invocation.arguments,
    result: recordOf(item.result),
    status: str(item.status),
    completed: item.completed === true || item.status === 'completed' || item.status === 'failed',
    failed: item.status === 'failed' || recordOf(item.error).message != null,
  };
}

function structuredContent(result: Record<string, unknown>) {
  return recordOf(result.structuredContent);
}

function resultIsSuccess(result: Record<string, unknown>) {
  return result.type == null || result.type === 'success';
}

/** conn_openai_orbit_user_channel's send_message/send_voice_memo. */
export function isOrbitExternalMcpCall(server: string, appContext: unknown) {
  const context = recordOf(appContext);
  return server === 'codex_apps' &&
    context.connectorId === 'connector_openai_orbit_user_channel' &&
    (context.actionName === 'send_message' || context.actionName === 'send_voice_memo');
}

function normalizedChannel(value: unknown) {
  if (value === 'imessage' || value === 'rcs') return 'phone_number';
  if (value === 'phone_number' || value === 'whatsapp' || value === 'slack') return value;
  return undefined;
}

function normalizedTransport(value: unknown): 'imessage' | 'rcs' | 'unknown' | undefined {
  if (value === 'imessage' || value === 'rcs' || value === 'unknown') return value;
  return undefined;
}

interface OrbitReceipt {
  channel?: string;
  transport?: 'imessage' | 'rcs' | 'unknown';
  message_id?: string | null;
  text?: string | null;
  library_file_ids?: string[];
  library_file_id?: string;
  workspace_id?: string;
  batch_index?: number;
}

function parseOrbitReceipts(content: Record<string, unknown>, failed: boolean): { receipts: OrbitReceipt[]; partial: boolean } | null {
  const parseReceipt = (value: unknown): OrbitReceipt | null => {
    const raw = recordOf(value);
    const originalChannel = str(raw.channel);
    const channel = normalizedChannel(originalChannel);
    if (!channel) return null;
    const transport = channel === 'phone_number'
      ? normalizedTransport(raw.transport) ?? (originalChannel === 'imessage' || originalChannel === 'rcs' ? originalChannel : 'unknown')
      : undefined;
    if (raw.message_id != null && typeof raw.message_id !== 'string') return null;
    return {
      channel,
      ...(transport ? { transport } : {}),
      message_id: raw.message_id as string | null | undefined,
      text: typeof raw.text === 'string' ? raw.text : raw.text == null ? null : null,
      library_file_ids: strArray(raw.library_file_ids),
      ...(str(raw.library_file_id) ? { library_file_id: str(raw.library_file_id) } : {}),
      ...(str(raw.workspace_id) ? { workspace_id: str(raw.workspace_id) } : {}),
      ...(typeof raw.batch_index === 'number' ? { batch_index: raw.batch_index } : {}),
    };
  };
  const column = (value: unknown): OrbitReceipt[] | null => {
    if (!Array.isArray(value)) return null;
    const parsed = value.map(parseReceipt);
    return parsed.every((entry): entry is OrbitReceipt => entry != null) ? parsed : null;
  };
  if (failed) {
    const accepted = column(content.accepted_messages);
    const without = content.accepted_messages_without_channel === undefined
      ? [] : column(content.accepted_messages_without_channel);
    if (!accepted || !without) return null;
    const receipts = [...accepted, ...without].sort((a, b) => (a.batch_index ?? 0) - (b.batch_index ?? 0));
    return receipts.length ? { receipts, partial: true } : null;
  }
  if (content.messages === undefined) {
    if (content.status !== 'accepted') return null;
    const single = parseReceipt(content);
    return single ? { receipts: [single], partial: false } : null;
  }
  if (content.status !== 'accepted') return null;
  const wrappedChannel = normalizedChannel(content.channel);
  if (!wrappedChannel) return null;
  const messages = column(content.messages);
  const without = content.accepted_messages_without_channel === undefined
    ? [] : column(content.accepted_messages_without_channel);
  if (!messages || !without || !messages.length) return null;
  const receipts = [...messages, ...without].sort((a, b) => (a.batch_index ?? 0) - (b.batch_index ?? 0));
  if (wrappedChannel && receipts.some(receipt => receipt.channel !== wrappedChannel)) return null;
  return { receipts, partial: false };
}

/** Cmn: only expose a Slack channel when every receipt points at the same
 * channel/team/thread root. */
function slackChannelFromReceipts(receipts: readonly OrbitReceipt[]): ExternalDeliveryChannel | undefined {
  const channels = receipts.map(receipt => {
    const match = /^slack:([CDG][A-Z0-9]+):([0-9]{1,20}\.[0-9]{1,10})?:([0-9]{1,20}\.[0-9]{1,10})$/.exec(receipt.message_id ?? '');
    if (!match) return;
    return { id: match[1]!, ...(receipt.workspace_id ? { teamId: receipt.workspace_id } : {}), thread: { rootId: match[2] || match[3]! } };
  });
  const first = channels[0];
  if (!first) return;
  const same = channels.every(channel => channel != null && channel.id === first.id && channel.teamId === first.teamId &&
    channel.thread.rootId === first.thread.rootId);
  return same ? first : undefined;
}

/** Smn: convert an Orbit send result into an assistant message. */
export function projectOrbitMcpCall(item: AppServerItem): AppServerItem | null {
  const view = mcpView(item);
  if (!isOrbitExternalMcpCall(view.server, view.appContext) || view.status === 'inProgress' || (!view.completed && item.completed !== true)) return null;
  const args = recordOf(view.arguments);
  const channel = normalizedChannel(args.channel);
  if (!channel) return null;
  const text = typeof args.text === 'string' ? args.text : null;
  const libraryFileIds = strArray(args.library_file_ids);
  const destination = args.destination == null ? null : recordOf(args.destination);
  const metadata = args.metadata == null ? null : recordOf(args.metadata);
  const parsed = parseOrbitReceipts(structuredContent(view.result), view.failed);
  if (!parsed || parsed.receipts.some(receipt => receipt.channel !== channel)) return null;
  const first = parsed.receipts[0];
  if (!first) return null;
  const voiceMemo = view.appContext.actionName === 'send_voice_memo';
  if (voiceMemo && (first.channel !== 'phone_number' || first.transport !== 'imessage' || destination != null)) return null;
  const texts: string[] = [];
  let attachmentCount = 0;
  for (const [index, receipt] of parsed.receipts.entries()) {
    const value = receipt.text ?? (!parsed.partial && index === 0 ? text : null);
    if (value) texts.push(value);
    attachmentCount += receipt.library_file_ids?.length ?? (receipt.library_file_id ? 1 : 0);
  }
  if (!parsed.partial && attachmentCount === 0) attachmentCount = libraryFileIds.length;
  const content = texts.join('\n');
  if (!content.trim() && attachmentCount === 0) return null;
  const searchItemId = item.id;
  if (first.channel === 'phone_number' && first.transport && first.transport !== 'unknown' &&
      parsed.receipts.every(receipt => receipt.channel === 'phone_number' && receipt.transport === first.transport)) {
    const effect = metadata?.effect;
    const replyTo = destination?.message_id;
    const action = voiceMemo ? { actionName: 'send_voice_memo', text: content }
      : replyTo ? { actionName: 'reply_to_message', text: content, effect: effect ?? null,
        target: { messageId: replyTo, partIndex: null } }
      : effect ? { actionName: 'send_message_with_effect', text: content, effect }
      : { actionName: 'send_message', text: content };
    return finishExternalMessage({
      id: searchItemId, content, provider: first.transport, state: 'accepted', attachmentCount,
      completed: true, searchItemId, aeonImessageAction: action,
    });
  }
  return finishExternalMessage({
    id: searchItemId, content, provider: first.channel === 'phone_number' ? 'phone' : first.channel!,
    state: 'accepted', attachmentCount, completed: true, searchItemId,
    ...(first.channel === 'slack' ? { channel: slackChannelFromReceipts(parsed.receipts) } : {}),
  });
}

/** $mn: Slackbot/Teamsbot external_channel_message results are converted on
 * the host and replace the raw MCP tool item. */
export function projectSlackTeamsMcpCall(item: AppServerItem): AppServerItem | null {
  const view = mcpView(item);
  if (view.server !== 'codex_apps' || !['slackbot.send_message', 'teamsbot.send_message'].includes(view.tool)) return null;
  const external = recordOf(structuredContent(view.result).external_channel_message);
  const channel = str(external.channel);
  if (channel !== 'slack' && channel !== 'teams') return null;
  if (view.tool !== `${channel}bot.send_message`) return null;
  const message = str(external.message);
  const destination = str(external.destination);
  if (message == null || !destination) return null;
  if (external.direction !== 'outgoing' || !str(external.binding_id)) return null;
  const state = external.delivery_status;
  if (state !== 'sent' && state !== 'failed' && state !== 'unknown') return null;
  const workspaceId = str(external.workspace_id);
  const sourceThreadId = str(external.source_thread_id);
  const thread = channel === 'slack' && sourceThreadId ? { rootId: sourceThreadId } : undefined;
  return finishExternalMessage({
    id: item.id, content: message, provider: channel, state, completed: view.status !== 'inProgress',
    searchItemId: item.id,
    channel: {
      id: destination,
      ...(channel === 'slack' && workspaceId ? { teamId: workspaceId } : {}),
      ...(thread ? { thread } : {}),
    },
  });
}

/** pmn: legacy Aeon/Orbit ChatGPT messaging results. */
export function projectLegacyMessagingMcpCall(item: AppServerItem): AppServerItem | null {
  const view = mcpView(item);
  if (view.server !== 'codex_apps' || !view.completed || !resultIsSuccess(view.result)) return null;
  const connector = str(view.appContext.connectorId);
  const actionName = str(view.appContext.actionName);
  const args = recordOf(view.arguments);
  const orbit = connector === 'connector_openai_orbit_user_channel' && actionName === 'send_message' && args.channel === 'chatgpt';
  const aeon = connector === 'connector_openai_aeon_chatgpt_messaging' && (actionName === 'send_message' || actionName === 'aeon_send_message');
  if (!orbit && !aeon) return null;
  const text = typeof args.text === 'string' ? args.text : '';
  const attachmentCount = orbit ? strArray(args.library_file_ids).length
    : Array.isArray(args.files) ? args.files.filter(file => str(recordOf(file).file_id)).length : 0;
  if (!text.trim() && attachmentCount === 0) return null;
  const content = structuredContent(view.result);
  if (orbit && (content.channel !== 'chatgpt' || content.status !== 'accepted')) return null;
  const roomId = str(content.room_id) ?? str(content.roomId);
  const messageId = str(content.message_id) ?? str(content.messageId);
  const createdAt = str(content.created_at) ?? str(content.createdAt);
  if (!roomId || !messageId) return null;
  const sentAt = createdAt ? Date.parse(createdAt) : NaN;
  if (!Number.isFinite(sentAt)) return null;
  return finishExternalMessage({
    id: item.id, content: text, provider: 'tibro', state: 'sent', attachmentCount,
    completed: true, sentAtMs: sentAt, searchItemId: item.id,
    nativeMessage: { roomId, messageId },
  });
}

/** Xpn/Zpn: legacy imessage/messages send_message results. */
export function projectLegacyImessageMcpCall(item: AppServerItem): AppServerItem | null {
  const view = mcpView(item);
  if (view.server !== 'codex_apps' || !view.completed || !resultIsSuccess(view.result)) return null;
  const connector = str(view.appContext.connectorId);
  if (connector !== 'connector_openai_imessage' && connector !== 'connector_openai_messages') return null;
  const actionName = str(view.appContext.actionName);
  const args = recordOf(view.arguments);
  const result = structuredContent(view.result);
  const channel = result.channel === 'imessage' || result.channel === 'rcs' ? result.channel
    : result.channel === undefined || result.channel === null ? 'phone' : undefined;
  if (result.status !== 'accepted' || channel === undefined) return null;
  let content: string;
  if (actionName === 'send_message' || actionName === 'send_voice_memo') content = str(args.text) ?? '';
  else if (actionName === 'send_message_with_effect') content = `${str(args.text) ?? ''}\n${str(args.effect) ?? ''}`;
  else if (actionName === 'reply_to_message') {
    const target = recordOf(args.target);
    content = [args.text, target.messageId, target.partIndex, args.effect].filter(value => value != null).join('\n');
  } else return null;
  if (!content.trim()) return null;
  return finishExternalMessage({
    id: item.id, content, provider: channel, state: 'accepted', completed: true,
    searchItemId: item.id,
    aeonImessageAction: {
      actionName,
      text: str(args.text) ?? content,
      ...(args.effect != null ? { effect: args.effect } : {}),
      ...(actionName === 'reply_to_message' ? { target: { messageId: str(recordOf(args.target).messageId) ?? '', partIndex: recordOf(args.target).partIndex ?? null } } : {}),
    },
  });
}

/** async_message.send_async_message / dynamic send_async_message. */
export function projectAsyncMessageMcpCall(item: AppServerItem): AppServerItem | null {
  const isDynamic = item.type === 'dynamicToolCall' || item.type === 'dynamic-tool-call';
  if (isDynamic) {
    const namespace = str(item.namespace) ?? '';
    const tool = str(item.tool) ?? '';
    const completed = item.completed === true || item.status === 'completed';
    if (namespace && namespace !== 'codex_app') return null;
    if (tool !== 'send_async_message') return null;
    if (completed && item.success !== true) return null;
  } else {
    const view = mcpView(item);
    if (view.server !== 'codex_apps' || view.tool !== 'async_message.send_async_message') return null;
    if (view.completed && !resultIsSuccess(view.result)) return null;
  }
  const args = recordOf(isDynamic ? item.arguments : mcpView(item).arguments);
  const message = str(args.message);
  if (message == null) return null;
  const sentAtMs = isDynamic && typeof item.sentAtMs === 'number' ? item.sentAtMs : null;
  return finishExternalMessage({
    id: item.id, content: message, provider: 'async', state: 'sent', completed: true,
    sentAtMs, searchItemId: item.id, externalDelivery: false,
  });
}

/** Wmn + host ehn combined at the App Server → webview boundary. */
export function projectHostItem(item: AppServerItem): AppServerItem[] | undefined {
  if (item.type === 'mcpToolCall' || item.type === 'mcp-tool-call') {
    const view = mcpView(item);
    if (isOrbitExternalMcpCall(view.server, view.appContext)) {
      const converted = projectOrbitMcpCall(item);
      return converted ? [item, converted] : undefined;
    }
    const slackTeams = projectSlackTeamsMcpCall(item);
    if (slackTeams) return [slackTeams];
    const legacy = projectLegacyMessagingMcpCall(item) ?? projectLegacyImessageMcpCall(item);
    if (legacy) return [item, legacy];
    const asyncMessage = projectAsyncMessageMcpCall(item);
    if (asyncMessage) return [item, asyncMessage];
    return undefined;
  }
  if (item.type === 'dynamicToolCall' || item.type === 'dynamic-tool-call') {
    const converted = projectAsyncMessageMcpCall(item);
    return converted ? [item, converted] : undefined;
  }
  return undefined;
}

/** Preserve item order while applying all host-side external-message rules. */
export function projectHostItems(items: readonly AppServerItem[]): AppServerItem[] {
  const projected: AppServerItem[] = [];
  for (const item of items) {
    const converted = projectHostItem(item);
    if (converted) projected.push(...converted);
    else projected.push(item);
  }
  return projected;
}

export function isExternalDeliveryMessage(item: AppServerItem) {
  return item.type === 'assistant-message' && item.externalDelivery != null;
}
