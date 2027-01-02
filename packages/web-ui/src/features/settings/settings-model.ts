import type { WorkspaceLocale } from '@agent-yard/protocol';

export type SettingsSectionId =
  | 'general-settings' | 'appearance' | 'agent' | 'personalization' | 'pets' | 'keyboard-shortcuts'
  | 'archived-chats'
  | 'plugins-settings' | 'computer-use' | 'browser-use' | 'feishu' | 'codeup' | 'network'
  | 'hooks-settings' | 'connections' | 'git-settings' | 'local-environments' | 'worktrees';

export interface ParsedSettingsRoute {
  section: SettingsSectionId;
  /** 当路径为 '/settings' 或 '/settings/'（忽略 query/hash）时为 true，用于手机端展示一级总目录 */
  isIndexRoute: boolean;
}

export interface SettingsCategoryItem {
  id: SettingsSectionId;
  groupId: 'app' | 'data' | 'integrations' | 'coding';
  label: Record<WorkspaceLocale, string>;
  description: Record<WorkspaceLocale, string>;
  keywords: readonly string[];
  hostScoped: boolean;
  projectScoped: boolean;
}

export const SETTINGS_CATEGORIES: readonly SettingsCategoryItem[] = [
  { id: 'general-settings', groupId: 'app', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '通用', 'en-US': 'General' }, keywords: 'language locale update rollback notification provider 语言 通知 更新 回滚 供应商'.split(' '),
    description: { 'zh-CN': '界面语言、输入习惯、浏览器推送、平滑热升级与模型供应商', 'en-US': 'Language, composer behavior, push notifications, updates and model providers' } },
  { id: 'appearance', groupId: 'app', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '外观', 'en-US': 'Appearance' }, keywords: 'theme dark light font width motion 主题 暗色 字体 宽度 动画'.split(' '),
    description: { 'zh-CN': '主题模式、自定义配色、字体栈与对话阅读栏宽度', 'en-US': 'Customize theme palette, font stacks, motion and reading column width' } },
  { id: 'agent', groupId: 'app', hostScoped: true, projectScoped: true,
    label: { 'zh-CN': 'Agent 默认配置', 'en-US': 'Configuration' }, keywords: 'approval sandbox search reasoning toml 审批 沙箱 联网 推理'.split(' '),
    description: { 'zh-CN': '新会话的命令审批、沙箱边界、联网模式与推理摘要详略', 'en-US': 'Configure approval policy, sandbox isolation, web search and reasoning defaults' } },
  { id: 'personalization', groupId: 'app', hostScoped: true, projectScoped: false,
    label: { 'zh-CN': '个性化指令', 'en-US': 'Personalization' }, keywords: 'agents.md prompt instructions 提示词 指令'.split(' '),
    description: { 'zh-CN': '编辑全局 AGENTS.md 与回复风格偏好', 'en-US': 'Customize instructions and how the agent responds' } },
  { id: 'pets', groupId: 'app', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '桌宠与小窗', 'en-US': 'Mini & Pets' }, keywords: 'pet avatar mascot 宠物 桌宠'.split(' '),
    description: { 'zh-CN': '浏览器桌面宠物形象与尺寸控制', 'en-US': 'Choose how the desktop pet appears and behaves' } },
  { id: 'keyboard-shortcuts', groupId: 'app', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '快捷键', 'en-US': 'Keyboard shortcuts' }, keywords: 'hotkey keymap 快捷键 键位'.split(' '),
    description: { 'zh-CN': '常用全局搜索、换行与面板切换键位', 'en-US': 'Reference shortcuts for common actions' } },
  { id: 'archived-chats', groupId: 'data', hostScoped: true, projectScoped: false,
    label: { 'zh-CN': '已归档会话', 'en-US': 'Archived chats' }, keywords: 'archive history restore 归档 历史 恢复'.split(' '),
    description: { 'zh-CN': '查看或恢复已归档的历史对话', 'en-US': 'Review and restore conversations you have archived' } },
  { id: 'plugins-settings', groupId: 'integrations', hostScoped: true, projectScoped: true,
    label: { 'zh-CN': '插件与 MCP', 'en-US': 'Plugins' }, keywords: 'plugin marketplace mcp skill 插件 市场 proxy 代理'.split(' '),
    description: { 'zh-CN': '管理本地/云端插件目录与 MCP 服务连接', 'en-US': 'Manage installed plugins and MCP servers' } },
  { id: 'computer-use', groupId: 'integrations', hostScoped: true, projectScoped: true,
    label: { 'zh-CN': '桌面控制', 'en-US': 'Computer use' }, keywords: 'desktop sky gui 桌面 控制 鼠标'.split(' '),
    description: { 'zh-CN': '通过独立 Sky 驱动操作桌面窗口', 'en-US': 'Control desktop applications through computer use' } },
  { id: 'browser-use', groupId: 'integrations', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '浏览器配对', 'en-US': 'Browser' }, keywords: 'chrome iab extension 浏览器 扩展'.split(' '),
    description: { 'zh-CN': '配对当前设备的 Chrome 客户端供 Agent 复用', 'en-US': 'Connect a browser and manage site access' } },
  { id: 'feishu', groupId: 'integrations', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '飞书', 'en-US': 'Feishu' }, keywords: 'lark calendar doc 飞书 日历 文档'.split(' '),
    description: { 'zh-CN': '绑定飞书账号以同步日程、云文档与待办', 'en-US': 'Connect your Feishu account to Yard' } },
  { id: 'codeup', groupId: 'integrations', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '云效 Codeup', 'en-US': 'Codeup' }, keywords: 'merge request pr aliyun 云效 合并请求'.split(' '),
    description: { 'zh-CN': '接入云效个人令牌以浏览与评审合并请求', 'en-US': 'Connect Codeup to browse merge requests' } },
  { id: 'network', groupId: 'integrations', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '网络与代理', 'en-US': 'Network' }, keywords: 'proxy http route 代理 网络 分流'.split(' '),
    description: { 'zh-CN': '按服务分流系统代理及版本更新下载通道', 'en-US': 'Choose how Yard services connect to the network' } },
  { id: 'hooks-settings', groupId: 'coding', hostScoped: true, projectScoped: true,
    label: { 'zh-CN': '事件 Hooks', 'en-US': 'Hooks' }, keywords: 'webhook script lifecycle 钩子 脚本'.split(' '),
    description: { 'zh-CN': '会话生命周期触发脚本与信任授权管理', 'en-US': 'Run scripts when conversation events occur' } },
  { id: 'connections', groupId: 'coding', hostScoped: false, projectScoped: false,
    label: { 'zh-CN': '连接与转发', 'en-US': 'Connections' }, keywords: 'ssh host port forward tunnel 远端 主机 端口转发'.split(' '),
    description: { 'zh-CN': '通过 SSH 连接远端主机并管理跨设备端口转发', 'en-US': 'Connect to other hosts over SSH and forward ports' } },
  { id: 'git-settings', groupId: 'coding', hostScoped: true, projectScoped: true,
    label: { 'zh-CN': 'Git', 'en-US': 'Git' }, keywords: 'branch commit push 分支 提交'.split(' '),
    description: { 'zh-CN': '分支与提交规则跟随所选项目指令', 'en-US': 'Configure Git publishing defaults' } },
  { id: 'local-environments', groupId: 'coding', hostScoped: true, projectScoped: true,
    label: { 'zh-CN': '项目环境', 'en-US': 'Environments' }, keywords: 'environment.toml setup 环境 初始化'.split(' '),
    description: { 'zh-CN': '检视项目的 environment.toml 与初始化脚本', 'en-US': 'Inspect project environments and instructions' } },
  { id: 'worktrees', groupId: 'coding', hostScoped: true, projectScoped: true,
    label: { 'zh-CN': 'Worktrees', 'en-US': 'Worktrees' }, keywords: 'worktree isolation 工作树 隔离'.split(' '),
    description: { 'zh-CN': '多会话物理隔离工作树目录说明', 'en-US': 'Configure how worktrees are created and cleaned up' } },
];

export function parseSettingsRoute(route: string): ParsedSettingsRoute {
  const path = route.split(/[?#]/)[0]!;
  const slug = path.split('/')[2];
  return { section: SETTINGS_CATEGORIES.find(item => item.id === slug)?.id ?? 'general-settings',
    isIndexRoute: path === '/settings' || path === '/settings/' };
}

export function filterSettingsCategories(categories: readonly SettingsCategoryItem[], query: string): SettingsCategoryItem[] {
  const tokens = query.trim().toLowerCase().split(/\s+/);
  return categories.filter(item => {
    const text = [item.id, ...Object.values(item.label), ...Object.values(item.description), ...item.keywords].join(' ').toLowerCase();
    return tokens.every(token => text.includes(token));
  });
}
