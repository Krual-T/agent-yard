import { RpcError } from './codex.mjs';

export const hostTools = [{
  type: 'namespace', name: 'codex_app', description: 'AGENTS 工作台的会话操作。',
  tools: [{
    type: 'function', name: 'set_thread_title', deferLoading: false,
    description: '修改当前对话的真实标题。成功结果表示标题已保存到 Codex；标题遵循项目的图标和命名约定。',
    inputSchema: {
      type: 'object', properties: {
        title: { type: 'string', description: '新的对话标题。', minLength: 1, maxLength: 200 },
        threadId: { type: 'string', description: '可省略；提供时必须是当前对话 ID。' },
      }, required: ['title'], additionalProperties: false,
    },
  }],
}];

export async function setThreadTitle(connection, threadId, args) {
  if (!args || typeof args !== 'object' || Array.isArray(args) ||
      Object.keys(args).some(key => !['title', 'threadId'].includes(key)) ||
      typeof args.title !== 'string' || !args.title.trim() || args.title.length > 200 || /[\x00-\x1f\x7f]/.test(args.title)) {
    throw new RpcError('标题必须是 1–200 字符的单行文字。', { status: 400 });
  }
  if (args.threadId != null && args.threadId !== threadId) {
    throw new RpcError('此工具只能修改当前对话的标题。', { status: 403 });
  }
  const title = args.title.trim();
  await connection.request('thread/name/set', { threadId, name: title }, { mutating: true });
  return { threadId, title };
}

const shellQuote = value => "'" + value.replaceAll("'", "'\\''") + "'";

export function hostToolsContext(threadId, socketPath, commandPath) {
  const command = ['node', commandPath, '--socket', socketPath, '--thread-id', threadId, '--title'].map(shellQuote).join(' ');
  return { 'agents-workbench-host': { kind: 'application', value:
    `当前宿主是 AGENTS Web 工作台，当前对话 ID 为 ${threadId}。\n` +
    '工作台支持修改真实对话标题。优先调用 codex_app 的 set_thread_title 动态工具。\n' +
    '若当前会话的工具列表没有 set_thread_title，使用已有的命令执行工具运行以下本地命令，并在最后追加一个经过 shell 转义的标题参数：\n' +
    command + " '新的标题'\n" +
    '此命令连接当前 Codex 的 Unix socket，不启动新的 Codex，也不需要联网；只执行当前对话改名。' +
    '若默认沙箱报 EPERM，按现有命令执行工具申请这一条命令的单次权限；保持原沙箱和审批策略。' +
    '若用户拒绝、策略禁止或执行失败，报告实际失败。' +
    '遵循项目的标题约定，收到成功 JSON 后才表示标题已写入；失败时按实际错误说明。',
  } };
}
