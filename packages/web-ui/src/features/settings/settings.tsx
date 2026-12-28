import { FontLibrary, FontPicker } from './font-library.tsx';
import * as React from 'react';
import { useCallback, useState } from 'react';
import {
  AppWindow, Archive, GitBranch, GitFork, GitPullRequest, Globe, Keyboard, MessageSquare, Monitor, MousePointer2,
  Network, PawPrint, Puzzle, Search, Settings as SettingsIcon, Shield, Smile, Sun, Webhook, type LucideIcon,
} from 'lucide-react';
import type { ChromeWindow } from '../browser/browser-bridge.ts';
import type { ChromeConnections, ProjectColor } from '@agent-yard/protocol';
import { installModelProviders } from './model-provider-view.tsx';
import { workspaceThreadRoute } from '../../platform/history-startup.ts';
import { newerVersion } from '../../platform/version.ts';
import { request, sendHostMessage, writeAtom } from '../../platform/host.ts';
import { failureText, fetchHost, PageDialog, PageError, PageSection, SettingRow, Toggle, usePageData, type WorkspacePageProps } from '../../app/page-controls.tsx';
import { HooksSettings, McpSettings, PluginInventory, TextFileDialog } from './plugins.tsx';
import {
  CHAT_WIDTH_DEFAULT, CHAT_WIDTH_FULL_SLIDER, CHAT_WIDTH_MIN, CHAT_WIDTH_STEP, chatWidthPreviewRatio,
  chatWidthToSlider, formatChatWidthLabel, normalizeChatWidth, sliderToChatWidth, type ChatWidthSetting,
} from '../../platform/chat-width.ts';
import { defaultTheme, fontFamilyValue, previewChatWidth, themePalette, themeSetting, usePreference, writePreference,
  type ThemePalette, type ThemeVariant } from '../../platform/preferences.ts';
import { threadDisplayTitle } from '../composer/composer-input.ts';
import { FeishuSettings } from '../integrations/feishu/feishu-settings.tsx';
import { CodeupSettings } from '../integrations/codeup/codeup-settings.tsx';
import { NotificationSettings } from './notification-settings.tsx';
import { PortForwardingSettings } from './port-forwarding-settings.tsx';
import { ConnectionColorSwatches } from '../sidebar/connection-color.tsx';

installModelProviders(React);
const nativeSettings = window as unknown as Window & {
  workbenchModelProviderSettings(ui: unknown): React.ReactNode;
};
const Section = Object.assign(({ children }: { children: React.ReactNode }) => <section className="yard-page-section">{children}</section>, {
  Header: ({ title }: { title: string }) => <h2>{title}</h2>, Content: ({ children }: { children: React.ReactNode }) => <>{children}</>,
});
const NotificationButton = ({ children, onClick, disabled }: { children: React.ReactNode; onClick(): void; disabled: boolean }) =>
  <button type="button" disabled={disabled} onClick={onClick}>{children}</button>;
interface SettingsTab { id: string; label: string; icon: LucideIcon; description: string }
const groups: { name: string; tabs: SettingsTab[] }[] = [
  { name: 'App', tabs: [
    { id: 'general-settings', label: 'General', icon: SettingsIcon, description: 'Set your app preferences and defaults' },
    { id: 'appearance', label: 'Appearance', icon: Sun, description: 'Customize how Yard looks and feels' },
    { id: 'agent', label: 'Configuration', icon: Shield, description: 'Configure agent defaults for new chats' },
    { id: 'personalization', label: 'Personalization', icon: Smile, description: 'Customize instructions and how the agent responds' },
    { id: 'pets', label: 'Mini & Pets', icon: PawPrint, description: 'Choose how the desktop pet appears and behaves' },
    { id: 'keyboard-shortcuts', label: 'Keyboard shortcuts', icon: Keyboard, description: 'Reference shortcuts for common actions' },
  ] },
  { name: 'Data & Privacy', tabs: [
    { id: 'archived-chats', label: 'Archived chats', icon: Archive, description: 'Review and restore conversations you have archived' },
  ] },
  { name: 'Integrations', tabs: [
    { id: 'plugins-settings', label: 'Plugins', icon: Puzzle, description: 'Manage installed plugins and MCP servers' },
    { id: 'computer-use', label: 'Computer use', icon: MousePointer2, description: 'Control desktop applications through the computer use plugin' },
    { id: 'browser-use', label: 'Browser', icon: AppWindow, description: 'Connect a browser and manage site access' },
    { id: 'feishu', label: 'Feishu', icon: MessageSquare, description: 'Connect your Feishu account to Yard' },
    { id: 'codeup', label: 'Codeup', icon: GitPullRequest, description: 'Connect Codeup to browse and manage merge requests' },
    { id: 'network', label: 'Network', icon: Network, description: 'Choose how Yard services connect to the network' },
  ] },
  { name: 'Coding', tabs: [
    { id: 'hooks-settings', label: 'Hooks', icon: Webhook, description: 'Run scripts when conversation events occur' },
    { id: 'connections', label: 'Connections', icon: Globe, description: 'Connect to other hosts over SSH and forward ports' },
    { id: 'git-settings', label: 'Git', icon: GitBranch, description: 'Configure Git publishing defaults' },
    { id: 'local-environments', label: 'Environments', icon: Monitor, description: 'Inspect project environments and instructions' },
    { id: 'worktrees', label: 'Worktrees', icon: GitFork, description: 'Configure how worktrees are created and cleaned up' },
  ] },
];
const hostScopedSections = new Set(['agent', 'personalization', 'archived-chats', 'plugins-settings', 'computer-use', 'hooks-settings', 'git-settings', 'local-environments', 'worktrees']);
const projectScopedSections = new Set(['agent', 'plugins-settings', 'computer-use', 'hooks-settings', 'git-settings', 'local-environments', 'worktrees']);

function PreferenceRow({ label, description, setting, fallback, options, numeric }: {
  label: string; description?: string; setting: string; fallback: string | number | boolean; options?: [string, string][]; numeric?: { min: number; max: number };
}) {
  const value = usePreference(setting, fallback);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function save(next: string | number | boolean) {
    if (busy) return; setBusy(true); setError('');
    try { await writePreference(setting, next); if (setting === 'show-context-window-usage') await writeAtom(setting, next); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <><SettingRow label={label} description={description} control={typeof fallback === 'boolean' ?
    <Toggle checked={value === true} disabled={busy} ariaLabel={label} onChange={next => void save(next)} /> : options ?
      <select aria-label={label} disabled={busy} value={String(value)} onChange={event => void save(event.currentTarget.value)}>
        {!options.some(([key]) => key === String(value)) && <option value={String(value)}>{String(value)}</option>}
        {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select> :
      <input aria-label={label} type="number" min={numeric?.min} max={numeric?.max} disabled={busy} value={Number(value)}
        onChange={event => { if (event.currentTarget.value && event.currentTarget.validity.valid) void save(Number(event.currentTarget.value)); }} />} />
    <PageError error={error} /></>;
}

const services = [
  ['feishu', 'Feishu', 'open.feishu.cn · accounts.feishu.cn'],
  ['codeup', 'Codeup', 'openapi-rdc.aliyuncs.com'],
  ['push', 'Browser push', 'Notification delivery to subscribed browsers'],
] as const;

function NetworkSettings() {
  const [routes, setRoutes] = useState<Record<string, boolean>>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const endpoint = '/api/yard/network';
  React.useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal }).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(setRoutes).catch(() => { if (!controller.signal.aborted) setMessage('Cannot load network settings.'); });
    return () => controller.abort();
  }, []);
  async function save() {
    setBusy(true);
    try {
      const result = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(routes) });
      if (!result.ok) throw Error();
      setMessage('Saved. New requests use these routes.');
    } catch { setMessage('Cannot save network settings.'); }
    finally { setBusy(false); }
  }
  return <>
    <PageSection title="Service routing">
      <p className="yard-page-muted">Selected services use the Yard server’s system proxy settings. Others connect directly.</p>
      {services.map(([key, label, description]) => <SettingRow key={key} label={label} description={description}
        control={<input type="checkbox" aria-label={'Use system proxy for ' + label} disabled={!routes || busy}
          checked={routes?.[key] ?? false} onChange={event => { setRoutes({ ...routes, [key]: event.target.checked }); setMessage(''); }} />} />)}
      <SettingRow label={<span role="status">{message}</span>} control={<button type="button" disabled={!routes || busy}
        onClick={() => void save()}>Save routes</button>} />
    </PageSection>
    <UpdateProxy />
  </>;
}

function UpdateProxy() {
  const [mode,setMode] = useState('');
  const [address,setAddress] = useState('');
  const [location,setLocation] = useState('local');
  const [windows,setWindows] = useState(false);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const endpoint = '/api/yard/update-proxy';
  React.useEffect(()=>{
    const controller = new AbortController();
    void fetch(endpoint,{signal:controller.signal}).then(async response=>{
      const {setting,windowsHost} = await response.json();
      setWindows(windowsHost);
      setAddress(setting.address || '');
      setLocation(setting.location || 'local');
      setMode(setting.mode);
    }).catch(()=>{ if (!controller.signal.aborted) setMessage('Could not load update proxy.'); });
    return ()=>controller.abort();
  },[]);
  async function submit(action:'test'|'save') {
    setBusy(true);
    setMessage(action === 'test' ? 'Testing connection…' : 'Saving…');
    try {
      const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,setting:{mode,location,address}})});
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      if (action === 'save') {
        setMessage('Saved. New update requests use this setting.');

      } else setMessage('Connected. Latest release: ' + result.version);
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }
  const disabled = busy || !mode || (mode === 'manual' && !address.trim());
  return <PageSection title="Software updates">
    <SettingRow label="Update proxy" description="Yard update checks and downloads (GitHub by default). Git commands keep their own settings."
      control={<select aria-label="Update proxy" disabled={busy || !mode} value={mode}
        onChange={event=>{setMode(event.target.value);setMessage('');}}>
        <option value="system">System environment</option><option value="direct">No proxy</option>
        <option value="manual">Manual</option></select>} />
    {mode === 'manual' && <>
      {windows && <SettingRow label="Proxy location" control={<select aria-label="Proxy location" disabled={busy}
        value={location} onChange={event=>{setLocation(event.target.value);setMessage('');}}>
        <option value="local">Current system</option><option value="windows">Windows host</option></select>} />}
      <SettingRow label="Proxy address" description="HTTP or HTTPS with a port. Omit credentials."
        control={<input aria-label="Proxy address" type="url" autoComplete="off" disabled={busy}
          placeholder="http://host:port" value={address} onChange={event=>{setAddress(event.target.value);setMessage('');}} />} />
    </>}
    <SettingRow label={<span role="status">{message}</span>} control={<>
      <button type="button" disabled={disabled} onClick={()=>void submit('test')}>Test connection</button>
      <button type="button" disabled={disabled} onClick={()=>void submit('save')}>Save proxy</button></>} />
  </PageSection>;
}

function GeneralSettings({ hostId }: { hostId: string }) {
  const [version, setVersion] = useState('');
  const [update, setUpdate] = useState<{version?:string; latest?:string; url?:string; offline?:boolean; notes?:string; downloaded?:boolean;
    updateStatus?:'idle'|'running'|'succeeded'|'failed'; updateError?:string; updateReceived?:number; updateTotal?:number}>({});
  const [checking, setChecking] = useState(true);
  const requestId = React.useRef(0);
  const check = useCallback(async (refresh:boolean, signal?:AbortSignal) => {
    const id = ++requestId.current;
    setChecking(true);
    try {
      const response = await fetch('/api/yard/version' + (refresh ? '?refresh=1' : ''),{signal});
      if (!response.ok) throw Error('Update check failed');
      const info = await response.json();
      if (requestId.current === id && !signal?.aborted) { setVersion(info.version); setUpdate(info); }
    } catch { if (requestId.current === id && !signal?.aborted) setUpdate({offline:true}); }
    finally { if (requestId.current === id && !signal?.aborted) setChecking(false); }
  },[]);
  React.useEffect(() => {
    const controller = new AbortController();
    void check(false,controller.signal);
    const timer = setInterval(()=>void check(false,controller.signal), 3600000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [check]);
  const downloading = update.updateStatus === 'running';
  React.useEffect(() => {
    if (!downloading) return;
    const timer = setInterval(() => {
      void fetch('/api/yard/version').then(response => response.ok ? response.json() : undefined)
        .then(info => { if (info) setUpdate(info); }).catch(() => {});
    }, 500);
    return () => clearInterval(timer);
  }, [downloading]);
  const newer = newerVersion(update.latest, version);
  const downloaded = newer && !!update.downloaded;
  async function download() {
    try {
      const response = await fetch('/api/yard/update/download', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!response.ok) throw Error((await response.json()).error || 'Update could not start.');
      await check(false);
    } catch (error) { setUpdate(current => ({ ...current, updateError: (error as Error).message })); }
  }
  async function restart() {
    try {
      const response = await fetch('/api/yard/update/restart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!response.ok) throw Error((await response.json()).error || 'Update could not restart.');
      for (let attempt = 0; attempt < 90; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        let next: typeof update | undefined;
        try {
          const response = await fetch('/api/yard/version');
          if (response.ok) next = await response.json();
        } catch { continue; }
        if (!next) continue;
        if (next.updateStatus === 'failed' && next.updateError) throw Error(next.updateError);
        if (next.version && next.version !== version) { location.reload(); return; }
      }
      throw Error('Agent Yard did not finish restarting. Reload the page to check.');
    } catch (error) { setUpdate(current => ({ ...current, updateError: (error as Error).message })); }
  }
  return <><PageSection title="Interface">
    <PreferenceRow label="Language" setting="localeOverride" fallback=""
      description="Applies to supported areas, including quotes and Usage. Default keeps Yard’s existing language settings."
      options={[['', 'Default'], ['en-US', 'English'], ['zh-CN', '简体中文']]} />
  </PageSection>
  <PageSection title="Composer">
    <PreferenceRow label="Enter behavior" setting="composerEnterBehavior" fallback="enter" options={[
      ['enter', 'Enter to send'], ['cmdIfMultiline', 'Ctrl/Cmd+Enter for multiline messages'], ['cmdAlways', 'Ctrl/Cmd+Enter to send'],
    ]} />
    <PreferenceRow label="Follow-up messages" description="Choose whether to queue a message or steer the current run." setting="followUpQueueMode" fallback="queue"
      options={['queue', 'steer'].map(value => [value, value === 'queue' ? 'Queue' : 'Steer'])} />
    <PreferenceRow label="Show context window usage" setting="show-context-window-usage" fallback={false} />
  </PageSection>
    <PageSection title="Browser notifications"><NotificationSettings Row={SettingRow} Toggle={Toggle} Button={NotificationButton} /></PageSection>
    <PageSection title="About">
      <SettingRow label={'Agent Yard ' + version}
        description={downloading ? 'Downloading version ' + update.latest + (update.updateTotal ? ' ' + Math.round((update.updateReceived ?? 0) / update.updateTotal * 100) + '%' : '…')
          : checking ? 'Checking for updates…' : update.offline ? 'Update check unavailable. Try again later.'
          : newer ? (downloaded ? 'Version ' + update.latest + ' downloaded. Restart Agent Yard to finish updating.' : 'Version ' + update.latest + ' available.') : 'Up to date'}
        control={<><button type="button" disabled={checking || downloading} onClick={()=>void check(true)}>Check for updates</button>
          {newer && !downloaded && !downloading && <button type="button" disabled={checking} onClick={()=>void download()}>Download update</button>}
          {downloaded && <button type="button" disabled={checking} onClick={()=>void restart()}>Restart to update</button>}</>} />
      {newer && <SettingRow label="Release notes" description={update.notes}
        control={<>{update.url && <a href={update.url} target="_blank" rel="noreferrer">View release</a>}
          {update.updateError && <span role="alert">{update.updateError}</span>}</>} />}
    </PageSection>

    {nativeSettings.workbenchModelProviderSettings({ useHost: () => hostId, Row: SettingRow, Toggle, Section })}
  </>;
}

function ThemeSample({ theme }: { theme: ThemeVariant }) {
  const palette = themePalette(theme, usePreference<Partial<ThemePalette> | null>(themeSetting(theme), null));
  return <span className="yard-sample" style={{ background: palette.background, color: palette.foreground }}>
    <span><i /><i /><i /></span>
    <span><b style={{ background: palette.accent }} /><i /><i /><i />
      <em><b style={{ background: palette.accent }} /></em></span>
  </span>;
}

function AppearanceSettings() {
  const mode = usePreference<string>('appearanceTheme', 'system');
  const motion = usePreference<string>('reduced-motion-preference', 'system');
  const [error, setError] = useState('');
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  React.useEffect(() => {
    const system = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setDark(system.matches);
    system.addEventListener('change', sync);
    return () => system.removeEventListener('change', sync);
  }, []);
  const active = mode === 'system' ? dark ? 'dark' : 'light' : mode === 'dark' ? 'dark' : 'light';
  async function select(key: string, next: string) {
    setError('');
    try { await writePreference(key, next); } catch (cause) { setError(failureText(cause)); }
  }
  return <section className="yard-appearance">
    <div className="yard-modes" role="group" aria-label="Theme">
      {(['light','dark','system'] as const).map(choice =>
        <button key={choice} type="button" aria-pressed={mode === choice}
          onClick={() => void select('appearanceTheme', choice)}>
          <span aria-hidden="true" className="yard-window">
            {choice !== 'dark' && <ThemeSample theme="light" />}
            {choice !== 'light' && <ThemeSample theme="dark" />}
          </span>
          <span>{choice === 'system' ? 'System' : choice === 'dark' ? 'Dark' : 'Light'}</span>
        </button>)}
    </div>
    <PageError error={error} />
    <ThemeEditor key={active} theme={active} />
    <FontLibrary />
    <ChatWidthEditor />
    <div className="yard-motion">Reduce motion
      <div role="group" aria-label="Reduce motion">
        {([['system','System'],['on','On'],['off','Off']] as const).map(([key,name]) =>
          <button key={key} type="button" aria-pressed={motion === key}
            onClick={() => void select('reduced-motion-preference', key)}>{name}</button>)}
      </div>
    </div>
  </section>;
}

function ThemeEditor({ theme }: { theme: ThemeVariant }) {
  const setting = themeSetting(theme);
  const value = themePalette(theme, usePreference<Partial<ThemePalette> | null>(setting, null));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const title = theme === 'light' ? 'Light theme' : 'Dark theme';
  async function save(next: ThemePalette | null) {
    setBusy(true); setError('');
    try { await writePreference(setting, next); }
    catch (error) { setError(failureText(error)); }
    finally { setBusy(false); }
  }
  const fonts = [['uiFontFamily', 'UI font'], ['codeFontFamily', 'Code font']] as const;
  return <fieldset className="yard-theme-palette" aria-label={title} disabled={busy}>
    <div className="yard-palette-title"><strong>{title}</strong>
      <button type="button" aria-label={'Reset ' + title} disabled={Object.keys(value).every(key =>
        value[key as keyof ThemePalette] === defaultTheme[theme][key as keyof ThemePalette])}
        onClick={() => void save(null)}>Reset</button>
    </div>
    <div className="yard-swatches">
      {([['accent', 'Accent'], ['background', 'Background'], ['foreground', 'Text']] as const).map(([key, label]) =>
        <label key={key}><input aria-label={title + ' ' + label} type="color" value={value[key]}
          onChange={event => void save({ ...value, [key]: event.currentTarget.value })} />
          <span>{label}<small>{value[key].toUpperCase()}</small></span></label>)}
    </div>
    {fonts.map(([key, label]) => <div className="yard-font-row" key={key}>{label}
      <FontPicker code={key === 'codeFontFamily'} label={title + ' ' + label} value={value[key]} save={raw => {
        const font = fontFamilyValue(raw);
        if (raw && !font) { setError('Enter one or more font family names.'); return; }
        if (font !== value[key]) void save({ ...value, [key]: font });
      }} />
      <PreferenceRow label={label + ' size'} setting={key === 'uiFontFamily' ? 'sansFontSize' : 'codeFontSize'}
        fallback={key === 'uiFontFamily' ? 14 : 12} numeric={{ min: key === 'uiFontFamily' ? 11 : 10, max: 24 }} />
    </div>)}
    <PageError error={error} />
  </fieldset>;
}

const DEFAULT_CHAT_WIDTH_FRACTION =
  (CHAT_WIDTH_DEFAULT - CHAT_WIDTH_MIN) / (CHAT_WIDTH_FULL_SLIDER - CHAT_WIDTH_MIN);

function ChatWidthEditor() {
  const saved = normalizeChatWidth(usePreference<unknown>('chatWidth', CHAT_WIDTH_DEFAULT));
  const [draft, setDraft] = useState<ChatWidthSetting | null>(null);
  const [draggingUi, setDraggingUi] = useState(false);
  const [error, setError] = useState('');
  const dragging = React.useRef(false);
  const latestDraft = React.useRef<ChatWidthSetting>(saved);
  const commitSeq = React.useRef(0);
  const current = draft ?? saved;
  const sliderValue = chatWidthToSlider(current);
  const progress = ((sliderValue - CHAT_WIDTH_MIN) / (CHAT_WIDTH_FULL_SLIDER - CHAT_WIDTH_MIN)) * 100;
  const previewPercent = Math.round(chatWidthPreviewRatio(current) * 100);

  React.useEffect(() => () => { previewChatWidth(null); }, []);

  async function commit(next: ChatWidthSetting) {
    if (next === saved) {
      setDraft(null);
      previewChatWidth(null);
      return;
    }
    const seq = ++commitSeq.current;
    setError('');
    try {
      await writePreference('chatWidth', next);
      if (commitSeq.current === seq) setDraft(null);
    } catch (cause) {
      if (commitSeq.current === seq) {
        setDraft(null);
        previewChatWidth(null);
        setError(failureText(cause));
      }
    }
  }

  function startDrag() {
    if (dragging.current) return;
    dragging.current = true;
    setDraggingUi(true);
    latestDraft.current = current;
    const finish = () => {
      if (!dragging.current) return;
      dragging.current = false;
      setDraggingUi(false);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      void commit(latestDraft.current);
    };
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const next = sliderToChatWidth(Number(event.currentTarget.value));
    latestDraft.current = next;
    setDraft(next);
    previewChatWidth(next);
    if (!dragging.current) void commit(next);
  }

  function reset() {
    latestDraft.current = CHAT_WIDTH_DEFAULT;
    setDraft(CHAT_WIDTH_DEFAULT);
    previewChatWidth(CHAT_WIDTH_DEFAULT);
    void commit(CHAT_WIDTH_DEFAULT);
  }

  const defaultMarkLeft = `calc(9px + (100% - 18px) * ${DEFAULT_CHAT_WIDTH_FRACTION})`;

  return <section className="yard-chat-width" aria-label="Conversation width">
    <div className="yard-chat-width-header">
      <div>
        <strong>Conversation width</strong>
        <small>Drag to adjust the reading column and composer width.</small>
      </div>
      <div className="yard-chat-width-actions">
        <output className="yard-chat-width-value" aria-live="polite">{formatChatWidthLabel(current)}</output>
        <button type="button" aria-label="Reset conversation width" disabled={current === CHAT_WIDTH_DEFAULT}
          onClick={reset}>Reset</button>
      </div>
    </div>
    <div className="yard-chat-width-preview" aria-hidden="true" data-dragging={draggingUi ? 'true' : undefined}>
      <div className="yard-chat-width-preview-column" style={{ width: `${previewPercent}%` }}>
        <span className="yard-chat-width-preview-user" />
        <span className="yard-chat-width-preview-assistant" />
        <span className="yard-chat-width-preview-assistant short" />
        <span className="yard-chat-width-preview-composer"><i /></span>
      </div>
    </div>
    <div className="yard-chat-width-slider-wrap">
      <div className="yard-chat-width-track" style={{ '--yard-slider-progress': `${progress}%` } as React.CSSProperties}>
        <span className="yard-chat-width-default-mark" style={{ left: defaultMarkLeft }} aria-hidden="true" />
        <input className="yard-chat-width-slider" type="range" aria-label="Conversation width"
          aria-valuetext={formatChatWidthLabel(current)}
          min={CHAT_WIDTH_MIN} max={CHAT_WIDTH_FULL_SLIDER} step={CHAT_WIDTH_STEP}
          value={sliderValue} onPointerDown={startDrag} onChange={handleChange} />
      </div>
      <div className="yard-chat-width-ticks" aria-hidden="true">
        <span>{CHAT_WIDTH_MIN} px</span>
        <span className="yard-chat-width-tick-default" style={{ left: defaultMarkLeft }}>Default ({CHAT_WIDTH_DEFAULT} px)</span>
        <span>Full</span>
      </div>
    </div>
    <PageError error={error} />
  </section>;
}

function ConfigurationSettings({ hostId, cwd }: { hostId: string; cwd?: string }) {
  const read = useCallback(() => request<{ config: Record<string, unknown>; layers?: { version?: string; name?: unknown }[] }>('config/read', { includeLayers: true, cwd: cwd ?? null }, { hostId }), [hostId, cwd]);
  const data = usePageData(read);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [file, setFile] = useState<string>();
  const fields: [string, string, [string, string][]][] = [
    ['approval_policy', 'Approval policy', [['untrusted', 'Untrusted commands'], ['on-request', 'On request'], ['never', 'Never ask']]],
    ['sandbox_mode', 'Sandbox settings', [['read-only', 'Read only'], ['workspace-write', 'Workspace write'], ['danger-full-access', 'Full access']]],
    ['web_search', 'Web search', [['disabled', 'Disabled'], ['cached', 'Cached'], ['live', 'Live']]],
    ['model_verbosity', 'Output detail', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]],
    ['model_reasoning_summary', 'Reasoning summary', [['auto', 'Auto'], ['concise', 'Concise'], ['detailed', 'Detailed'], ['none', 'None']]],
  ];
  async function save(key: string, value: string) {
    if (busy) return; setBusy(true); setError('');
    try { await request('config/batchWrite', { edits: [{ keyPath: key, value: value || null, mergeStrategy: 'upsert' }],
      filePath: null, expectedVersion: null, reloadUserConfig: true }, { hostId }); data.refresh(); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <PageSection title="Agent defaults"><p>Changes save to this host’s user configuration and apply to new chats. Project overrides and managed policies may take precedence.</p>
    <button type="button" onClick={() => {
      void fetchHost<{ codexHome: string }>('codex-home', {}, hostId).then(value => setFile(value.codexHome + '/config.toml')).catch(error => setError(failureText(error)));
    }}>Edit config.toml</button>
    <PageError error={error || data.error} retry={data.refresh} />
    {!data.value && !data.error && <p role="status">Loading configuration…</p>}
    {data.value && fields.map(([key, label, options]) => {
      const current = data.value!.config[key];
      return <SettingRow key={key} label={label} description={typeof current === 'object' && current !== null ? JSON.stringify(current) : undefined}
        control={<select aria-label={label} disabled={busy} value={typeof current === 'string' ? current : ''} onChange={event => void save(key, event.currentTarget.value)}>
          <option value="">Model default</option>{typeof current === 'string' && !options.some(([id]) => id === current) && <option>{current}</option>}
          {options.map(([key, title]) => <option key={key} value={key}>{title}</option>)}</select>} />;
    })}
    {file && <TextFileDialog title="config.toml" path={file} hostId={hostId} editable close={() => { setFile(undefined); data.refresh(); }} />}
  </PageSection>;
}

function PersonalizationSettings({ hostId }: { hostId: string }) {
  const [file, setFile] = useState<string>(), [error, setError] = useState('');
  return <PageSection title="Custom instructions"><SettingRow label="Codex instructions" description="Edit AGENTS.md on the selected host. Repository instructions may also apply."
    control={<button type="button" onClick={() => {
      void fetchHost<{ codexHome: string }>('codex-home', {}, hostId).then(value => setFile(value.codexHome + '/AGENTS.md')).catch(error => setError(failureText(error)));
    }}>Edit custom instructions</button>} /><PageError error={error} />
    {file && <TextFileDialog title="AGENTS.md" path={file} hostId={hostId} editable close={() => setFile(undefined)} />}
  </PageSection>;
}

function ArchivedSettings({ hostId, navigate }: { hostId: string; navigate(route: string): void }) {
  const [cursor, setCursor] = useState<string | null>(null);
  const read = useCallback(() => request<{ data: { id: string; name?: string; title?: string; preview: string }[]; nextCursor: string | null }>('thread/list', {
    archived: true, cursor, limit: 50, sortKey: 'updated_at', sortDirection: 'desc', modelProviders: [], useStateDbOnly: true,
  }, { hostId }), [hostId, cursor]);
  const data = usePageData(read);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function unarchive(id: string) {
    if (busy) return; setBusy(true); setError('');
    try { await request('thread/unarchive', { threadId: id }, { hostId }); data.refresh(); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <PageSection title="Archived conversations"><PageError error={error || data.error} retry={data.refresh} />
    {!data.value && !data.error && <p role="status">Loading archived chats…</p>}
    {data.value?.data.length === 0 && <p>No archived chats.</p>}
    {data.value?.data.map(thread => <SettingRow key={thread.id} label={<button type="button" className="yard-page-text-button" onClick={() => navigate(workspaceThreadRoute(hostId, thread.id))}>
      {threadDisplayTitle(thread.name ?? thread.title, thread.preview, 'Untitled chat')}</button>} control={<button type="button" disabled={busy} onClick={() => void unarchive(thread.id)}>Unarchive</button>} />)}
    <div className="yard-page-inline">{cursor && <button type="button" onClick={() => setCursor(null)}>First page</button>}
      {data.value?.nextCursor && <button type="button" onClick={() => setCursor(data.value!.nextCursor)}>Next page</button>}</div>
  </PageSection>;
}

interface SshConnection { hostId: string; displayName: string; sshHost: string; sshAlias: string | null; sshPort: number | null; identity: null; autoConnect: boolean; color?: ProjectColor }
function ConnectionsSettings() {
  const read = useCallback(() => fetchHost<{ remoteConnections: SshConnection[] }>('refresh-remote-connections'), []);
  const data = usePageData(read);
  const [editor, setEditor] = useState<SshConnection>(), [deleting, setDeleting] = useState<SshConnection>();
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function writeColor(hostId: string, color: ProjectColor | null) {
    const current = (await fetchHost<{ value?: unknown }>('get-global-state', { key: 'remote-host-globe-color-by-host-id' })).value;
    const colors = current && typeof current === 'object' && !Array.isArray(current) ? { ...current as Record<string, unknown> } : {};
    if (color) colors[hostId] = color; else delete colors[hostId];
    await fetchHost('set-global-state', { key: 'remote-host-globe-color-by-host-id', value: Object.keys(colors).length ? colors : undefined });
  }
  async function save(connections: SshConnection[], colorHostId?: string) {
    if (busy) return; setBusy(true); setError('');
    try {
      const changed = connections.find(connection => connection.hostId === colorHostId);
      await fetchHost('save-codex-managed-remote-ssh-connections', { remoteConnections: connections });
      if (colorHostId) await writeColor(colorHostId, changed?.color ?? null);
      setEditor(undefined); setDeleting(undefined); data.refresh();
    }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <><PageSection title="SSH connections"><div className="yard-page-section-heading"><p>Connect to Codex on another host using your SSH configuration.</p>
    <button type="button" disabled={!data.value || busy} onClick={() => setEditor({ hostId: 'remote-ssh-' + crypto.randomUUID(), displayName: '', sshHost: '', sshAlias: null, sshPort: null, identity: null, autoConnect: false })}>Add SSH host</button></div>
    <PageError error={error || data.error} retry={data.refresh} />
    {data.value?.remoteConnections.length === 0 && <p>No SSH hosts configured.</p>}
    {data.value?.remoteConnections.map(connection => <SettingRow key={connection.hostId} label={<span className="yard-connection-setting-label"><Globe size={14} className="yard-connection-icon" data-connection-color={connection.color} aria-hidden="true" />{connection.displayName}</span>} description={connection.sshAlias ?? connection.sshHost}
      control={<div className="yard-page-inline"><Toggle checked={connection.autoConnect} disabled={busy} ariaLabel={'Auto-connect ' + connection.displayName} onChange={autoConnect => {
        setBusy(true); setError(''); void fetchHost('set-remote-connection-auto-connect', { autoConnect }, connection.hostId)
          .catch(error => setError(failureText(error))).finally(() => { data.refresh(); setBusy(false); });
      }} /><button type="button" disabled={busy} onClick={() => setEditor(connection)}>Edit</button>
        <button type="button" disabled={busy} onClick={() => setDeleting(connection)}>Remove</button></div>} />)}
    {editor && <PageDialog title={data.value?.remoteConnections.some(connection => connection.hostId === editor.hostId) ? 'Edit connection' : 'Add SSH connection'} close={() => setEditor(undefined)}><form onSubmit={event => {
      event.preventDefault(); void save([...(data.value?.remoteConnections ?? []).filter(connection => connection.hostId !== editor.hostId), editor], editor.hostId);
    }}><fieldset disabled={busy}><label>Name<input required value={editor.displayName} onChange={event => setEditor({ ...editor, displayName: event.currentTarget.value })} /></label>
      <div className="yard-connection-setting-color"><span>Color</span>
        <ConnectionColorSwatches value={editor.color ?? 'black'} change={color => setEditor({ ...editor, color })} disabled={busy} /></div>
      <label>SSH host or alias<input required value={editor.sshAlias ?? editor.sshHost} onChange={event => setEditor({ ...editor, sshHost: event.currentTarget.value, sshAlias: null })} /></label>
      <label>Port (optional)<input type="number" min={1} max={65535} value={editor.sshPort ?? ''} onChange={event => setEditor({ ...editor, sshPort: event.currentTarget.value ? Number(event.currentTarget.value) : null })} /></label>
      <PageError error={error} /><footer><button type="button" onClick={() => setEditor(undefined)}>Cancel</button><button type="submit">Save SSH host</button></footer></fieldset></form></PageDialog>}
    {deleting && <PageDialog title="Remove SSH host?" close={() => setDeleting(undefined)}><p>Remove {deleting.displayName}? Active connections to this host will close.</p>
      <PageError error={error} /><footer><button type="button" onClick={() => setDeleting(undefined)}>Cancel</button><button type="button" disabled={busy}
        onClick={() => void save(data.value!.remoteConnections.filter(connection => connection.hostId !== deleting.hostId), deleting.hostId)}>Remove</button></footer></PageDialog>}
  </PageSection><PortForwardingSettings /></>;
}

function BrowserSettings() {
  const bridge = (window as ChromeWindow).workbenchChrome;
  const read = useCallback(() => bridge ? bridge.connections() : Promise.reject(new Error('Browser connection is unavailable.')), [bridge]);
  const data = usePageData(read);
  const [state, setState] = useState<ChromeConnections>(), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const current = state ?? data.value;
  async function act(operation: 'pair' | 'disconnect') {
    if (!bridge || busy) return; setBusy(true); setError('');
    try { setState(await bridge.connections(operation)); } catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <PageSection title="Browser connections"><p>Connect Chrome on this device so Codex can use the browser you choose.</p><PageError error={error || data.error} retry={data.refresh} />
    <SettingRow label="This device" description={current?.client.label ?? 'Chrome client'} control={<span>{current?.client.connected ? 'Connected' : 'Disconnected'}</span>} />
    <div className="yard-page-inline"><button type="button" disabled={busy} onClick={() => void act(current?.client.connected ? 'disconnect' : 'pair')}>
      {current?.client.connected ? 'Disconnect Chrome' : 'Pair Chrome'}</button><button type="button" onClick={() => { setState(undefined); data.refresh(); }}>Refresh connection</button>
      <a href="/chrome-client" target="_blank" rel="noreferrer">Chrome client setup</a></div>
    {current?.pairing && <p role="status">Pairing code: <code>{current.pairing.token}</code> · expires {new Date(current.pairing.expiresAt).toLocaleTimeString()}</p>}
    <SettingRow label="Server browser" description={current?.server.label} control={<span>{current?.server.configured ? 'Configured' : 'Not configured'}</span>} />
  </PageSection>;
}

function PetsSettings() {
  const read = useCallback(() => fetchHost<{ avatarDirectory: string; avatars: { id: string; displayName: string }[] }>('custom-avatars'), []);
  const data = usePageData(read);
  const [error, setError] = useState('');
  return <PageSection title="Desktop pet"><SettingRow label="Pet visibility" description="Show or hide your pet in this browser."
    control={<button type="button" onClick={() => { void sendHostMessage({ type: 'avatar-overlay-open' }).catch(error => setError(failureText(error))); }}>Show / hide Pet</button>} />
    <PreferenceRow label="Pet" setting="selected-avatar-id" fallback="codex" options={[
      ...['Codex', 'Dewey', 'Fireball', 'Hoots', 'Rocky', 'Seedy', 'Stacky', 'BSOD', 'Null Signal'].map(name => [name.toLowerCase().replaceAll(' ', '-'), name] as [string, string]),
      ...(data.value?.avatars.map(avatar => [avatar.id, avatar.displayName] as [string, string]) ?? []),
    ]} /><PreferenceRow label="Pet size" setting="avatar-overlay-mascot-width-px" fallback={112} numeric={{ min: 64, max: 320 }} />
    {data.value && <p>Custom pets: <code>{data.value.avatarDirectory}</code></p>}<PageError error={error || data.error} retry={data.refresh} />
  </PageSection>;
}

function CodingSettings({ section, cwd, hostId }: { section: string; cwd?: string; hostId: string }) {
  const [file, setFile] = useState<string>();
  const title = section === 'git-settings' ? 'Publishing' : section === 'worktrees' ? 'Worktree defaults' : 'Project environment';
  return <PageSection title={title}>
    {section === 'git-settings' ? <p>Use Git in chat or the terminal for the selected project. Branches, commits and pull requests follow the project’s instructions.</p> :
      section === 'worktrees' ? <p>Yard runs chats in their selected project directory. Manage Git worktrees in chat or the terminal, then add the worktree as a project.</p> :
        <p>Project setup is defined in the repository. Review its environment file or project instructions before running setup commands.</p>}
    <SettingRow label="Selected project directory" control={<code>{cwd ?? 'Choose a project above'}</code>} />
    {cwd && <div className="yard-page-inline"><button type="button" onClick={() => setFile(cwd + '/AGENTS.md')}>Review project instructions</button>
      {section === 'local-environments' && <button type="button" onClick={() => setFile(cwd + '/.codex/environments/environment.toml')}>Review environment.toml</button>}</div>}
    <p className="yard-page-muted">Desktop controls for automatic worktree creation, cleanup and Git publishing are not available in Yard.</p>
    {file && <TextFileDialog title={file.split('/').at(-1)!} path={file} hostId={hostId} close={() => setFile(undefined)} />}
  </PageSection>;
}

export default function SettingsPage({ route, navigate, projects, hosts }: WorkspacePageProps) {
  const section = route.split(/[?#]/)[0]!.split('/')[2] || 'general-settings';
  const current = groups.flatMap(group => group.tabs).find(tab => tab.id === section);
  const title = current?.label ?? 'Settings';
  const [hostId, setHostId] = useState('local'), [projectId, setProjectId] = useState('');
  const [search, setSearch] = useState('');
  const showHost = hostScopedSections.has(section);
  const showProject = projectScopedSections.has(section);
  const project = showProject ? projects.find(project => project.id === projectId && project.hostId === hostId) : undefined;
  const readRoot = useCallback(async () => project ? (await import('../../platform/host.ts')).projectRoot(project.id, project.hostId) : undefined, [project?.id, project?.hostId]);
  const root = usePageData(readRoot);
  const cwd = project ? root.value : undefined;
  const contentRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => { contentRef.current?.scrollTo({ top: 0 }); }, [section]);
  const query = search.trim().toLocaleLowerCase();
  const filteredGroups = groups.map(group => ({
    ...group,
    tabs: query ? group.tabs.filter(tab => tab.label.toLocaleLowerCase().includes(query)) : group.tabs,
  })).filter(group => group.tabs.length);
  return <div className="yard-settings-layout">
    <nav className="yard-settings-nav" aria-label="Settings categories">
      <div className="yard-settings-nav-header">
        <h1>Settings</h1>
        <label className="yard-settings-search">
          <Search size={15} aria-hidden="true" />
          <input value={search} onChange={event => setSearch(event.currentTarget.value)} placeholder="Search" aria-label="Search settings" />
        </label>
      </div>
      <div className="yard-settings-nav-scroll">
        {filteredGroups.map(group => <section key={group.name}>
          <h2>{group.name}</h2>
          {group.tabs.map(tab => {
            const Icon = tab.icon;
            return <a key={tab.id} href={'/?initialRoute=' + encodeURIComponent('/settings/' + tab.id)}
              aria-current={section === tab.id ? 'page' : undefined} onClick={event => {
                if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); navigate('/settings/' + tab.id); }
              }}><Icon size={16} strokeWidth={1.75} aria-hidden="true" /><span>{tab.label}</span></a>;
          })}
        </section>)}
        {filteredGroups.length === 0 && <p className="yard-settings-empty">No matching settings</p>}
      </div>
    </nav>
    <div className="yard-settings-surface">
      <article ref={contentRef} className="yard-workspace-page yard-settings-content" aria-label="Settings">
        <div className="yard-settings-content-inner">
          <header className="yard-settings-page-header">
            <div className="yard-settings-title">
              <h1>{title}</h1>
              {current?.description && <p>{current.description}</p>}
            </div>
            {(showHost || showProject) && <div className="yard-settings-scope">
              {showHost && <label><span>Host</span><select value={hostId} onChange={event => { setHostId(event.currentTarget.value); setProjectId(''); }}>
                {hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.label}</option>)}</select></label>}
              {showProject && <label><span>Project</span><select value={projectId} onChange={event => setProjectId(event.currentTarget.value)}>
                <option value="">User defaults</option>
                {projects.filter(project => project.hostId === hostId).map(project => <option key={project.id} value={project.id}>{project.label}</option>)}</select></label>}
            </div>}
          </header>
          <PageError error={root.error} retry={root.refresh} />
          <div key={section + ':' + hostId + ':' + projectId}>
            {section === 'general-settings' ? <GeneralSettings hostId={hostId} /> : section === 'appearance' ? <AppearanceSettings /> :
              section === 'agent' ? <ConfigurationSettings hostId={hostId} cwd={cwd} /> : section === 'personalization' ? <PersonalizationSettings hostId={hostId} /> :
              section === 'archived-chats' ? <ArchivedSettings hostId={hostId} navigate={navigate} /> : section === 'pets' ? <PetsSettings /> :
              section === 'connections' ? <ConnectionsSettings /> : section === 'browser-use' ? <BrowserSettings /> :
              section === 'feishu' ? <FeishuSettings navigate={navigate} /> :
              section === 'network' ? <NetworkSettings /> :
              section === 'codeup' ? <CodeupSettings navigate={navigate} /> :
              section === 'plugins-settings' ? <><PluginInventory hostId={hostId} cwd={cwd} /><McpSettings hostId={hostId} /></> :
              section === 'computer-use' ? <PluginInventory hostId={hostId} cwd={cwd} computerOnly /> :
              section === 'hooks-settings' ? <HooksSettings hostId={hostId} cwd={cwd} /> : section === 'keyboard-shortcuts' ? <PageSection title="Shortcuts">
                {[["Ctrl/Cmd+K", 'Search chats and commands'], ['Ctrl/Cmd+,', 'Open settings'], ['Shift+Enter', 'Insert a new line'], ['Ctrl/Cmd+Shift+Enter', 'Reverse follow-up action'], ['Alt+Super+P', 'Show / hide Pet']].map(([key, action]) =>
                  <SettingRow key={key} label={action} control={<kbd>{key}</kbd>} />)}</PageSection> :
              ['git-settings', 'local-environments', 'worktrees'].includes(section) ? <CodingSettings section={section} cwd={cwd} hostId={hostId} /> :
                <p>Select a settings category.</p>}
          </div>
        </div>
      </article>
    </div>
  </div>;
}
