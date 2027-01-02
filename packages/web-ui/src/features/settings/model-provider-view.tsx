/** @jsxRuntime classic */
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import { copy } from './settings-i18n.ts';
import { hostClient } from '../../platform/host-transport-browser.ts';
import type * as ReactRuntime from 'react';
import { modelSelection } from '@agent-yard/agent-core';
import type { ProviderSnapshot } from '@agent-yard/agent-core';
let React: typeof ReactRuntime;
interface MenuOption { id: string; selected?: boolean }
type MenuItem = ReactRuntime.ComponentType<{
  children: ReactRuntime.ReactNode; onSelect(event: Event): void; SubText?: ReactRuntime.ReactNode;
  role?: string; 'aria-haspopup'?: boolean; 'aria-label'?: string;
}>;
interface MenuProps {
  options: MenuOption[]; Item: MenuItem; renderOption(option: MenuOption): ReactRuntime.ReactNode;
}
interface SettingsUI {
  useHost(): string;
  Row: ReactRuntime.ComponentType<{ label: ReactRuntime.ReactNode; description?: ReactRuntime.ReactNode; control: ReactRuntime.ReactNode }>;
  Toggle: ReactRuntime.ComponentType<{ checked: boolean; disabled: boolean; onChange(value: boolean): void; ariaLabel: string }>;
  Section: ReactRuntime.ComponentType<{ children: ReactRuntime.ReactNode }> & {
    Header: ReactRuntime.ComponentType<{ title: string }>;
    Content: ReactRuntime.ComponentType<{ children: ReactRuntime.ReactNode }>;
  };
}
interface QueryClient { invalidateQueries(options: { queryKey: readonly unknown[] }): unknown }
interface CodeModeCatalogStatus { sourceAvailable: boolean; overriddenModels: number; error?: string }


function ProviderOptions({ options, Item, renderOption }: MenuProps) {
  const [provider, setProvider] = React.useState<string | null>(null);
  const groups = new Map<string, MenuOption[]>();
  for (const option of options) {
    const id = modelSelection(option.id)?.provider;
    if (!id) continue;
    const group = groups.get(id) ?? []; group.push(option); groups.set(id, group);
  }
  if (!groups.size) return <>{options.map(renderOption)}</>;
  const selected = provider && groups.has(provider) ? provider : null;
  return <div data-yard-provider-menu={selected ?? ''} onKeyDown={event => {
    if (event.key === 'ArrowLeft' && selected) { event.preventDefault(); event.stopPropagation(); setProvider(null); }
  }}>
    {selected ? <>
      <Item aria-label={copy("返回供应商")} onSelect={event => { event.preventDefault(); setProvider(null); }}>{copy("‹ 供应商")}</Item>
      {groups.get(selected)!.map(renderOption)}
    </> : [...groups].map(([id, models]) => <Item key={id} aria-haspopup onSelect={event => { event.preventDefault(); setProvider(id); }}
      SubText={models.some(model => model.selected) ? copy("当前供应商") : undefined}>{id} <span aria-hidden="true">›</span></Item>)}
  </div>;
}

function ProviderSettings({ ui: { useHost, Row, Toggle, Section } }: { ui: SettingsUI }) {
  const hostId = useHost();
  const [snapshot, setSnapshot] = React.useState<ProviderSnapshot>();
  const [disableCodeMode, setDisableCodeMode] = React.useState(false);
  const [catalogStatus, setCatalogStatus] = React.useState<CodeModeCatalogStatus>();
  const [error, setError] = React.useState(''), [busy, setBusy] = React.useState(false);
  const generation = React.useRef(0), pending = React.useRef(false);
  React.useEffect(() => {
    const revision = ++generation.current;
    setSnapshot(undefined); setError('');
    const load = () => {
      if (pending.current) return;
      void Promise.all([
        hostClient.fetch<ProviderSnapshot>('model-providers', {}, hostId),
        hostClient.fetch<{ value?: unknown }>('get-global-state', { key: 'disableCodeModeOverride' }, hostId),
        hostClient.fetch<CodeModeCatalogStatus>('code-mode-catalog-status', {}, hostId),
      ]).then(([value, setting, status]) => {
        if (revision === generation.current && !pending.current) {
          setSnapshot(value);
          setDisableCodeMode(setting.value === true);
          setCatalogStatus(status);
        }
      }).catch(cause => { if (revision === generation.current) setError((cause as Error).message); });
    };
    load(); window.addEventListener('focus', load);
    return () => { generation.current++; window.removeEventListener('focus', load); };
  }, [hostId]);
  async function toggle(id: string, enabled: boolean) {
    if (pending.current) return;
    const revision = generation.current;
    pending.current = true; setBusy(true); setError('');
    try {
      const value = await hostClient.fetch<ProviderSnapshot>('model-providers', { operation: 'set-enabled', id, enabled }, hostId);
      if (revision === generation.current) setSnapshot(value);
    } catch (cause) { if (revision === generation.current) setError((cause as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  async function toggleCodeMode(enabled: boolean) {
    if (pending.current) return;
    pending.current = true; setBusy(true); setError(''); setDisableCodeMode(enabled);
    try { await hostClient.fetch('set-global-state', { key: 'disableCodeModeOverride', value: enabled }, hostId); }
    catch (cause) { setDisableCodeMode(!enabled); setError((cause as Error).message); }
    finally { pending.current = false; setBusy(false); }
  }
  return <Section><Section.Header title={copy("模型供应商")} /><Section.Content>
    <div data-yard-provider-settings data-codex-character-input-boundary>
      <p className="px-4 py-2 text-sm text-secondary">{copy("读取当前主机 config.toml 中的供应商。启用后可在模型菜单中选择；关闭会隐藏目录，当前任务继续运行。")}</p>
      {!snapshot && !error ? <p role="status" className="px-4 py-2 text-sm">{copy("正在读取供应商…")}</p> : null}
      {snapshot?.providers.map(provider => <Row key={provider.id} label={provider.name}
        description={provider.error ?? (provider.id !== provider.name ? provider.id : undefined)}
        control={<Toggle checked={provider.enabled} disabled={busy} ariaLabel={(copy("启用") + ' ') + provider.name}
          onChange={enabled => { void toggle(provider.id, enabled); }} />} />)}
      <Row label={copy("禁用模型目录 Code Mode")}
        description={<>
          {copy("通过派生 model_catalog_json 将 tool_mode 覆盖为 null，并将 use_responses_lite 设为 false。\n          不会修改原始 models_cache.json，仅对新会话生效。原生 exec_command、tool_output_token_limit 与 web_search 仍可用。")}
          {catalogStatus ? (copy("当前检测到") + ' ') + (catalogStatus.sourceAvailable ? 'models_cache.json' : copy("没有 models_cache.json")) +
            (copy("，覆盖") + ' ') + catalogStatus.overriddenModels + copy("个模型。") : ''}
        </>}
        control={<Toggle checked={disableCodeMode} disabled={busy} ariaLabel={copy("禁用模型目录 Code Mode")}
          onChange={enabled => { void toggleCodeMode(enabled); }} />} />
      {error ? <p role="alert" className="px-4 py-2 text-sm">{error}</p> : null}
    </div>
  </Section.Content></Section>;
}

export function installModelProviders(react: typeof ReactRuntime) {
  React = react;
  const clients = new Map<QueryClient, Map<string, readonly unknown[]>>();
  hostClient.subscribe(message => {
    if (message.type !== 'yard-model-providers-changed') return;
    for (const [client, keys] of clients) for (const key of keys.values()) void client.invalidateQueries({ queryKey: key });
  });
  Object.assign(window, {
    workbenchModelEfforts: (model: { model: string; supportedReasoningEfforts: unknown[] }, filtered: unknown[]) =>
      modelSelection(model.model)?.model.startsWith('deepseek-') ? model.supportedReasoningEfforts : filtered,
    workbenchHasProviderOptions: (options: MenuOption[]) => options.some(option => modelSelection(option.id)),
    workbenchProviderOptions: (props: MenuProps) => react.createElement(ProviderOptions, props),
    workbenchModelProviderSettings: (ui: SettingsUI) => react.createElement(ProviderSettings, { ui }),
    workbenchWatchModels: (client: QueryClient, key: readonly unknown[]) => {
      const keys = clients.get(client) ?? new Map(); keys.set(JSON.stringify(key), key); clients.set(client, keys);
    },
  });
}
