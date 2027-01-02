import { useFeishu } from '../integrations/feishu/feishu-connection.tsx';
import { useCodeup } from '../integrations/codeup/codeup-connection.tsx';
import { copy } from './settings-i18n.ts';
import { CustomSelect, ConfirmDialog, PopoverMenu, ScopeBar, SlidingSegmented } from '../../ui/settings-controls.tsx';
import { useWorkspaceLocale, getWorkspaceLocale, formatSystemLanguageOptionLabel } from '../../platform/i18n.ts';
import { SETTINGS_CATEGORIES, filterSettingsCategories, parseSettingsRoute } from './settings-model.ts';
import { FontLibrary, FontPicker } from './font-library.tsx';
import * as React from 'react';
import { useCallback, useState } from 'react';
import {
  AppWindow, Archive, GitBranch, GitFork, GitPullRequest, Globe, Keyboard, MessageSquare, Monitor, MousePointer2,
  Network, PawPrint, Pencil, Trash2, Puzzle, Search, Settings as SettingsIcon, Shield, Smile, Sun, Webhook,
} from 'lucide-react';
import type { ChromeWindow } from '../browser/browser-bridge.ts';
import type { ChromeConnections, ProjectColor } from '@agent-yard/protocol';
import { installModelProviders } from './model-provider-view.tsx';
import { workspaceThreadRoute } from '../../platform/history-startup.ts';
import { newerVersion } from '../../platform/version.ts';
import { useYardUpdate } from '../updates/use-yard-update.ts';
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
  Header: ({ title }: { title: string }) => <h2>{title}</h2>, Content: ({ children }: { children: React.ReactNode }) => <div className="yard-section-card">{children}</div>,
});
const NotificationButton = ({ children, onClick, disabled }: { children: React.ReactNode; onClick(): void; disabled: boolean }) =>
  <button type="button" disabled={disabled} onClick={onClick}>{children}</button>;
const icons = {
  'general-settings': SettingsIcon,
  'appearance': Sun,
  'agent': Shield,
  'personalization': Smile,
  'pets': PawPrint,
  'keyboard-shortcuts': Keyboard,
  'archived-chats': Archive,
  'plugins-settings': Puzzle,
  'computer-use': MousePointer2,
  'browser-use': AppWindow,
  'feishu': MessageSquare,
  'codeup': GitPullRequest,
  'network': Network,
  'hooks-settings': Webhook,
  'connections': Globe,
  'git-settings': GitBranch,
  'local-environments': Monitor,
  'worktrees': GitFork,
};
function languageHint(key: string) {
  if (!key) return copy('Follow the browser language');
  return copy(key === 'zh-CN' ? 'Use Simplified Chinese for the workspace' : 'Use English for the workspace');
}

function PreferenceRow({ label, description, setting, fallback, options, segmented, numeric }: {
  label: string; description?: string; setting: string; fallback: string | number | boolean; options?: [string, string][]; segmented?: boolean; numeric?: { min: number; max: number };
}) {
  const value = usePreference(setting, fallback);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  async function save(next: string | number | boolean) {
    if (busy) return; setBusy(true); setError('');
    try { await writePreference(setting, next); if (setting === 'show-context-window-usage') await writeAtom(setting, next); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <><SettingRow label={label} description={description} control={typeof fallback === 'boolean' ?
    <Toggle checked={value === true} disabled={busy} ariaLabel={label} onChange={next => void save(next)} /> : options && segmented ?
      <SlidingSegmented label={label}>
        {options.map(([key, itemLabel]) => <button key={key} type="button" disabled={busy} aria-pressed={String(value) === key}
          onClick={() => void save(key)}>{itemLabel}</button>)}
      </SlidingSegmented> : options ?
      <CustomSelect aria-label={label} disabled={busy} value={String(value)} onChange={next => void save(next)}>
        {!options.some(([key]) => key === String(value)) && <option value={String(value)}>{String(value)}</option>}
        {options.map(([key, label]) => <option key={key} value={key} data-hint={setting === 'localeOverride' ? languageHint(key) : description}>{label}</option>)}</CustomSelect> :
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
  const confirmed = React.useRef<Record<string, boolean> | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [routes, setRoutes] = useState<Record<string, boolean>>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const endpoint = '/api/yard/network';
  React.useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal }).then(response => {
      if (!response.ok) throw Error();
      return response.json();
    }).then(value => { confirmed.current = value; setRoutes(value); }).catch(() => { if (!controller.signal.aborted) setMessage(copy("Cannot load network settings.")); });
    return () => controller.abort();
  }, []);
  async function save() {
    setBusy(true);
    try {
      const result = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(routes) });
      if (!result.ok) throw Error();
      confirmed.current = routes; setFailed(false); setMessage(copy("Saved. New requests use these routes."));
    } catch { setFailed(true); setRoutes(confirmed.current); setMessage(copy("Cannot save network settings.")); }
    finally { setBusy(false); }
  }
  return <>
    <PageSection title={copy("Service routing")}>
      <p className="yard-page-muted">{copy("Selected services use the Yard server’s system proxy settings. Others connect directly.")}</p>
      {services.map(([key, label, description]) => <SettingRow key={key} label={copy(label)} description={copy(description)}
        control={<Toggle ariaLabel={(copy("Use system proxy for") + ' ') + copy(label)} disabled={!routes || busy}
          checked={routes?.[key] ?? false} onChange={checked => { setFailed(false); setRoutes({ ...routes, [key]: checked }); setMessage(''); }} />} />)}
      <SettingRow label={<span role={failed ? 'alert' : 'status'}>{message}</span>} control={<button type="button" disabled={!routes || busy}
        onClick={() => void save()}>{copy("Save routes")}</button>} />
    </PageSection>
    <UpdateProxy />
  </>;
}

function UpdateProxy() {
  const confirmed = React.useRef({ mode: '', address: '', location: 'local' });
  const [failed, setFailed] = useState(false);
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
      confirmed.current = { mode: setting.mode, address: setting.address || '', location: setting.location || 'local' };
      setWindows(windowsHost);
      setAddress(setting.address || '');
      setLocation(setting.location || 'local');
      setMode(setting.mode);
    }).catch(()=>{ if (!controller.signal.aborted) setMessage(copy("Could not load update proxy.")); });
    return ()=>controller.abort();
  },[]);
  async function submit(action:'test'|'save') {
    setBusy(true);
    setFailed(false);
    setMessage(action === 'test' ? copy("Testing connection…") : copy("Saving…"));
    try {
      const response = await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({action,setting:{mode,location,address}})});
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      if (action === 'save') {
        confirmed.current = { mode, location, address };
        setMessage(copy("Saved. New update requests use this setting."));

      } else setMessage((copy("Connected. Latest release:") + ' ') + result.version);
    } catch (error) {
      setFailed(true); setMessage(failureText(error));
      if (action === 'save') {
        setMode(confirmed.current.mode); setAddress(confirmed.current.address); setLocation(confirmed.current.location);
      }
    }
    finally { setBusy(false); }
  }
  const disabled = busy || !mode || (mode === 'manual' && !address.trim());
  return <PageSection title={copy("Software updates")}>
    <SettingRow label={copy("Update proxy")} description={copy("Yard update checks and downloads (GitHub by default). Git commands keep their own settings.")}
      control={<CustomSelect aria-label={copy("Update proxy")} disabled={busy || !mode} value={mode}
        onChange={next=>{setMode(next);setMessage('');}}>
        <option value="system" data-hint="HTTPS_PROXY / ALL_PROXY">{copy("System environment")}</option><option value="direct" data-hint={copy("Connect directly")}>{copy("No proxy")}</option>
        <option value="manual" data-hint="HTTP / HTTPS">{copy("Manual")}</option></CustomSelect>} />
    {mode === 'manual' && <>
      {windows && <SettingRow label={copy("Proxy location")} control={<CustomSelect aria-label={copy("Proxy location")} disabled={busy}
        value={location} onChange={next=>{setLocation(next);setMessage('');}}>
        <option value="local">{copy("Current system")}</option><option value="windows">{copy("Windows host")}</option></CustomSelect>} />}
      <SettingRow label={copy("Proxy address")} description={copy("HTTP or HTTPS with a port. Omit credentials.")}
        control={<input aria-label={copy("Proxy address")} type="url" autoComplete="off" disabled={busy}
          placeholder="http://host:port" value={address} onChange={event=>{setAddress(event.target.value);setMessage('');}} />} />
    </>}
    <SettingRow label={<span role={failed ? 'alert' : 'status'}>{message}</span>} control={<>
      <button type="button" disabled={disabled} onClick={()=>void submit('test')}>{copy("Test connection")}</button>
      <button type="button" disabled={disabled} onClick={()=>void submit('save')}>{copy("Save proxy")}</button></>} />
  </PageSection>;
}

function GeneralSettings({ hostId }: { hostId: string }) {
  const upd = useYardUpdate();
  const [rollbackOpen, setRollbackOpen] = useState(false);
  const [selectedRollback, setSelectedRollback] = useState('');
  const version = upd.info.version || '';
  const targetVersion = upd.info.stagedVersion || upd.info.latest;
  const aboutDescription = upd.restarting
    ? copy("Restarting Agent Yard…")
    : upd.downloading
      ? ((upd.phaseLabel?.startsWith('Downloading update ') ? copy('Downloading update…') + upd.phaseLabel.slice(19) : copy(upd.phaseLabel)) || (copy("Downloading version") + ' ') + upd.info.latest + '…')
      : upd.checking
        ? copy("Checking for updates…")
        : upd.readyToRestart
          ? (upd.rollbackReady
              ? (copy("Rollback to version") + ' ') + targetVersion + copy(' is ready. Restart Agent Yard to apply.')
              : (copy("Version") + ' ') + targetVersion + copy(' verified and ready. Restart Agent Yard to finish updating.'))
          : upd.info.offline
            ? copy("Update check unavailable. Try again later.")
            : upd.newer
              ? (copy("Version") + ' ') + upd.info.latest + copy(' available.')
              : copy("Up to date");
  return <><PageSection title={copy("Interface")}>
    <PreferenceRow label={copy("Language")} setting="localeOverride" fallback=""
      description={copy("Use the browser language or choose a language for settings, activity and dates.")}
      options={[['', formatSystemLanguageOptionLabel()], ['en-US', 'English'], ['zh-CN', '简体中文']]} />
  </PageSection>
  <PageSection title={copy("Composer")}>
    <PreferenceRow label={copy("Enter behavior")} setting="composerEnterBehavior" fallback="enter" options={[
      ['enter', copy("Enter to send")], ['cmdIfMultiline', copy("Ctrl/Cmd+Enter for multiline messages")], ['cmdAlways', copy("Ctrl/Cmd+Enter to send")],
    ]} />
    <PreferenceRow label={copy("Follow-up messages")} description={copy("Choose whether to queue a message or steer the current run.")} setting="followUpQueueMode" fallback="queue" segmented
      options={['queue', 'steer'].map(value => [value, value === 'queue' ? copy("Queue") : copy("Steer")])} />
    <PreferenceRow label={copy("Show context window usage")} setting="show-context-window-usage" fallback={false} />
  </PageSection>
    <PageSection title={copy("Browser notifications")}><NotificationSettings Row={SettingRow} Toggle={Toggle} Button={NotificationButton} /></PageSection>
    <PageSection title={copy("About")}>
      <SettingRow label={'Agent Yard ' + version}
        description={aboutDescription}
        control={<><button type="button" disabled={upd.checking || upd.downloading || upd.restarting} onClick={() => void upd.check(true).catch(() => {})}>{copy("Check for updates")}</button>
          {upd.newer && !upd.readyToRestart && !upd.downloading && <button type="button" disabled={upd.checking || upd.busy} onClick={() => void upd.download().catch(() => {})}>{copy("Update now")}</button>}
          {upd.readyToRestart && <button type="button" disabled={upd.checking || upd.busy || upd.restarting} style={{ background: '#16a34a', color: '#fff' }} onClick={() => void upd.restart().catch(() => {})}>{copy("Restart now")}</button>}</>} />
      {(upd.newer || upd.error) && <SettingRow label={copy("Release notes")} description={upd.info.notes}
        control={<>{upd.info.url && <a href={upd.info.url} target="_blank" rel="noreferrer">{copy("View release")}</a>}
          {upd.error && <span role="alert">{upd.error}</span>}</>} />}
      <SettingRow label={copy("Version rollback")}
        description={rollbackOpen ? copy("Select one of the last 3 releases to switch back. CLI fallback: yard rollback --version v<version>") : copy("Roll back to a recently installed or published release.")}
        control={<button type="button" disabled={upd.downloading || upd.restarting} onClick={() => {
          const next = !rollbackOpen;
          setRollbackOpen(next);
          if (next) void upd.loadRollbackVersions(false);
        }}>{rollbackOpen ? copy("Hide versions") : copy("Roll back version")}</button>} />
      {rollbackOpen && <SettingRow
        label={upd.rollbackLoading ? copy("Loading versions…") : upd.rollbackVersions.length ? copy("Available versions") : copy("No earlier versions found")}
        description={upd.rollbackError || (selectedRollback ? `CLI: yard rollback --version v${selectedRollback}` : undefined)}
        control={upd.rollbackVersions.length > 0 ? <>
          <CustomSelect aria-label={copy("Rollback version")} value={selectedRollback} onChange={next => setSelectedRollback(next)}>
            <option value="">{copy("Choose version…")}</option>
            {upd.rollbackVersions.map(item => (
              <option key={item.version} value={item.version}>
                v{item.version} ({item.local ? copy("Local") : copy("Download")})
              </option>
            ))}
          </CustomSelect>
          <button type="button" disabled={!selectedRollback || upd.busy || upd.downloading || upd.restarting}
            onClick={() => void upd.rollback(selectedRollback).catch(() => {})}>
            {copy("Roll back")}
          </button>
        </> : <button type="button" disabled={upd.rollbackLoading} onClick={() => void upd.loadRollbackVersions(true)}>{copy("Refresh")}</button>} />}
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
    <div className="yard-modes" role="group" aria-label={copy("Theme")}>
      {(['light','dark','system'] as const).map(choice =>
        <button key={choice} type="button" aria-pressed={mode === choice}
          onClick={() => void select('appearanceTheme', choice)}>
          <span aria-hidden="true" className="yard-window">
            {choice !== 'dark' && <ThemeSample theme="light" />}
            {choice !== 'light' && <ThemeSample theme="dark" />}
          </span>
          <span>{choice === 'system' ? copy("System") : choice === 'dark' ? copy("Dark") : copy("Light")}</span>
        </button>)}
    </div>
    <PageError error={error} />
    <ThemeEditor key={active} theme={active} />
    <FontLibrary />
    <ChatWidthEditor />
    <div className="yard-motion">{copy("Reduce motion")}
      <SlidingSegmented label={copy("Reduce motion")}>
        {([['system',copy("System")],['on',copy("On")],['off',copy("Off")]] as const).map(([key,name]) =>
          <button key={key} type="button" aria-pressed={motion === key}
            onClick={() => void select('reduced-motion-preference', key)}>{name}</button>)}
      </SlidingSegmented>
    </div>
  </section>;
}

function ThemeEditor({ theme }: { theme: ThemeVariant }) {
  const setting = themeSetting(theme);
  const value = themePalette(theme, usePreference<Partial<ThemePalette> | null>(setting, null));
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const title = theme === 'light' ? copy("Light theme") : copy("Dark theme");
  async function save(next: ThemePalette | null) {
    setBusy(true); setError('');
    try { await writePreference(setting, next); }
    catch (error) { setError(failureText(error)); }
    finally { setBusy(false); }
  }
  const fonts = [['uiFontFamily', copy("UI font")], ['codeFontFamily', copy("Code font")]] as const;
  return <fieldset className="yard-theme-palette" aria-label={title} disabled={busy}>
    <div className="yard-palette-title"><strong>{title}</strong>
      <button type="button" aria-label={(copy("Reset") + ' ') + title} disabled={Object.keys(value).every(key =>
        value[key as keyof ThemePalette] === defaultTheme[theme][key as keyof ThemePalette])}
        onClick={() => void save(null)}>{copy("Reset")}</button>
    </div>
    <div className="yard-swatches">
      {([['accent', copy("Accent")], ['background', copy("Background")], ['foreground', copy("Text")]] as const).map(([key, label]) =>
        <label key={key}><input aria-label={title + ' ' + label} type="color" value={value[key]}
          onChange={event => void save({ ...value, [key]: event.currentTarget.value })} />
          <span>{label}<small>{value[key].toUpperCase()}</small></span></label>)}
    </div>
    {fonts.map(([key, label]) => <div className="yard-font-row" key={key}>{label}
      <FontPicker code={key === 'codeFontFamily'} label={title + ' ' + label} value={value[key]} save={raw => {
        const font = fontFamilyValue(raw);
        if (raw && !font) { setError(copy("Enter one or more font family names.")); return; }
        if (font !== value[key]) void save({ ...value, [key]: font });
      }} />
      <PreferenceRow label={copy(key === 'uiFontFamily' ? 'UI font size' : 'Code font size')} setting={key === 'uiFontFamily' ? 'sansFontSize' : 'codeFontSize'}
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

  return <section className="yard-chat-width" aria-label={copy("Conversation width")}>
    <div className="yard-chat-width-header">
      <div>
        <strong>{copy("Conversation width")}</strong>
        <small>{copy("Drag to adjust the reading column and composer width.")}</small>
      </div>
      <div className="yard-chat-width-actions">
        <output className="yard-chat-width-value" aria-live="polite">{formatChatWidthLabel(current)}</output>
        <button type="button" aria-label={copy("Reset conversation width")} disabled={current === CHAT_WIDTH_DEFAULT}
          onClick={reset}>{copy("Reset")}</button>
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
        <input className="yard-chat-width-slider" type="range" aria-label={copy("Conversation width")}
          aria-valuetext={formatChatWidthLabel(current)}
          min={CHAT_WIDTH_MIN} max={CHAT_WIDTH_FULL_SLIDER} step={CHAT_WIDTH_STEP}
          value={sliderValue} onPointerDown={startDrag} onChange={handleChange} />
      </div>
      <div className="yard-chat-width-ticks" aria-hidden="true">
        <span>{CHAT_WIDTH_MIN} px</span>
        <span className="yard-chat-width-tick-default" style={{ left: defaultMarkLeft }}>{copy("Default (")}{CHAT_WIDTH_DEFAULT} px)</span>
        <span>{copy("Full")}</span>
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
    ['approval_policy', copy("Approval policy"), [['untrusted', copy("Untrusted commands")], ['on-request', copy("On request")], ['never', copy("Never ask")]]],
    ['sandbox_mode', copy("Sandbox settings"), [['read-only', copy("Read only")], ['workspace-write', copy("Workspace write")], ['danger-full-access', copy("Full access")]]],
    ['web_search', copy("Web search"), [['disabled', copy("Disabled")], ['cached', copy("Cached")], ['live', copy("Live")]]],
    ['model_verbosity', copy("Output detail"), [['low', copy("Low")], ['medium', copy("Medium")], ['high', copy("High")]]],
    ['model_reasoning_summary', copy("Reasoning summary"), [['auto', copy("Auto")], ['concise', copy("Concise")], ['detailed', copy("Detailed")], ['none', copy("None")]]],
  ];
  async function save(key: string, value: string) {
    if (busy) return; setBusy(true); setError('');
    try { await request('config/batchWrite', { edits: [{ keyPath: key, value: value || null, mergeStrategy: 'upsert' }],
      filePath: null, expectedVersion: null, reloadUserConfig: true }, { hostId }); data.refresh(); }
    catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <PageSection title={copy("Agent defaults")}><p>{copy("Changes save to this host’s user configuration and apply to new chats. Project overrides and managed policies may take precedence.")}</p>
    <button type="button" onClick={() => {
      void fetchHost<{ codexHome: string }>('codex-home', {}, hostId).then(value => setFile(value.codexHome + '/config.toml')).catch(error => setError(failureText(error)));
    }}>{copy("Edit config.toml")}</button>
    <PageError error={error || data.error} retry={data.refresh} />
    {!data.value && !data.error && <p role="status">{copy("Loading configuration…")}</p>}
    {data.value && fields.map(([key, label, options]) => {
      const current = data.value!.config[key];
      return <SettingRow key={key} label={label} description={typeof current === 'object' && current !== null ? JSON.stringify(current) : undefined}
        control={<CustomSelect aria-label={label} disabled={busy} value={typeof current === 'string' ? current : ''} onChange={next => void save(key, next)}>
          <option value="">{copy("Model default")}</option>{typeof current === 'string' && !options.some(([id]) => id === current) && <option>{current}</option>}
          {options.map(([key, title]) => <option key={key} value={key}>{title}</option>)}</CustomSelect>} />;
    })}
    {file && <TextFileDialog title="config.toml" path={file} hostId={hostId} editable close={() => { setFile(undefined); data.refresh(); }} />}
  </PageSection>;
}

function PersonalizationSettings({ hostId }: { hostId: string }) {
  const [file, setFile] = useState<string>(), [error, setError] = useState('');
  return <PageSection title={copy("Custom instructions")}><SettingRow label={copy("Codex instructions")} description={copy("Edit AGENTS.md on the selected host. Repository instructions may also apply.")}
    control={<button type="button" onClick={() => {
      void fetchHost<{ codexHome: string }>('codex-home', {}, hostId).then(value => setFile(value.codexHome + '/AGENTS.md')).catch(error => setError(failureText(error)));
    }}>{copy("Edit custom instructions")}</button>} /><PageError error={error} />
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
  return <PageSection title={copy("Archived conversations")}><PageError error={error || data.error} retry={data.refresh} />
    {!data.value && !data.error && <p role="status">{copy("Loading archived chats…")}</p>}
    {data.value?.data.length === 0 && <p>{copy("No archived chats.")}</p>}
    {data.value?.data.map(thread => <SettingRow key={thread.id} label={<button type="button" className="yard-page-text-button" onClick={() => navigate(workspaceThreadRoute(hostId, thread.id))}>
      {threadDisplayTitle(thread.name ?? thread.title, thread.preview, copy("Untitled chat"))}</button>} control={<button type="button" disabled={busy} onClick={() => void unarchive(thread.id)}>{copy("Unarchive")}</button>} />)}
    <div className="yard-page-inline">{cursor && <button type="button" onClick={() => setCursor(null)}>{copy("First page")}</button>}
      {data.value?.nextCursor && <button type="button" onClick={() => setCursor(data.value!.nextCursor)}>{copy("Next page")}</button>}</div>
  </PageSection>;
}

interface SshConnection { hostId: string; displayName: string; sshHost: string; sshAlias: string | null; sshPort: number | null; identity: null; autoConnect: boolean; color?: ProjectColor }
function ConnectionsSettings({ hosts }: Pick<WorkspacePageProps, 'hosts'>) {
  const read = useCallback(() => fetchHost<{ remoteConnections: SshConnection[] }>('refresh-remote-connections'), []);
  const data = usePageData(read);
  const states = new Map(hosts.map(host => [host.hostId, host.state]));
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
  return <><PageSection title={copy("SSH connections")}><div className="yard-page-section-heading"><p>{copy("Connect to Codex on another host using your SSH configuration.")}</p>
    <button type="button" disabled={!data.value || busy} onClick={() => setEditor({ hostId: 'remote-ssh-' + crypto.randomUUID(), displayName: '', sshHost: '', sshAlias: null, sshPort: null, identity: null, autoConnect: false })}>{copy("Add SSH host")}</button></div>
    <PageError error={error || data.error} retry={data.refresh} />
    {data.value?.remoteConnections.length === 0 && <p>{copy("No SSH hosts configured.")}</p>}
    {data.value?.remoteConnections.map(connection => <SettingRow key={connection.hostId} label={<span className="yard-connection-setting-label"><Globe size={14} className="yard-connection-icon" data-connection-color={connection.color} aria-hidden="true" />{connection.displayName}</span>} onClick={busy ? undefined : () => setEditor(connection)}
      description={<><span className="yard-connection-state" data-state={states.get(connection.hostId)}>
        {copy(states.get(connection.hostId) ?? 'Disconnected')}</span>
        {(connection.sshAlias ?? connection.sshHost) !== connection.displayName && (connection.sshAlias ?? connection.sshHost)}</>}
      control={<div className="yard-page-inline"><Toggle checked={connection.autoConnect} disabled={busy} ariaLabel={(copy("Auto-connect") + ' ') + connection.displayName} onChange={autoConnect => {
        setBusy(true); setError(''); void fetchHost('set-remote-connection-auto-connect', { autoConnect }, connection.hostId)
          .catch(error => setError(failureText(error))).finally(() => { data.refresh(); setBusy(false); });
      }} /><PopoverMenu ariaLabel={copy('More actions') + ': ' + connection.displayName} disabled={busy} items={[
        { label: copy("Edit"), icon: <Pencil size={15}/>, action: () => setEditor(connection) }, { label: copy("Remove"), icon: <Trash2 size={15}/>, danger: true, action: () => setDeleting(connection) },
      ]}/></div>} />)}
    {editor && <PageDialog title={data.value?.remoteConnections.some(connection => connection.hostId === editor.hostId) ? copy("Edit connection") : copy("Add SSH connection")} close={() => setEditor(undefined)}><form onSubmit={event => {
      event.preventDefault(); void save([...(data.value?.remoteConnections ?? []).filter(connection => connection.hostId !== editor.hostId), editor], editor.hostId);
    }}><fieldset disabled={busy}><label>{copy("Name")}<input required value={editor.displayName} onChange={event => setEditor({ ...editor, displayName: event.currentTarget.value })} /></label>
      <div className="yard-connection-setting-color"><span>{copy("Color")}</span>
        <ConnectionColorSwatches value={editor.color ?? 'black'} change={color => setEditor({ ...editor, color })} disabled={busy} /></div>
      <div className="yard-dialog-host-port">
        <label>{copy("SSH host or alias")}<input required value={editor.sshAlias ?? editor.sshHost} onChange={event => setEditor({ ...editor, sshHost: event.currentTarget.value, sshAlias: null })} /></label>
        <label>{copy("Port (optional)")}<input type="number" min={1} max={65535} placeholder="22" value={editor.sshPort ?? ''} onChange={event => setEditor({ ...editor, sshPort: event.currentTarget.value ? Number(event.currentTarget.value) : null })} /></label>
      </div>
      <PageError error={error} /><footer><button type="button" onClick={() => setEditor(undefined)}>{copy("Cancel")}</button><button type="submit" className="yard-page-primary">{copy("Save SSH host")}</button></footer></fieldset></form></PageDialog>}
    {deleting && <ConfirmDialog title={copy("Remove SSH host?")} close={() => setDeleting(undefined)}><p>{copy("Remove")} {deleting.displayName}{copy("? Active connections to this host will close.")}</p>
      <PageError error={error} /><footer><button type="button" onClick={() => setDeleting(undefined)}>{copy("Cancel")}</button><button type="button" disabled={busy}
        onClick={() => void save(data.value!.remoteConnections.filter(connection => connection.hostId !== deleting.hostId), deleting.hostId)}>{copy("Remove")}</button></footer></ConfirmDialog>}
  </PageSection><PortForwardingSettings /></>;
}

function BrowserSettings() {
  const bridge = (window as ChromeWindow).workbenchChrome;
  const read = useCallback(() => bridge ? bridge.connections() : Promise.reject(new Error(copy("Browser connection is unavailable."))), [bridge]);
  const data = usePageData(read);
  const [state, setState] = useState<ChromeConnections>(), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const current = state ?? data.value;
  async function act(operation: 'pair' | 'disconnect') {
    if (!bridge || busy) return; setBusy(true); setError('');
    try { setState(await bridge.connections(operation)); } catch (error) { setError(failureText(error)); } finally { setBusy(false); }
  }
  return <PageSection title={copy("Browser connections")}><p>{copy("Connect Chrome on this device so Codex can use the browser you choose.")}</p><PageError error={error || data.error} retry={data.refresh} />
    <SettingRow label={copy("This device")} description={current?.client.label ?? copy("Chrome client")} control={<span>{current?.client.connected ? copy("Connected") : copy("Disconnected")}</span>} />
    <div className="yard-page-inline"><button type="button" disabled={busy} onClick={() => void act(current?.client.connected ? 'disconnect' : 'pair')}>
      {current?.client.connected ? copy("Disconnect Chrome") : copy("Pair Chrome")}</button><button type="button" onClick={() => { setState(undefined); data.refresh(); }}>{copy("Refresh connection")}</button>
      <a href="/chrome-client" target="_blank" rel="noreferrer">{copy("Chrome client setup")}</a></div>
    {current?.pairing && <p role="status">{copy("Pairing code:")} <code>{current.pairing.token}</code> {copy("· expires")} {new Date(current.pairing.expiresAt).toLocaleTimeString(getWorkspaceLocale())}</p>}
    <SettingRow label={copy("Server browser")} description={current?.server.label} control={<span>{current?.server.configured ? copy("Configured") : copy("Not configured")}</span>} />
  </PageSection>;
}

function PetsSettings() {
  const read = useCallback(() => fetchHost<{ avatarDirectory: string; avatars: { id: string; displayName: string }[] }>('custom-avatars'), []);
  const data = usePageData(read);
  const [error, setError] = useState('');
  return <PageSection title={copy("Desktop pet")}><SettingRow label={copy("Pet visibility")} description={copy("Show or hide your pet in this browser.")}
    control={<button type="button" onClick={() => { void sendHostMessage({ type: 'avatar-overlay-open' }).catch(error => setError(failureText(error))); }}>{copy("Show / hide Pet")}</button>} />
    <PreferenceRow label={copy("Pet")} setting="selected-avatar-id" fallback="codex" options={[
      ...['Codex', 'Dewey', 'Fireball', 'Hoots', 'Rocky', 'Seedy', 'Stacky', 'BSOD', 'Null Signal'].map(name => [name.toLowerCase().replaceAll(' ', '-'), name] as [string, string]),
      ...(data.value?.avatars.map(avatar => [avatar.id, avatar.displayName] as [string, string]) ?? []),
    ]} /><PreferenceRow label={copy("Pet size")} setting="avatar-overlay-mascot-width-px" fallback={112} numeric={{ min: 64, max: 320 }} />
    {data.value && <p>{copy("Custom pets:")} <code>{data.value.avatarDirectory}</code></p>}<PageError error={error || data.error} retry={data.refresh} />
  </PageSection>;
}

function CodingSettings({ section, cwd, hostId }: { section: string; cwd?: string; hostId: string }) {
  const [file, setFile] = useState<string>();
  const title = section === 'git-settings' ? copy("Publishing") : section === 'worktrees' ? copy("Worktree defaults") : copy("Project environment");
  return <PageSection title={title}>
    {section === 'git-settings' ? <p>{copy("Use Git in chat or the terminal for the selected project. Branches, commits and pull requests follow the project’s instructions.")}</p> :
      section === 'worktrees' ? <p>{copy("Yard runs chats in their selected project directory. Manage Git worktrees in chat or the terminal, then add the worktree as a project.")}</p> :
        <p>{copy("Project setup is defined in the repository. Review its environment file or project instructions before running setup commands.")}</p>}
    <SettingRow label={copy("Selected project directory")} control={<code>{cwd ?? copy("Choose a project above")}</code>} />
    {cwd && <div className="yard-page-inline"><button type="button" onClick={() => setFile(cwd + '/AGENTS.md')}>{copy("Review project instructions")}</button>
      {section === 'local-environments' && <button type="button" onClick={() => setFile(cwd + '/.codex/environments/environment.toml')}>{copy("Review environment.toml")}</button>}</div>}
    <p className="yard-page-muted">{copy("Desktop controls for automatic worktree creation, cleanup and Git publishing are not available in Yard.")}</p>
    {file && <TextFileDialog title={file.split('/').at(-1)!} path={file} hostId={hostId} close={() => setFile(undefined)} />}
  </PageSection>;
}

export default function SettingsPage({ route, navigate, projects, hosts }: WorkspacePageProps) {
  const locale = useWorkspaceLocale();
  const t = (zh: string, en: string) => locale === 'zh-CN' ? zh : en;
  const { section, isIndexRoute } = parseSettingsRoute(route);
  const current = SETTINGS_CATEGORIES.find(tab => tab.id === section)!;
  const title = current.label[locale];
  const [hostId, setHostId] = useState('local'), [projectId, setProjectId] = useState('');
  const [search, setSearch] = useState('');
  const showHost = current.hostScoped;
  const showProject = current.projectScoped;
  const project = showProject ? projects.find(project => project.id === projectId && project.hostId === hostId) : undefined;
  const readRoot = useCallback(async () => project ? (await import('../../platform/host.ts')).projectRoot(project.id, project.hostId) : undefined, [project?.id, project?.hostId]);
  const root = usePageData(readRoot);
  const cwd = project ? root.value : undefined;
  const contentRef = React.useRef<HTMLElement>(null);
  React.useEffect(() => { contentRef.current?.scrollTo({ top: 0 }); }, [section]);
  const matches = filterSettingsCategories(SETTINGS_CATEGORIES, search);
  const filteredGroups = Object.entries({ app: t('应用','App'), data: t('数据与隐私','Data & Privacy'),
    integrations: t('集成','Integrations'), coding: t('代码与远端','Coding') })
    .map(([key, name]) => ({ name, tabs: matches.filter(tab => tab.groupId === key) })).filter(group => group.tabs.length);
  const theme = usePreference('appearanceTheme', 'system');
  const feishu = useFeishu().status, codeup = useCodeup().status;
  const summaries: Record<string, string> = { connections: String(hosts.length - 1) + t(' 台主机',' hosts'),
    feishu: copy(feishu?.state === 'connected' ? 'Connected' : 'Disconnected'),
    codeup: copy(codeup?.state === 'connected' ? 'Connected' : 'Disconnected'),
    'general-settings': t('简体中文','English'), appearance: theme === 'system' ? copy('System') : theme === 'dark' ? copy('Dark') : copy('Light') };
  return <div className="yard-settings-layout" data-index={isIndexRoute}>
    <nav className="yard-settings-nav" aria-label={t('设置分类','Settings categories')} data-settings-nav>
      <div className="yard-settings-nav-header">
        <h1>{t('设置','Settings')}</h1>
        <label className="yard-settings-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" value={search} onChange={event => setSearch(event.currentTarget.value)} placeholder={copy("Search")} aria-label={copy("Search settings")} />
        </label>
      </div>
      <div className="yard-settings-nav-scroll">
        {filteredGroups.map(group => <section key={group.name}>
          <h2>{group.name}</h2>
          {group.tabs.map(tab => {
            const Icon = icons[tab.id];
            return <a key={tab.id} href={'/?initialRoute=' + encodeURIComponent('/settings/' + tab.id)}
              aria-current={!isIndexRoute && section === tab.id ? 'page' : undefined} onClick={event => {
                if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); navigate('/settings/' + tab.id); }
              }}><Icon size={16} strokeWidth={1.75} aria-hidden="true" /><span>{tab.label[locale]}</span><small aria-hidden="true">{summaries[tab.id]}</small></a>;
          })}
        </section>)}
        {filteredGroups.length === 0 && <p className="yard-settings-empty">{copy("No matching settings")}</p>}
      </div>
    </nav>
    <div className="yard-settings-surface" key={route}>
      <article ref={contentRef} className="yard-workspace-page yard-settings-content" aria-label={t('设置','Settings')} data-settings-article>
        <div className="yard-settings-mobile-bar"><button type="button" className="yard-settings-mobile-back" onClick={() => navigate('/settings')}>‹ {t('设置','Settings')}</button><b>{title}</b></div>
        <div className="yard-settings-content-inner">
          <header className="yard-settings-page-header">
            <div className="yard-settings-title">
              <h1>{title}</h1>
              {current?.description && <p>{current.description[locale]}</p>}
            </div>
            {(showHost || showProject) && <ScopeBar>
              {showHost && <label><span>{copy("Host")}</span><CustomSelect aria-label={copy("Host")} value={hostId} onChange={next => { setHostId(next); setProjectId(''); }}>
                {hosts.map(host => <option key={host.hostId} value={host.hostId}>{host.hostId === 'local' ? copy('Local') : host.label}</option>)}</CustomSelect></label>}
              {showProject && <label><span>{copy("Project")}</span><CustomSelect aria-label={copy("Project")} value={projectId} onChange={next => setProjectId(next)}>
                <option value="">{copy("User defaults")}</option>
                {projects.filter(project => project.hostId === hostId).map(project => <option key={project.id} value={project.id}>{project.label}</option>)}</CustomSelect></label>}
            </ScopeBar>}
          </header>
          <PageError error={root.error} retry={root.refresh} />
          <div key={section + ':' + hostId + ':' + projectId}>
            {section === 'general-settings' ? <GeneralSettings hostId={hostId} /> : section === 'appearance' ? <AppearanceSettings /> :
              section === 'agent' ? <ConfigurationSettings hostId={hostId} cwd={cwd} /> : section === 'personalization' ? <PersonalizationSettings hostId={hostId} /> :
              section === 'archived-chats' ? <ArchivedSettings hostId={hostId} navigate={navigate} /> : section === 'pets' ? <PetsSettings /> :
              section === 'connections' ? <ConnectionsSettings hosts={hosts} /> : section === 'browser-use' ? <BrowserSettings /> :
              section === 'feishu' ? <FeishuSettings navigate={navigate} /> :
              section === 'network' ? <NetworkSettings /> :
              section === 'codeup' ? <CodeupSettings navigate={navigate} /> :
              section === 'plugins-settings' ? <><PluginInventory hostId={hostId} cwd={cwd} /><McpSettings hostId={hostId} /></> :
              section === 'computer-use' ? <PluginInventory hostId={hostId} cwd={cwd} computerOnly /> :
              section === 'hooks-settings' ? <HooksSettings hostId={hostId} cwd={cwd} /> : section === 'keyboard-shortcuts' ? <PageSection title={copy("Shortcuts")}>
                {[["Ctrl/Cmd+K", copy("Search chats and commands")], ['Ctrl/Cmd+,', copy("Open settings")], ['Shift+Enter', copy("Insert a new line")], ['Ctrl/Cmd+Shift+Enter', copy("Reverse follow-up action")], ['Alt+Super+P', copy("Show / hide Pet")]].map(([key, action]) =>
                  <SettingRow key={key} label={action} control={<kbd>{key}</kbd>} />)}</PageSection> :
              ['git-settings', 'local-environments', 'worktrees'].includes(section) ? <CodingSettings section={section} cwd={cwd} hostId={hostId} /> :
                <p>{copy("Select a settings category.")}</p>}
          </div>
        </div>
      </article>
    </div>
  </div>;
}
