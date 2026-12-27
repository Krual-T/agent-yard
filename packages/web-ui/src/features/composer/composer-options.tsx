import { Brain, Check, ChevronDown, ChevronLeft, ChevronRight, Hand, ShieldAlert, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { EffortSlider, powerLabels, ToolbarPopoverMenu as Menu } from './composer-primitives.tsx';
import type { SessionConfig, SessionSettings } from '@agent-yard/protocol';
import { sessionSettings, threadSettings } from '@agent-yard/protocol';
import { modelIdentity, modelProviderOptions, modelSelection } from '@agent-yard/agent-core';
import { browserAtoms, composerModelPage, composerModels, composerPermissions, onThreadSettings, projectRoot, readComposerConfig, resumeThread,
  saveComposerModel, setConversationMode, updateComposerThread, WorkspaceRequestError, writeAtom, type ComposerModel, type ComposerPermission } from '../../platform/host.ts';
import { ContextUsageIndicator, type ConversationUsageController } from '../conversation/conversation-usage.tsx';
import type { TurnStream } from '@agent-yard/agent-core';

type Settings = {
  key: string;
  cwd?: string;
  config?: SessionConfig;
  values: Partial<SessionSettings>;
};

export function useComposerOptions(stream?: TurnStream, projectId?: string, hostId = 'local', destinationKnown = true, draftSource?: TurnStream) {
  const threadId = stream?.threadId;
  const source = stream ?? draftSource;
  const key = threadId ? hostId + ':' + threadId : draftSource ? 'draft:' + hostId + ':' + draftSource.threadId : 'new:' + (projectId ?? '');
  const [snapshot, setSnapshot] = useState<Settings>();
  const [permission, setPermission] = useState<{ key: string; choice: ComposerPermission }>();
  const [draftMode, setDraftMode] = useState<{ key: string; mode: 'default' | 'plan' }>();
  const [pending, setPending] = useState<string>();
  const [failure, setFailure] = useState<{ key: string; message: string }>();
  const currentKey = useRef(key);
  const currentWrite = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    currentKey.current = key;
    return () => { currentKey.current = ''; };
  }, [key]);

  async function read(refresh = false): Promise<Settings> {
    if (source) {
      const result = await source.resume(resumeThread, refresh);
      return { key, cwd: result.thread.cwd, values: threadSettings(result) };
    }
    const cwd = projectId ? await projectRoot(projectId, hostId) : undefined;
    const config = await readComposerConfig(cwd, hostId);
    return { key, cwd, config, values: sessionSettings(config) };
  }

  useEffect(() => {
    if (!destinationKnown) return;
    let current = true;
    let received: Partial<SessionSettings> = {};
    const cleanup = source && onThreadSettings(source.threadId, event => {
      received = { ...received, ...threadSettings(event) };
      setSnapshot(previous => ({ ...(previous?.key === key ? previous : { key }), values: {
        ...(previous?.key === key ? previous.values : {}), ...received,
      } }));
    }, hostId);
    let afterPaint = 0;
    const frame = requestAnimationFrame(() => {
      afterPaint = requestAnimationFrame(() => {
        void read().then(result => {
          if (current) setSnapshot({ ...result, values: { ...result.values, ...received } });
        }, error => { if (current) setFailure({ key, message: String(error) }); });
      });
    });
    return () => {
      current = false;
      if (cleanup) cleanup();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(afterPaint);
    };
  }, [key, projectId, hostId, destinationKnown, source]);

  const settings = destinationKnown && snapshot?.key === key ? snapshot : undefined;
  const draftPermission = permission?.key === key ? permission.choice : undefined;

  async function change(write: () => Promise<unknown>) {
    if (currentWrite.current === key) return;
    currentWrite.current = key;
    setPending(key);
    setFailure(undefined);
    try {
      await write();
      if (currentKey.current === key) {
        const result = await read(true);
        if (currentKey.current === key) setSnapshot(result);
      }
    } catch (error) {
      if (currentKey.current !== key) return;
      setFailure({ key, message: error instanceof WorkspaceRequestError && error.uncertain
        ? 'The setting may have changed. Check the current value before trying again.'
        : error instanceof Error ? error.message : String(error) });
      if (error instanceof WorkspaceRequestError && error.uncertain) {
        void read(true).then(result => { if (currentKey.current === key) setSnapshot(result); }, () => {});
      }
    } finally {
      if (currentWrite.current === key) currentWrite.current = undefined;
      setPending(previous => previous === key ? undefined : previous);
    }
  }

  return {
    hostId, settings, draftPermission, pending: pending === key, failure: failure?.key === key ? failure.message : undefined,
    projectless: !source && !projectId,
    mode: draftMode?.key === key ? draftMode.mode : settings?.values.collaborationMode ?? 'default',
    chooseMode(mode: 'default' | 'plan') {
      if (draftSource && !stream) return;
      if (threadId) return change(() => setConversationMode(threadId, mode, hostId));
      setDraftMode({ key, mode });
    },
    choosePermission(choice: ComposerPermission) {
      if (draftSource && !stream) return;
      if (!choice.allowed) return;
      if (threadId) void change(() => updateComposerThread(threadId, { yardPermissionChoice: choice.id }, hostId));
      else setPermission({ key, choice });
    },
    chooseModel(model: string, effort?: string) {
      if (draftSource && !stream) return;
      if (threadId) void change(() => updateComposerThread(threadId, { model, effort }, hostId));
      else if (settings?.config) void change(() => saveComposerModel(settings.config!, model, effort, hostId));
    },
  };
}

type Options = ReturnType<typeof useComposerOptions>;
type Models = Awaited<ReturnType<typeof composerModels>>;
const permissionHelp = 'https://learn.chatgpt.com/docs/sandboxing?surface=app';
const fullAccessWarningAtom = 'full-access-warning-dismissed-at-v2';

function usePicker<T>(load: () => Promise<T>) {
  const [value, setValue] = useState<T>();
  const [error, setError] = useState<string>();
  const loading = useRef(false);
  function refresh() {
    if (loading.current) return;
    loading.current = true;
    setError(undefined);
    void load().then(setValue, error => setError(error instanceof Error ? error.message : String(error)))
      .finally(() => { loading.current = false; });
  }
  return { value, error, refresh };
}

const permissionLabels: Record<string, [string, string]> = {
  ask: ['Ask for approval', 'Always ask to edit external files and use the internet'],
  guardian: ['Auto review', 'Codex reviews additional permission requests'],
  'full-access': ['Full access', 'Unrestricted access to the internet and any file on your computer'],
  config: ['Custom (config.toml)', 'Use the permissions configured for this workspace'],
};
const automatic = (values: Settings['values'] | undefined) =>
  values?.approvalsReviewer === 'guardian_subagent' || values?.approvalsReviewer === 'auto_review';

function permissionId(options: Options) {
  if (options.draftPermission) return options.draftPermission.id;
  const values = options.settings?.values;
  const profile = values?.permissionProfileId;
  if (profile && !profile.startsWith(':')) return 'profile:' + profile;
  if (profile === ':danger-full-access' || (!profile && values?.sandboxMode === 'danger-full-access')) return 'full-access';
  if (automatic(values)) return 'guardian';
  return values?.sandboxMode ? 'ask' : undefined;
}

function currentModel(values: Settings['values'] | undefined, models: ComposerModel[] | undefined) {
  const current = values?.model;
  if (!current) return models?.find(model => model.isDefault);
  const qualified = values.modelProvider && !modelSelection(current) ? modelIdentity(values.modelProvider, current) : current;
  return models?.find(model => [model.id, model.model].some(id => id === current || id === qualified));
}

export function FullAccessBanner({ visible, actorLabel = 'ChatGPT' }: { visible: boolean; actorLabel?: string }): ReactNode {
  const [dismissed, setDismissed] = useState(false);
  const [hidden, setHidden] = useState(() => typeof browserAtoms()[fullAccessWarningAtom] === 'number');
  if (dismissed || hidden || !visible) return null;
  return <aside className="yard-source-full-access bg-surface rounded-3xl border-primary-outline text-default" role="status" data-source-full-access-notice="">
    <ShieldAlert size={18} aria-hidden="true" />
    <div className="yard-source-full-access-copy"><h3 className="text-pretty">Full access is on</h3>
      <p className="text-pretty"><span className="select-none">{actorLabel} can edit any file and run commands with internet access without your approval. This increases the risk of data loss, exposed information, and unexpected changes.
        {' '}<a className="underline underline-offset-2" href={permissionHelp} target="_blank" rel="noreferrer">Learn more</a> about elevated risks.</span></p>
    </div>
    <div className="yard-source-full-access-actions">
      <button type="button" className="yard-source-full-access-hide" onClick={() => {
        void writeAtom(fullAccessWarningAtom, Date.now()).then(() => setHidden(true), () => setDismissed(true));
      }}>Don’t show again</button>
      <button type="button" className="yard-source-full-access-close" aria-label="Dismiss Full access warning for this session"
        onClick={() => setDismissed(true)}><WorkspaceIcon name="close" /></button>
    </div>
  </aside>;
}

export function FullAccessNotice({ options }: { options: Options }) {
  const unrestricted = options.draftPermission?.fullAccess ??
    (permissionId(options) === 'full-access' || options.settings?.values.sandboxMode === 'danger-full-access');
  return <FullAccessBanner visible={unrestricted} />;
}

function ModelPicker({ options, catalog, close }: { options: Options; catalog?: Models; close(): void }) {
  const [page, setPage] = useState<'main' | 'model'>('main');
  const [provider, setProvider] = useState<string>();
  const values = options.settings?.values;
  const selection = currentModel(values, catalog?.models);
  const currentEffort = values?.reasoningEffort ?? selection?.defaultReasoningEffort ?? undefined;
  const efforts = selection?.supportedReasoningEfforts ?? [];
  const persistentSupported = efforts.some(row => row.reasoningEffort === 'persistent');
  const sliderEfforts = efforts.filter(row => row.reasoningEffort !== 'persistent');
  const groups = modelProviderOptions(catalog?.models ?? [], catalog?.providers ?? []);
  const groupName = (id: string) => groups.find(group => group.id === id)?.name ?? id;
  function select(model: ComposerModel, effort?: string) {
    const supported = model.supportedReasoningEfforts;
    const next = effort ?? supported?.find(row => row.reasoningEffort === currentEffort)?.reasoningEffort
      ?? model.defaultReasoningEffort ?? undefined;
    options.chooseModel(model.model ?? model.id, next);
    close();
  }
  if (page === 'main') return <div className="yard-source-model-controls">
    <button type="button" role="menuitem" aria-label="Select model" className="yard-source-model-choice"
      onClick={() => setPage('model')} disabled={!catalog?.models.length}>
      {currentEffort && <span>{powerLabels[currentEffort] ?? currentEffort}</span>}
      <small>{selection?.displayName ?? modelSelection(values?.model)?.model ?? values?.model ?? 'Select model'}
        <ChevronRight size={12} aria-hidden="true" /></small>
    </button>
    {selection && sliderEfforts.length > 1 && <div className="yard-source-power-controls">
      <EffortSlider efforts={sliderEfforts.map(row => row.reasoningEffort)}
        effort={currentEffort === 'persistent' ? undefined : currentEffort} select={effort => select(selection, effort)} />
      <button type="button" className="yard-source-persistent-toggle" aria-label="Persistent mode"
        aria-pressed={currentEffort === 'persistent'} disabled={!persistentSupported}
        onClick={() => select(selection, currentEffort === 'persistent' ? sliderEfforts[sliderEfforts.length - 1]?.reasoningEffort : 'persistent')}>∞</button>
    </div>}
  </div>;
  return <>
    <button type="button" role="menuitem" className="yard-source-toolbar-row" onClick={() => {
      if (provider) setProvider(undefined);
      else setPage('main');
    }}><ChevronLeft size={14} /><span>{provider ? groupName(provider) : 'Select model'}</span></button>
    {!provider && groups.length > 1 ? groups.map(group =>
      <button type="button" key={group.id} role="menuitem" className="yard-source-toolbar-row" onClick={() => setProvider(group.id)}>
        <span>{group.name}</span><ChevronRight size={14} />
      </button>) : catalog?.models.filter(model => !provider || modelSelection(model.model ?? model.id)?.provider === provider)
        .map(model => <button type="button" key={model.id} className="yard-source-toolbar-row"
          role="menuitemradio" aria-checked={model.id === selection?.id} onClick={() => select(model)}><span>{model.displayName ?? model.model ?? model.id}</span>
          {model.id === selection?.id && <Check size={14} />}</button>)}
  </>;
}

export type ComposerToolbarHandle = { model(): void; permissions(): void };
export function ComposerToolbar({ options, usage, disabled, ref }: {
  options: Options; usage: ConversationUsageController; disabled: boolean; ref?: Ref<ComposerToolbarHandle>;
}) {
  const modelTrigger = useRef<HTMLButtonElement>(null), permissionTrigger = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => ({ model() { modelTrigger.current?.click(); }, permissions() { permissionTrigger.current?.click(); } }), []);
  const values = options.settings?.values;
  const picked = permissionId(options);
  const hostId = options.hostId;
  const ready = options.settings != null;
  const [labels, setLabels] = useState<ComposerModel[]>();
  useEffect(() => {
    // Settings can name a provider beyond the first page of a large catalog.
    if (!ready) return;
    let current = true;
    setLabels(undefined);
    void composerModelPage(hostId).then(async page => {
      if (!current) return;
      setLabels(page.data);
      if (values?.model && !currentModel(values, page.data)) {
        const catalog = await composerModels(hostId);
        if (current) setLabels(catalog.models);
      }
    }).catch(() => {});
    return () => { current = false; };
  }, [hostId, ready, values?.model, values?.modelProvider]);
  const permission = usePicker(() => composerPermissions({ hostId: options.hostId, cwd: options.settings?.cwd, model: values?.model,
    projectless: options.projectless, automaticReview: automatic(values) }));
  const models = usePicker(() => composerModels(options.hostId));
  const model = currentModel(values, models.value?.models) ?? currentModel(values, labels);
  const modelName = model?.displayName ?? modelSelection(values?.model)?.model ?? values?.model ?? 'Loading model…';
  const effort = values?.reasoningEffort ?? model?.defaultReasoningEffort;
  const label = picked ? permissionLabels[picked]?.[0] ?? picked.slice('profile:'.length) : 'Permissions';
  const Icon = picked === 'full-access' ? ShieldAlert : automatic(values) ? ShieldCheck : Hand;
  return <>
    <Menu name="Change permissions" placement="start" opening={permission.refresh} triggerRef={permissionTrigger}
      disabled={!options.settings || options.pending || disabled} label={<span className={picked === 'full-access' ? 'yard-source-permission-warning' : undefined}>
        <Icon size={16} aria-hidden="true" /><span>{label}</span>{picked !== 'full-access' && <ChevronDown size={12} aria-hidden="true" />}
      </span>}>{close => <>
      <div className="yard-source-toolbar-intro yard-source-permission-intro"><span>How should ChatGPT actions be approved?</span>
        <a href={permissionHelp} target="_blank" rel="noreferrer">Learn more</a></div>
      {permission.error ? <p role="alert" className="yard-source-toolbar-intro">{permission.error}</p>
        : !permission.value ? <p role="status" className="yard-source-toolbar-intro">Loading…</p> : permission.value.filter(choice => choice.allowed || choice.id === picked).map(choice => {
          const [title, description] = permissionLabels[choice.id] ?? [choice.label, choice.description];
          const ChoiceIcon = choice.fullAccess ? ShieldAlert : choice.id === 'guardian' ? ShieldCheck : Hand;
          return <button type="button" role="menuitem" className="yard-source-toolbar-row yard-source-permission-choice"
            key={choice.id} data-full-access={choice.fullAccess || undefined} disabled={!choice.allowed}
            onClick={() => { options.choosePermission(choice); close(); }}>
            <ChoiceIcon size={14} aria-hidden="true" /><span><strong>{title}</strong><small>{description}</small></span>
            {choice.id === picked && <Check size={14} aria-label="Selected" />}
          </button>;
        })}
    </>}</Menu>
    <div className="yard-source-model-trigger-group">
    <ContextUsageIndicator usage={usage.contextUsage} />
    <Menu name={modelName + (effort ? ' ' + (powerLabels[effort] ?? effort) : '')} placement="end" opening={models.refresh} triggerRef={modelTrigger}
      disabled={!options.settings || options.pending || disabled} label={<span><span>{modelName}</span>
        {effort && <span className="text-tertiary">{powerLabels[effort] ?? effort}</span>}<ChevronDown size={12} aria-hidden="true" />
        <Brain className="yard-source-compact-model-icon" size={16} aria-hidden="true" />
        <SlidersHorizontal className="yard-source-floating-model-icon" size={16} aria-hidden="true" /></span>}>
      {close => models.error ? <p role="alert" className="yard-source-toolbar-intro">{models.error}</p> :
        !models.value ? <p role="status" className="yard-source-toolbar-intro">Loading…</p> : <ModelPicker options={options} catalog={models.value} close={close} />}
    </Menu>
    </div>
  </>;
}
