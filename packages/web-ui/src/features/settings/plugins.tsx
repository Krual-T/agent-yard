import { copy } from './settings-i18n.ts';
import { CustomSelect, ConfirmDialog } from '../../ui/settings-controls.tsx';
import { useCallback, useEffect, useState } from 'react';
import { request } from '../../platform/host.ts';
import { failureText, fetchHost, PageDialog, PageError, PageSection, SettingRow, Toggle, usePageData, type WorkspacePageProps } from '../../app/page-controls.tsx';
import type { PluginNetwork } from '@agent-yard/protocol';
import {
  buildHookEnabledEdits, buildHookTrustEdits, canToggleHook, hookSummary, hookTrustStatusLabel,
  needsHookTrust, pendingReviewHooks, type HookEntry, type HookListGroup,
} from './hook-trust.ts';

interface Plugin { id: string; name: string; installed: boolean; enabled: boolean; version?: string | null; localVersion?: string | null; interface?: { displayName?: string; shortDescription?: string }; disabledReason?: string | null }
interface Marketplace { name: string; path: string | null; plugins: Plugin[] }
interface Catalog { marketplaces: Marketplace[]; marketplaceLoadErrors?: { message: string; marketplaceName?: string }[] }
interface Skill { name: string; description: string; path: string; enabled: boolean }
interface SkillList { data: { skills: Skill[]; errors?: { message: string }[] }[] }
interface McpServer { name: string; tools: Record<string, unknown>; authStatus: string; error?: string; connectionStatus?: string }

function PluginNetworkSettings({ changed }: { changed(): void }) {
  const read = useCallback(() => fetchHost<PluginNetwork>('plugin-network'), []);
  const data = usePageData(read);
  return <PageSection title={copy("Cloud plugin access")}>
    <p>{copy("Off by default. Installed plugins and local marketplaces work without cloud access.")}</p>
    <PageError error={data.error} retry={data.refresh} />
    {data.value && <PluginNetworkEditor key={JSON.stringify(data.value)} value={data.value} saved={() => { data.refresh(); changed(); }} />}
  </PageSection>;
}
function PluginNetworkEditor({ value, saved }: { value: PluginNetwork; saved(): void }) {
  const [proxy, setProxy] = useState(value.proxyUrl), [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function save(cloudEnabled: boolean) {
    if (busy) return; setBusy(true); setError('');
    try { await fetchHost('plugin-network', { operation: 'save', cloudEnabled, proxyUrl: proxy }); saved(); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <>
    <SettingRow label={copy("Allow cloud plugin access")} description={copy("Allow installed-plugin and directory queries to contact the cloud.")}
      control={<Toggle checked={value.cloudEnabled} disabled={busy} ariaLabel={copy("Allow cloud plugin access")} onChange={enabled => void save(enabled)} />} />
    <form onSubmit={event => { event.preventDefault(); void save(value.cloudEnabled); }}>
      <SettingRow label={copy("Plugin HTTP proxy")} description={copy("Optional address or port on the Yard server, for example 7897. Applies to local-host cloud inventory and directory queries.")}
        control={<div className="yard-page-inline"><input aria-label={copy("Plugin HTTP proxy")} value={proxy} onChange={event => setProxy(event.currentTarget.value)}
          placeholder="http://127.0.0.1:7897" disabled={busy} /><button type="submit" disabled={busy}>{copy("Save proxy")}</button></div>} />
    </form>
    <PageError error={error} />
  </>;
}

export function PluginInventory({ hostId, cwd, computerOnly = false }: { hostId: string; cwd?: string; computerOnly?: boolean }) {
  const [search, setSearch] = useState(''), [query, setQuery] = useState('');
  const [cursor, setCursor] = useState<string | null>(null);
  const read = useCallback(async (): Promise<Catalog & { nextCursor: string | null }> => {
    if (query) {
      const result = await request<{ data: { plugin: Plugin; marketplaceName: string; marketplacePath: string | null }[]; nextCursor: string | null }>('plugin/search', {
        searchTerm: query, cwds: cwd ? [cwd] : [], limit: 50, cursor,
      }, { hostId });
      const markets = new Map<string, Marketplace>();
      for (const item of result.data) {
        const market = markets.get(item.marketplaceName) ?? { name: item.marketplaceName, path: item.marketplacePath, plugins: [] };
        market.plugins.push(item.plugin); markets.set(market.name, market);
      }
      return { marketplaces: [...markets.values()], nextCursor: result.nextCursor };
    }
    const [catalog, installed] = await Promise.all([
      request<Catalog>('plugin/list', { cwds: cwd ? [cwd] : [], marketplaceKinds: ['local'] }, { hostId }),
      request<Catalog>('plugin/installed', { cwds: cwd ? [cwd] : [] }, { hostId }),
    ]);
    for (const market of installed.marketplaces) {
      const existing = catalog.marketplaces.find(item => item.name === market.name);
      if (existing) existing.plugins = [...new Map([...existing.plugins, ...market.plugins].map(plugin => [plugin.id, plugin])).values()];
      else catalog.marketplaces.push(market);
    }
    return { ...catalog, nextCursor: null };
  }, [hostId, cwd, query, cursor]);
  const data = usePageData(read);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [selected, setSelected] = useState<{ plugin: Plugin; market: Marketplace }>();
  const [source, setSource] = useState<string>();
  const [removing, setRemoving] = useState<Marketplace>();
  async function act(method: string, params: Record<string, unknown>, close = false) {
    if (busy) return; setBusy(true); setError('');
    try { await request(method, params, { hostId }); if (close) { setSource(undefined); setSelected(undefined); setRemoving(undefined); } data.refresh(); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <section aria-label={copy("Plugins")} className="yard-page-section">
    {!computerOnly && <PluginNetworkSettings changed={data.refresh} />}
    <div className="yard-page-section-heading"><h2>{computerOnly ? copy("Computer use") : copy("Plugins")}</h2>
      <button type="button" onClick={data.refresh} disabled={busy}>{copy("Refresh")}</button>
      {!computerOnly && <button type="button" onClick={() => setSource('')}>{copy("Add marketplace")}</button>}</div>
    <div className="yard-section-card">
    {!computerOnly && <form className="yard-page-inline" role="search" onSubmit={event => { event.preventDefault(); setCursor(null); setQuery(search.trim()); }}>
      <input aria-label={copy("Search plugin directory")} type="search" value={search} onChange={event => setSearch(event.currentTarget.value)} placeholder={copy("Search plugins")} />
      <button type="submit">{copy("Search directory")}</button>{query && <button type="button" onClick={() => { setSearch(''); setQuery(''); setCursor(null); }}>{copy("Show installed & local plugins")}</button>}
    </form>}
    <PageError error={error || data.error} retry={data.refresh} />
    {!data.value && !data.error && <p role="status">{copy("Loading plugins…")}</p>}
    {data.value?.marketplaceLoadErrors?.map((error, index) => <p key={index} role="alert">{error.marketplaceName}: {error.message}</p>)}
    {data.value?.marketplaces.length === 0 && <p>{query ? copy("No matching plugins.") : copy("No plugin marketplaces. Add a marketplace directory or Git URL to browse its plugins.")}</p>}
    {data.value?.marketplaces.map(market => <div key={market.name} className="yard-plugin-market">
      {!computerOnly && <div className="yard-page-section-heading"><h3>{market.name}</h3>
        {market.path && <><button type="button" disabled={busy} onClick={() => void act('marketplace/upgrade', { marketplaceName: market.name })}>{copy("Update")}</button>
        <button type="button" disabled={busy} onClick={() => setRemoving(market)}>{copy("Remove marketplace")}</button></>}</div>}
      {market.plugins.filter(plugin => !computerOnly || /computer|desktop/i.test(plugin.id + plugin.name)).map(plugin => <SettingRow key={plugin.id}
        label={<button type="button" className="yard-page-text-button" onClick={() => setSelected({ plugin, market })}>{plugin.interface?.displayName ?? plugin.name}</button>}
        description={plugin.interface?.shortDescription ?? plugin.disabledReason ?? plugin.id}
        control={plugin.installed ? <div className="yard-page-inline"><span>{plugin.enabled ? copy("Enabled") : copy("Disabled")}</span>
          <Toggle checked={plugin.enabled} disabled={busy} ariaLabel={(copy("Enable") + ' ') + plugin.name} onChange={enabled => void act('config/batchWrite', {
            edits: [{ keyPath: 'plugins.' + JSON.stringify(plugin.id) + '.enabled', value: enabled, mergeStrategy: 'upsert' }],
            filePath: null, expectedVersion: null, reloadUserConfig: true,
          })} /></div> : <button type="button" disabled={busy} onClick={() => void act('plugin/install', {
            ...(market.path ? { marketplacePath: market.path } : { remoteMarketplaceName: market.name }), pluginName: plugin.name, installAttemptId: crypto.randomUUID(),
          })}>{copy("Install")} {plugin.name}</button>} />)}
    </div>)}
    {data.value?.nextCursor && <button type="button" onClick={() => setCursor(data.value!.nextCursor)}>{copy("Next search results")}</button>}
    {cursor && <button type="button" onClick={() => setCursor(null)}>{copy("First search results")}</button>}
    </div>
    {selected && <PluginDetails key={selected.plugin.id} {...selected} hostId={hostId} busy={busy} error={error}
      close={() => { setSelected(undefined); setError(''); }} uninstall={() => void act('plugin/uninstall', { pluginId: selected.plugin.id }, true)} />}
    {source !== undefined && <PageDialog title={copy("Add marketplace")} close={() => setSource(undefined)}><form onSubmit={event => {
      event.preventDefault(); void act('marketplace/add', { source: source.trim() }, true);
    }}><label>{copy("Directory or Git URL")}<input required value={source} onChange={event => setSource(event.currentTarget.value)} /></label>
      <PageError error={error} /><footer><button type="button" onClick={() => setSource(undefined)}>{copy("Cancel")}</button>
        <button type="submit" disabled={busy || !source.trim()}>{copy("Add")}</button></footer></form></PageDialog>}
    {removing && <ConfirmDialog title={copy("Remove marketplace?")} close={() => setRemoving(undefined)}><p>{copy("Remove")} {removing.name} {copy("from the marketplace catalog?")}</p><PageError error={error} />
      <footer><button type="button" onClick={() => setRemoving(undefined)}>{copy("Cancel")}</button><button type="button" disabled={busy}
        onClick={() => void act('marketplace/remove', { marketplaceName: removing.name }, true)}>{copy("Remove")}</button></footer></ConfirmDialog>}
  </section>;
}

function PluginDetails({ plugin, market, hostId, busy, error, close, uninstall }: {
  plugin: Plugin; market: Marketplace; hostId: string; busy: boolean; error: string; close(): void; uninstall(): void;
}) {
  const read = useCallback(() => request<{ plugin: { summary?: Plugin; description?: string; mcpServers?: string[]; skills?: unknown[] } }>('plugin/read', {
    ...(market.path ? { marketplacePath: market.path } : { remoteMarketplaceName: market.name }), pluginName: plugin.name,
  }, { hostId }), [market.path, market.name, plugin.name, hostId]);
  const data = usePageData(read);
  const [confirm, setConfirm] = useState(false);
  const Dialog = confirm ? ConfirmDialog : PageDialog;
  return <Dialog title={plugin.interface?.displayName ?? plugin.name} close={close}>
    <p>{data.value?.plugin.description ?? plugin.interface?.shortDescription ?? plugin.id}</p>
    {(data.value?.plugin.summary?.localVersion ?? plugin.localVersion ?? plugin.version) && <p>{data.value?.plugin.summary?.localVersion ?? plugin.localVersion ?? plugin.version}</p>}
    {data.value?.plugin.mcpServers?.length ? <p>{copy("MCP servers:")} {data.value.plugin.mcpServers.join(', ')}</p> : null}
    <PageError error={error || data.error} retry={data.refresh} />
    {plugin.installed && <footer>{confirm ? <><span>{copy("Uninstall")} {plugin.name}?</span><button type="button" disabled={busy} onClick={() => setConfirm(false)}>{copy("Cancel")}</button><button type="button" disabled={busy} onClick={uninstall}>{copy("Confirm uninstall")}</button></> :
      <button type="button" disabled={busy} onClick={() => setConfirm(true)}>{copy("Uninstall")}</button>}</footer>}
  </Dialog>;
}

export function SkillsSettings({ hostId, cwd }: { hostId: string; cwd?: string }) {
  const read = useCallback(() => request<SkillList>('skills/list', { cwds: cwd ? [cwd] : [], forceReload: true }, { hostId }), [hostId, cwd]);
  const data = usePageData(read);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [selected, setSelected] = useState<Skill>();
  const skills = [...new Map(data.value?.data.flatMap(entry => entry.skills).map(skill => [skill.path, skill]) ?? []).values()];
  async function toggle(skill: Skill, enabled: boolean) {
    if (busy) return; setBusy(true); setError('');
    try { await request('skills/config/write', { path: skill.path, enabled }, { hostId }); data.refresh(); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <PageSection title={copy("Skills")}><button type="button" onClick={data.refresh} disabled={busy}>{copy("Reload skills")}</button>
    <PageError error={error || data.error} retry={data.refresh} />
    {!data.value && !data.error && <p role="status">{copy("Loading skills…")}</p>}
    {data.value && !skills.length && <p>{copy("No skills found for this project.")}</p>}
    {data.value?.data.flatMap(entry => entry.errors ?? []).map((error, index) => <p role="alert" key={index}>{error.message}</p>)}
    {skills.map(skill => <SettingRow key={skill.path} label={<button type="button" className="yard-page-text-button" onClick={() => setSelected(skill)}>{skill.name}</button>}
      description={skill.description} control={<Toggle checked={skill.enabled} disabled={busy} ariaLabel={(copy("Enable") + ' ') + skill.name}
        onChange={enabled => void toggle(skill, enabled)} />} />)}
    {selected && <TextFileDialog title={selected.name} path={selected.path} hostId={hostId} close={() => setSelected(undefined)} />}
  </PageSection>;
}

export function TextFileDialog({ title, path, hostId, close, editable = false }: { title: string; path: string; hostId: string; close(): void; editable?: boolean }) {
  const read = useCallback(async () => {
    const result = await request<{ dataBase64: string }>('fs/readFile', { path }, { hostId });
    return new TextDecoder().decode(Uint8Array.from(atob(result.dataBase64), char => char.charCodeAt(0)));
  }, [path, hostId]);
  const data = usePageData(read);
  const [draft, setDraft] = useState<string>();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function save() {
    if (busy || draft === undefined) return; setBusy(true); setError('');
    try { await request('fs/writeFile', { path, dataBase64: btoa(Array.from(new TextEncoder().encode(draft), byte => String.fromCharCode(byte)).join('')) }, { hostId }); close(); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <PageDialog title={title} close={close}><p className="yard-page-path">{path}</p><PageError error={error || data.error} retry={data.refresh} />
    {data.value !== undefined && <textarea aria-label={title + copy(' contents')} className="yard-page-file" readOnly={!editable} disabled={busy}
      value={draft ?? data.value} onChange={event => setDraft(event.currentTarget.value)} />}
    <footer><button type="button" onClick={close}>{copy("Close")}</button>{editable && <button type="button" disabled={busy || draft === undefined} onClick={() => void save()}>{copy("Save file")}</button>}</footer>
  </PageDialog>;
}

export function McpSettings({ hostId }: { hostId: string }) {
  const read = useCallback(async () => {
    const servers: McpServer[] = []; let cursor: string | null = null; const seen = new Set<string>();
    do {
      const page: { data: McpServer[]; nextCursor: string | null } = await request('mcpServerStatus/list', { cursor, limit: 100 }, { hostId });
      servers.push(...page.data); cursor = page.nextCursor;
      if (cursor && seen.has(cursor)) throw new Error(copy("Repeated MCP server cursor"));
      if (cursor) seen.add(cursor);
    } while (cursor);
    return servers;
  }, [hostId]);
  const data = usePageData(read);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false);
  async function reload() {
    if (busy) return; setBusy(true); setError('');
    try { await request('config/mcpServer/reload', {}, { hostId }); data.refresh(); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <PageSection title={copy("MCP servers")}><button type="button" disabled={busy} onClick={() => void reload()}>{copy("Reload MCP servers")}</button>
    <PageError error={error || data.error} retry={data.refresh} />
    {!data.value && !data.error && <p role="status">{copy("Loading MCP servers…")}</p>}
    {data.value?.length === 0 && <p>{copy("No MCP servers configured. Add servers in Configuration or install a plugin.")}</p>}
    {data.value?.map(server => <SettingRow key={server.name} label={server.name} description={server.error ?? copy(server.authStatus)}
      control={<span>{Object.keys(server.tools).length} {copy("tools")}</span>} />)}
  </PageSection>;
}

export function HooksSettings({ hostId, cwd }: { hostId: string; cwd?: string }) {
  const read = useCallback(() => request<{ data: HookListGroup[] }>('hooks/list', { cwds: cwd ? [cwd] : [] }, { hostId }), [hostId, cwd]);
  const data = usePageData(read);
  const [file, setFile] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const unreviewed = pendingReviewHooks(data.value?.data);

  async function writeConfig(params: ReturnType<typeof buildHookTrustEdits>) {
    if (busy || !params.edits.length) return;
    setBusy(true);
    setError('');
    try {
      await request('config/batchWrite', params, { hostId });
      data.refresh();
    } catch (cause) {
      setError(failureText(cause));
    } finally {
      setBusy(false);
    }
  }

  return <PageSection title={copy("Configured hooks")}>
    <div className="yard-page-inline">
      <button type="button" onClick={data.refresh} disabled={busy}>{copy("Reload hooks")}</button>
      {unreviewed.length > 0 && <button type="button" disabled={busy} onClick={() => void writeConfig(buildHookTrustEdits(unreviewed))}>
        {copy("Allow all (")}{unreviewed.length})
      </button>}
    </div>
    <PageError error={error || data.error} retry={data.refresh} />
    {!data.value && !data.error && <p role="status">{copy("Loading hooks…")}</p>}
    {data.value && !data.value.data.some(entry => entry.hooks.length) && <p>
      {cwd ? copy("No hooks configured for this project.") : copy("No user-level hooks found. Select a project above to inspect and trust project hooks.")}
    </p>}
    {data.value?.data.map(entry => <div key={entry.cwd}>
      {[...entry.warnings, ...entry.errors.map(item => item.message)].map((warning, i) => <p role="alert" key={i}>{warning}</p>)}
      {entry.hooks.map(hook => {
        const trustNeeded = needsHookTrust(hook);
        const toggleable = canToggleHook(hook);
        return <SettingRow key={hook.key} label={hook.eventName} description={hookSummary(hook)}
          control={<div className="yard-page-inline">
            <span>{copy(hookTrustStatusLabel(hook))}</span>
            {trustNeeded && <button type="button" disabled={busy} onClick={() => void writeConfig(buildHookTrustEdits([hook]))}>
              {hook.trustStatus === 'modified' ? copy("Re-trust") : copy("Allow")}
            </button>}
            {toggleable && <Toggle checked={hook.enabled} disabled={busy} ariaLabel={(copy("Enable") + ' ') + hook.eventName + ' hook'}
              onChange={enabled => void writeConfig(buildHookEnabledEdits(hook, enabled))} />}
            <button type="button" disabled={busy} onClick={() => setFile(hook.sourcePath)}>{copy("Review source")}</button>
          </div>} />;
      })}
    </div>)}
    {file && <TextFileDialog title={copy("Hook source")} path={file} hostId={hostId} close={() => setFile(undefined)} />}
  </PageSection>;
}

export function PendingHooksNotice({ hostId, cwd }: { hostId: string; cwd?: string }) {
  const [hooks, setHooks] = useState<HookEntry[]>([]);
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState('');
  const [file, setFile] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!cwd) { setHooks([]); return; }
    try {
      const response = await request<{ data: HookListGroup[] }>('hooks/list', { cwds: [cwd] }, { hostId });
      setHooks(pendingReviewHooks(response.data));
    } catch {
      setHooks([]);
    }
  }, [hostId, cwd]);

  useEffect(() => {
    let active = true;
    setOpen(false);
    setError('');
    if (!cwd) { setHooks([]); return; }
    void request<{ data: HookListGroup[] }>('hooks/list', { cwds: [cwd] }, { hostId })
      .then(response => { if (active) setHooks(pendingReviewHooks(response.data)); })
      .catch(() => { if (active) setHooks([]); });
    return () => { active = false; };
  }, [hostId, cwd]);

  const signature = cwd ? `${hostId}:${cwd}:${hooks.map(h => `${h.key}@${h.currentHash ?? ''}`).join('|')}` : '';
  if (!cwd || !hooks.length || dismissed === signature) return null;

  async function trust(targets: HookEntry[]) {
    const params = buildHookTrustEdits(targets);
    if (busy || !params.edits.length) return;
    setBusy(true);
    setError('');
    try {
      await request('config/batchWrite', params, { hostId });
      await load();
      if (targets.length >= hooks.length) setOpen(false);
    } catch (cause) {
      setError(failureText(cause));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="yard-pending-hooks-banner" role="status">
      <span className="yard-pending-hooks-text">
        {hooks.length === 1 ? '1 unreviewed project hook requires trust before running.' : `${hooks.length} unreviewed project hooks require trust before running.`}
      </span>
      <div className="yard-pending-hooks-actions">
        <button type="button" className="yard-pending-hooks-review" onClick={() => { setError(''); setOpen(true); }}>{copy("Review hooks")}</button>
        <button type="button" className="yard-pending-hooks-dismiss" aria-label={copy("Dismiss hook notice")} onClick={() => setDismissed(signature)}>×</button>
      </div>
    </div>
    {open && <PageDialog title={copy("Review project hooks")} close={() => setOpen(false)}>
      <p>{copy("These hooks were found in the project configuration and will not run until you explicitly allow them.")}</p>
      <div className="yard-hook-review-list">
        {hooks.map(hook => <SettingRow key={hook.key} label={hook.eventName} description={hookSummary(hook)}
          control={<div className="yard-page-inline">
            <span>{copy(hookTrustStatusLabel(hook))}</span>
            <button type="button" disabled={busy} onClick={() => setFile(hook.sourcePath)}>{copy("Review source")}</button>
            <button type="button" disabled={busy} onClick={() => void trust([hook])}>
              {hook.trustStatus === 'modified' ? copy("Re-trust") : copy("Allow")}
            </button>
          </div>} />)}
      </div>
      <PageError error={error} />
      <footer>
        <button type="button" disabled={busy} onClick={() => setOpen(false)}>{copy("Not now")}</button>
        <button type="button" disabled={busy} onClick={() => void trust(hooks)}>{copy("Allow all")}</button>
      </footer>
    </PageDialog>}
    {file && <TextFileDialog title={copy("Hook source")} path={file} hostId={hostId} close={() => setFile(undefined)} />}
  </>;
}

export default function PluginsPage({ route, hosts }: WorkspacePageProps) {
  const [hostId, setHostId] = useState('local');
  const [tab, setTab] = useState(route.startsWith('/skills') ? 'skills' : 'plugins');
  useEffect(() => { setTab(route.startsWith('/skills') ? 'skills' : 'plugins'); }, [route]);
  return <article className="yard-workspace-page" aria-label={copy("Plugins and skills")}><header><h1>{copy("Plugins & skills")}</h1>
    <label>{copy("Host")}<CustomSelect aria-label={copy("Host")} value={hostId} onChange={next => setHostId(next)}>{hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.label}</option>)}</CustomSelect></label></header>
    <nav className="yard-page-tabs" aria-label={copy("Plugin categories")}>{['plugins', 'skills', 'mcp'].map(item => <button type="button" key={item}
      aria-current={tab === item ? 'page' : undefined} onClick={() => setTab(item)}>{item === 'mcp' ? copy("MCP servers") : item[0]!.toUpperCase() + item.slice(1)}</button>)}</nav>
    {tab === 'skills' ? <SkillsSettings key={hostId} hostId={hostId} /> : tab === 'mcp' ? <McpSettings key={hostId} hostId={hostId} /> : <PluginInventory key={hostId} hostId={hostId} />}
  </article>;
}
