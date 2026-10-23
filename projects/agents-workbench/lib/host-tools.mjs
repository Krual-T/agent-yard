import { RpcError } from './codex.mjs';

// The official MCP adapter consumes flat descriptors, including the namespace.
export const appToolCatalog = [
  {
    namespace: 'codex_app', name: 'set_thread_title',
    description: '修改当前对话的真实标题。成功结果表示标题已保存到 Codex；标题遵循项目的图标和命名约定。',
    inputSchema: {
      type: 'object', properties: {
        title: { type: 'string', description: '新的对话标题。', minLength: 1, maxLength: 200 },
        threadId: { type: 'string', description: '可省略；提供时必须是当前对话 ID。' },
      }, required: ['title'], additionalProperties: false,
    },
  },
  {
    namespace: 'codex_app', name: 'list_projects',
    description: '列出当前 Web 工作台已添加的项目及默认目录。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    namespace: 'codex_app', name: 'list_threads',
    description: '读取当前实例未归档的交互式主对话，返回标题、目录、状态及下一页游标。子 Agent 不在此列表中。',
    inputSchema: { type: 'object', properties: {
      limit: { type: 'integer', minimum: 1, maximum: 100 },
      cursor: { type: 'string' },
    }, additionalProperties: false },
  },
  {
    namespace: 'codex_app', name: 'read_thread',
    description: '只读获取当前实例中一个交互式主对话的历史。默认返回最新 10 轮，每轮最新 60 项，较早内容提供游标；不恢复或发送对话。',
    inputSchema: { type: 'object', properties: {
      threadId: { type: 'string', minLength: 1 },
      hostId: { type: 'string', enum: ['local'] },
      cursor: { type: 'string' },
      turnLimit: { type: 'integer', minimum: 1, maximum: 20 },
      includeOutputs: { type: 'boolean', default: false },
      maxOutputCharsPerItem: { type: 'integer', minimum: 0, maximum: 20000 },
    }, required: ['threadId'], additionalProperties: false },
  },
];

/** Routes only advertised, implemented host operations. Caller IDs come from MCP metadata. */
export function createHostToolHandler({ connection, knownThread, listProjects, listThreads, readThread,
  setTitle = (threadId, args) => setThreadTitle(connection, threadId, args) }) {
  return async (params, { signal } = {}) => {
    signal?.throwIfAborted();
    try {
      const descriptor = appToolCatalog.find(tool => tool.namespace === params.namespace && tool.name === params.tool);
      const args = params.arguments;
      if (!descriptor || !args || typeof args !== 'object' || Array.isArray(args) ||
          Object.keys(args).some(key => !Object.hasOwn(descriptor.inputSchema.properties, key))) {
        throw new RpcError('工具参数无效。', { status: 400 });
      }
      for (const [key, schema] of Object.entries(descriptor.inputSchema.properties)) {
        const value = args[key];
        if (value == null && !Object.hasOwn(args, key)) {
          if (descriptor.inputSchema.required?.includes(key)) throw new RpcError('缺少参数：' + key, { status: 400 });
          continue;
        }
        if ((schema.type === 'integer' ? !Number.isInteger(value) : typeof value !== schema.type) ||
            (schema.minimum != null && value < schema.minimum) || (schema.maximum != null && value > schema.maximum) ||
            (schema.minLength != null && value.length < schema.minLength) || (schema.enum && !schema.enum.includes(value))) {
          throw new RpcError('参数无效：' + key, { status: 400 });
        }
      }
      await knownThread(params.threadId);
      signal?.throwIfAborted();
      let result;
      switch (params.tool) {
        case 'set_thread_title': result = await setTitle(params.threadId, args); break;
        case 'list_projects': result = await listProjects(); break;
        case 'list_threads': result = await listThreads(args); break;
        case 'read_thread': result = await readThread(args); break;
      }
      return { success: true, contentItems: [{ type: 'inputText', text: JSON.stringify(result) }] };
    } catch (cause) {
      signal?.throwIfAborted();
      return { success: false, contentItems: [{ type: 'inputText', text: JSON.stringify({
        error: cause.message, uncertain: cause.uncertain === true,
      }) }] };
    }
  };
}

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
    '工作台支持修改真实对话标题。优先调用 codex_app 的 set_thread_title 工具。\n' +
    '若当前会话的工具列表没有 set_thread_title，使用已有的命令执行工具运行以下本地命令，并在最后追加一个经过 shell 转义的标题参数：\n' +
    command + " '新的标题'\n" +
    '此命令连接当前 Codex 的 Unix socket，不启动新的 Codex，也不需要联网；只执行当前对话改名。' +
    '若默认沙箱报 EPERM，按现有命令执行工具申请这一条命令的单次权限；保持原沙箱和审批策略。' +
    '若用户拒绝、策略禁止或执行失败，报告实际失败。' +
    '遵循项目的标题约定，收到成功 JSON 后才表示标题已写入；失败时按实际错误说明。',
  } };
}
