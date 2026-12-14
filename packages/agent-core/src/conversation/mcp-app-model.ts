import type { ThreadItemSummary } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';

export function mcpAppUri(item: ThreadItemSummary): string | undefined {
  if (item.type !== 'mcpToolCall' || typeof item.server !== 'string' || !item.server ||
    item.server === 'codex_apps' || item.error != null ||
    (item.status !== 'inProgress' && (item.status !== 'completed' || item.result == null || record(item.result).isError === true))) return;
  const meta = record(record(item.result)._meta);
  const uri = record(item.mcpAppUi).resourceUri ?? item.mcpAppResourceUri ??
    record(meta.ui).resourceUri ?? meta['ui/resourceUri'] ?? meta['openai/outputTemplate'];
  if (typeof uri === 'string' && /^ui:\/\/[^\s]+$/.test(uri)) return uri;
}
