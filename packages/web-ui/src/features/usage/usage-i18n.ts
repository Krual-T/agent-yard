import { usePreference } from '../../platform/preferences.ts';

export type UsageLocale = 'en' | 'zh-CN';

export interface UsageDictionary {
  usage: string;
  usageDescription: string;
  refresh: string;
  filters: string;
  last7Days: string;
  last30Days: string;
  allTime: string;
  since: string;
  until: string;
  project: string;
  allProjects: string;
  includeArchived: string;
  sessionsExpanded: string;
  expandSessions: string;
  loading: string;
  noData: string;
  overview: string;
  diagnostics: string;
  harnessEval: string;
  modelFilter: string;
  allModels: string;
  excludeOutliers: string;
  splitPoints: string;
  harnessCost: string;
  compressionStages: string;
  reasoningInflation: string;
  driftByDepth: string;
  costSegments: string;
  modelScorecard: string;
  rereadRate: string;
  deltaInput: string;
  idlePoll: string;
  effectiveActionCost: string;
  noHarnessData: string;
  sessions: string;
  toolCalls: string;
  modelInputTokens: string;
  uncachedInput: string;
  cacheHitRate: string;
  cachedTokens: string;
  outputReasoning: string;
  reasoningShare: string;
  compactions: string;
  tokensSaved: string;
  dailyTrend: string;
  tokens: string;
  activity: string;
  calls: string;
  projectBreakdown: string;
  modelBreakdown: string;
  recentSessions: string;
  contextPressureRanking: string;
  sessionContextInspector: string;
  topContextConsumers: string;
  byTool: string;
  byShellCommand: string;
  topSingleCalls: string;
  tool: string;
  command: string;
  model: string;
  requests: string;
  input: string;
  output: string;
  reasoning: string;
  share: string;
  cacheRate: string;
  actualTokens: string;
  savedTokens: string;
  average: string;
  p90Max: string;
  truncated: string;
  date: string;
  title: string;
  projectName: string;
  peakContext: string;
  contextUsage: string;
  noSessions: string;
  noContext: string;
  noCalls: string;
  archived: string;
  openDiagnostics: string;
  advanced: string;
  rawExplorer: string;
  commandFlags: string;
  workdirs: string;
  nonShellArgs: string;
  tokenSources: string;
  customQuery: string;
  table: string;
  groupBy: string;
  secondGroup: string;
  sortBy: string;
  topRows: string;
  apply: string;
  all: string;
  source: string;
  original: string;
  max: string;
  p50: string;
  callShare: string;
  tokenShare: string;
  cache: string;
  compaction: string;
  toolOutputActual: string;
  toolOutputSaved: string;
  modelUnknown: string;
  yes: string;
}

export const usageDictionaries: Record<UsageLocale, UsageDictionary> = {
  en: {
    usage: 'Usage', usageDescription: 'Model token consumption, tool activity, and context pressure across local Codex sessions.',
    refresh: 'Refresh', filters: 'Filters', last7Days: '7d', last30Days: '30d', allTime: 'All', since: 'Since', until: 'Until',
    project: 'Project', allProjects: 'All projects', includeArchived: 'Include archived', sessionsExpanded: 'More sessions match this filter than are shown.',
    expandSessions: 'Show up to 500', loading: 'Loading local Codex sessions…', noData: 'No data in this range.', overview: 'Overview', diagnostics: 'Context Diagnostics', harnessEval: 'Harness Eval', modelFilter: 'Model', allModels: 'All models', excludeOutliers: 'Exclude >2,000-call sessions', splitPoints: 'Revision split points (ISO)', harnessCost: 'Estimated cost', compressionStages: 'Compression-stage degradation', reasoningInflation: 'Context-depth reasoning', driftByDepth: 'Rule drift by call depth', costSegments: 'Fresh / cached / output cost', modelScorecard: 'Model / period scorecard', rereadRate: 'Unmodified reread rate', deltaInput: 'Input growth / step', idlePoll: 'Idle poll rate', effectiveActionCost: 'Cost / effective action', noHarnessData: 'No Harness diagnostics in this range.',
    sessions: 'Sessions', toolCalls: 'Tool calls', modelInputTokens: 'Model input tokens', uncachedInput: 'uncached input', cacheHitRate: 'Cache hit rate', cachedTokens: 'cached input tokens',
    outputReasoning: 'Output & reasoning', reasoningShare: 'reasoning tokens', compactions: 'Compactions', tokensSaved: 'tokens saved', dailyTrend: 'Daily trend', tokens: 'Tokens', activity: 'Activity', calls: 'calls',
    projectBreakdown: 'Project breakdown', modelBreakdown: 'Model breakdown', recentSessions: 'Recent sessions', contextPressureRanking: 'Context pressure ranking', sessionContextInspector: 'Session context inspector',
    topContextConsumers: 'Top context consumers', byTool: 'By tool', byShellCommand: 'By shell command', topSingleCalls: 'Top single calls', tool: 'Tool', command: 'Command', model: 'Model', requests: 'Requests',
    input: 'Input', output: 'Output', reasoning: 'Reasoning', share: 'Share', cacheRate: 'Cache hit rate', actualTokens: 'Actual tokens', savedTokens: 'Saved tokens', average: 'Average', p90Max: 'P90 / max',
    truncated: 'Truncated', date: 'Date', title: 'Title', projectName: 'Project', peakContext: 'Peak context', contextUsage: 'Context usage', noSessions: 'No sessions matched the current filters.', noContext: 'No context points in this session.', noCalls: 'No tool calls in this session.',
    archived: 'archived', openDiagnostics: 'Open diagnostics', advanced: 'Advanced', rawExplorer: 'Raw explorer', commandFlags: 'Command + flags', workdirs: 'Workdirs', nonShellArgs: 'Non-shell arguments', tokenSources: 'Token source estimates', customQuery: 'Custom query',
    table: 'Table', groupBy: 'Group by', secondGroup: 'Second group', sortBy: 'Sort by', topRows: 'Top rows', apply: 'Apply', all: 'All', source: 'Source', original: 'Original', max: 'Max', p50: 'P50', callShare: 'Call share', tokenShare: 'Token share', cache: 'Cache', compaction: 'Compaction',
    toolOutputActual: 'tool output actual', toolOutputSaved: 'tool output saved', modelUnknown: 'Unknown model', yes: 'Yes',
  },
  'zh-CN': {
    usage: '用量', usageDescription: '查看本地 Codex 会话的模型 token 消耗、工具活动与上下文压力。', refresh: '刷新', filters: '筛选', last7Days: '7 天', last30Days: '30 天', allTime: '全部', since: '开始日期', until: '结束日期', project: '项目', allProjects: '全部项目', includeArchived: '包含归档',
    sessionsExpanded: '符合当前筛选的会话多于当前展示数量。', expandSessions: '扩展到 500 个', loading: '正在加载本地 Codex 会话…', noData: '当前范围暂无数据。', overview: '总览', diagnostics: '上下文诊断', harnessEval: 'Harness 评测', modelFilter: '模型', allModels: '全部模型', excludeOutliers: '剔除超过 2,000 次调用会话', splitPoints: '改版切点（ISO）', harnessCost: '估算费用', compressionStages: '压缩阶段退化', reasoningInflation: '上下文深度推理', driftByDepth: '按调用深度规则漂移', costSegments: 'Fresh / Cached / Output 费用', modelScorecard: '模型 / 时段胜负卡', rereadRate: '未改回读率', deltaInput: '单步输入增速', idlePoll: '空轮询率', effectiveActionCost: '单有效动作成本', noHarnessData: '当前范围没有 Harness 诊断数据。', sessions: '会话', toolCalls: '工具调用', modelInputTokens: '模型输入 token', uncachedInput: '未命中缓存的新增输入', cacheHitRate: '缓存命中率', cachedTokens: '缓存命中 token 数', outputReasoning: '输出与思考', reasoningShare: '思考 token', compactions: '压缩次数', tokensSaved: '节省 token', dailyTrend: '每日趋势', tokens: 'Token', activity: '活动', calls: '调用',
    projectBreakdown: '项目投入分布', modelBreakdown: '模型分布', recentSessions: '近期会话', contextPressureRanking: '高危上下文会话排行', sessionContextInspector: '单会话上下文检查器', topContextConsumers: '吃上下文元凶排行', byTool: '按工具', byShellCommand: '按 Shell 命令', topSingleCalls: '按单次调用', tool: '工具', command: '命令', model: '模型', requests: '请求数', input: '输入', output: '输出', reasoning: '思考', share: '占比', cacheRate: '缓存命中率', actualTokens: '实际 token', savedTokens: '节省 token', average: '均值', p90Max: 'P90 / 最大', truncated: '截断', date: '日期', title: '标题', projectName: '项目', peakContext: '峰值上下文', contextUsage: '上下文占用', noSessions: '当前筛选没有匹配的会话。', noContext: '该会话没有上下文点。', noCalls: '该会话没有工具调用。', archived: '已归档', openDiagnostics: '打开诊断', advanced: '高级', rawExplorer: '原始分析器', commandFlags: '命令与参数', workdirs: '工作目录', nonShellArgs: '非 Shell 参数', tokenSources: 'Token 来源估算', customQuery: '自定义查询', table: '表', groupBy: '分组字段', secondGroup: '第二分组', sortBy: '排序', topRows: '行数', apply: '应用', all: '全部', source: '来源', original: '原始', max: '最大', p50: 'P50', callShare: '调用占比', tokenShare: 'Token 占比', cache: '缓存', compaction: '压缩', toolOutputActual: '工具输出实际 token', toolOutputSaved: '工具输出节省 token', modelUnknown: '未知模型', yes: '是',
  },
};

export function normalizeUsageLocale(value: unknown): UsageLocale {
  return typeof value === 'string' && value.toLowerCase().startsWith('zh') ? 'zh-CN' : 'en';
}

export function detectUsageLocale(override: unknown): UsageLocale {
  if (typeof override === 'string' && override.trim()) return normalizeUsageLocale(override);
  if (typeof document !== 'undefined' && document.documentElement.lang) return normalizeUsageLocale(document.documentElement.lang);
  if (typeof navigator !== 'undefined') return normalizeUsageLocale(navigator.language);
  return 'en';
}

export function useUsageI18n() {
  const override = usePreference<string>('localeOverride', '');
  const locale = detectUsageLocale(override);
  return { locale, dictionary: usageDictionaries[locale] };
}
