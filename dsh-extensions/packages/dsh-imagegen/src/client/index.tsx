import React, { useEffect, useState, useSyncExternalStore, type CSSProperties, type ReactElement } from 'react'
import type { ClientContext, ISessions, SettingsScope } from '@deepseek-ai/dsh-client-runtime/client'
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment'
import type { IConversation } from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings-plugins/client'
import type {} from '@deepseek-ai/dsh-client-ui-tool/client'
import { ImageGallery } from '@deepseek-ai/dsh-client-ui-attachment'

const NS = 'lifekernel-imagegen'
const SETTINGS_NS = 'lifekernel-imagegen'

export const inject = ['slots', 'locale', 'settingsScope', 'connection', 'remote', 'sessions']

const en = {
  generating: 'Generating image',
  generated: 'Image generated',
  failed: 'Image generation failed',
  output: 'Export file',
  previewUnavailable: 'Image preview is unavailable; the export path may still be used.',
  image: 'Generated image',
  open: 'Open original image',
  openNamed: 'Open {name}',
  loading: 'Loading image',
  loadFailed: 'Image failed to load; click to retry',
  dialog: 'Generated image preview',
  close: 'Close',
  configTitle: 'Image generation',
  configDescription: 'A Host image provider independent from the chat model. Changes apply to the next generation.',
  provider: 'Image route',
  providerHint: 'References an llm-pi-ai provider route from Models, such as openai.',
  model: 'Image model',
  modelHint: 'Model name sent to the Images API.',
  artifactRoot: 'Export directory',
  artifactRootHint: 'Leave blank for $DSH_HOME/generated_images. Callers cannot override it.',
  timeoutMs: 'Request timeout (ms)',
  timeoutHint: 'Upper bound for one Images API request.',
  maxResponseBytes: 'Maximum response bytes',
  maxResponseHint: 'Limits the provider body before JSON/base64 parsing.',
  overridden: 'Overridden',
  reset: 'Reset to default',
  readOnly: 'The settings document is read-only.',
  expand: 'Expand',
  collapse: 'Collapse',
  save: 'Save',
  saving: 'Saving…',
  discard: 'Discard changes',
  unsaved: 'Unsaved',
  saveFailed: 'Save failed. Check the fields and retry.',
  invalidValue: 'Invalid value.',
  invalidPositiveInteger: 'Must be a positive integer.',
  invalidResponseBytes: 'Must be an integer greater than or equal to 1024.',
}

const zh: typeof en = {
  generating: '正在生成图像',
  generated: '图像已生成',
  failed: '图像生成失败',
  output: '导出文件',
  previewUnavailable: '图像预览不可用，仍可使用导出路径。',
  image: '生成图像',
  open: '查看原图',
  openNamed: '查看 {name}',
  loading: '正在加载图像',
  loadFailed: '图像加载失败，点击重试',
  dialog: '生成图像预览',
  close: '关闭',
  configTitle: '图像生成',
  configDescription: '独立于聊天模型的 Host 图像 provider。配置修改会在下一次生成时生效。',
  provider: '图像路由',
  providerHint: '引用“模型”页面中的 llm-pi-ai provider 路由，例如 openai。',
  model: '图像模型',
  modelHint: '发送到 Images API 的模型名称。',
  artifactRoot: '导出目录',
  artifactRootHint: '留空使用 $DSH_HOME/generated_images。调用者不能覆盖此目录。',
  timeoutMs: '请求超时（毫秒）',
  timeoutHint: '单次 Images API 请求的超时上限。',
  maxResponseBytes: '最大响应大小（字节）',
  maxResponseHint: '在解析 JSON/base64 前限制 provider 响应体。',
  overridden: '已覆盖',
  reset: '恢复默认值',
  readOnly: '当前配置文件为只读。',
  expand: '展开',
  collapse: '收起',
  save: '保存',
  saving: '正在保存…',
  discard: '放弃修改',
  unsaved: '未保存',
  saveFailed: '保存失败，请检查字段后重试。',
  invalidValue: '值无效。',
  invalidPositiveInteger: '必须是正整数。',
  invalidResponseBytes: '必须是大于或等于 1024 的整数。',
}

type LocaleKey = keyof typeof en

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    'lifekernel-imagegen': LocaleKey
  }
}

type Translate = (key: LocaleKey, params?: Record<string, string>) => string

interface ImageConfig {
  provider?: string
  model?: string
  artifactRoot?: string
  timeoutMs?: number
  maxResponseBytes?: number
}

type ImageField = keyof Required<ImageConfig>
type Drafts = Partial<Record<ImageField, string | null>>

interface ImageCardProps {
  scope: SettingsScope<ImageConfig>
  t: Translate
}

interface ToolBlock {
  kind: 'tool-call' | 'tool-result'
  argsRaw?: string
  call?: { argsRaw?: string }
  isError?: boolean
  content?: readonly unknown[]
  meta?: unknown
}

interface ToolRowProps {
  block: ToolBlock
  sessionId: Parameters<ISessions['scope']>[0]
  openFile(path: string): void
  t: Translate
}

interface ImageMeta {
  attachment: ImageAttachmentRef
  artifactPath?: string
}

const styles: Record<string, CSSProperties> = {
  card: { border: '1px solid var(--dsw-alias-border-l2)', background: 'var(--dsw-alias-bg-layer-3)' },
  cardHeader: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto auto', gap: 10, alignItems: 'center', width: '100%', minHeight: 60, padding: '12px 14px', boxSizing: 'border-box', border: 0, borderRadius: 0, background: 'transparent', color: 'inherit', textAlign: 'left', cursor: 'pointer' },
  cardHeadText: { display: 'grid', gap: 3 },
  cardTitle: { fontSize: 14 },
  cardDescription: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12, lineHeight: 1.4 },
  tag: { padding: '2px 6px', background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-secondary)', fontSize: 11 },
  body: { display: 'grid', gap: 14, borderTop: '1px solid var(--dsw-alias-border-l2)', padding: 14, background: 'var(--dsw-alias-bg-module-platform)' },
  readOnly: { margin: 0, color: 'var(--dsw-alias-label-tertiary)', fontSize: 12 },
  field: { display: 'grid', gap: 5 },
  fieldHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  fieldActions: { display: 'flex', alignItems: 'center', gap: 8 },
  label: { color: 'var(--dsw-alias-label-primary)', fontSize: 13, fontWeight: 600 },
  input: { width: '100%', height: 34, boxSizing: 'border-box', padding: '0 10px', border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 0, outline: 'none', background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-primary)' },
  invalidInput: { borderColor: 'var(--dsw-alias-state-error-primary)' },
  hint: { margin: 0, color: 'var(--dsw-alias-label-tertiary)', fontSize: 11, lineHeight: 1.4 },
  invalid: { color: 'var(--dsw-alias-state-error-primary)' },
  textButton: { padding: 0, border: 0, background: 'transparent', color: 'var(--dsw-alias-state-business-primary)', cursor: 'pointer', fontSize: 11 },
  footer: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 },
  button: { minHeight: 32, padding: '0 12px', border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 0, background: 'transparent', color: 'var(--dsw-alias-label-primary)', cursor: 'pointer' },
  primary: { background: 'var(--dsw-alias-state-business-primary)', color: 'var(--dsw-alias-static-white)' },
  failure: { margin: '0 auto 0 0', color: 'var(--dsw-alias-state-error-primary)', fontSize: 12 },
  toolCard: { margin: '4px 0 8px 4px', display: 'flex', flexDirection: 'column', gap: 8 },
  toolRow: { minHeight: 24, display: 'flex', alignItems: 'center', gap: 8, color: 'var(--dsw-alias-label-secondary)', fontSize: 14 },
  dot: { width: 7, height: 7, borderRadius: 999, flex: 'none' },
  summary: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--dsw-alias-label-secondary)' },
  toolBody: { border: '1px solid var(--dsw-alias-border-l1)', borderRadius: 12, padding: 10, background: 'var(--dsw-alias-bg-layer-2)', display: 'flex', flexDirection: 'column', gap: 8 },
  pathRow: { display: 'flex', alignItems: 'baseline', gap: 8, minWidth: 0, fontSize: 12 },
  pathLabel: { color: 'var(--dsw-alias-label-secondary)', flex: 'none' },
  pathButton: { color: 'var(--dsw-alias-label-secondary)', background: 'transparent', border: 0, padding: 0, textDecoration: 'underline', cursor: 'pointer' },
  fallback: { color: 'var(--dsw-alias-label-secondary)', fontSize: 12 },
  error: { color: 'var(--dsw-alias-state-error-primary)', whiteSpace: 'pre-wrap', fontSize: 12 },
}

const FIELD_META = {
  provider: { label: 'provider', hint: 'providerHint', invalid: 'invalidValue', minimum: undefined },
  model: { label: 'model', hint: 'modelHint', invalid: 'invalidValue', minimum: undefined },
  artifactRoot: { label: 'artifactRoot', hint: 'artifactRootHint', invalid: 'invalidValue', minimum: undefined },
  timeoutMs: { label: 'timeoutMs', hint: 'timeoutHint', invalid: 'invalidPositiveInteger', minimum: 1 },
  maxResponseBytes: { label: 'maxResponseBytes', hint: 'maxResponseHint', invalid: 'invalidResponseBytes', minimum: 1024 },
} as const satisfies Record<ImageField, {
  label: LocaleKey
  hint: LocaleKey
  invalid: LocaleKey
  minimum: number | undefined
}>

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
}

function hasField(value: unknown, field: ImageField): boolean {
  return record(value) !== undefined && Object.prototype.hasOwnProperty.call(value, field)
}

function fieldText(config: ImageConfig | undefined, field: ImageField): string {
  const value = config?.[field]
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function draftText(drafts: Drafts, config: ImageConfig | undefined, field: ImageField): string {
  return Object.prototype.hasOwnProperty.call(drafts, field)
    ? drafts[field] ?? fieldText(record(config) as ImageConfig | undefined, field)
    : fieldText(config, field)
}

function parsedDraft(field: ImageField, text: string): { kind: 'set'; value: string | number } | { kind: 'clear' } | undefined {
  const trimmed = text.trim()
  if (trimmed === '') return { kind: 'clear' }
  const minimum = FIELD_META[field].minimum
  if (minimum === undefined) return { kind: 'set', value: trimmed }
  if (!/^[0-9]+$/.test(trimmed)) return undefined
  const value = Number(trimmed)
  return Number.isSafeInteger(value) && value >= minimum ? { kind: 'set', value } : undefined
}

function ImageGenSettingsCard({ scope, t }: ImageCardProps): ReactElement | null {
  const snapshot = useSyncExternalStore(
    listener => scope.subscribe(listener),
    () => scope.getSnapshot(),
    () => scope.getSnapshot(),
  )
  const [open, setOpen] = useState(false)
  const [drafts, setDrafts] = useState<Drafts>({})
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (Object.keys(drafts).length === 0) setFailed(false)
  }, [drafts, snapshot.revision])

  if (snapshot.status !== 'ready') return null
  const fields = Object.keys(FIELD_META) as ImageField[]
  const dirty = Object.keys(drafts).length > 0
  const invalid = fields.some(field => Object.prototype.hasOwnProperty.call(drafts, field)
    && drafts[field] !== null
    && parsedDraft(field, drafts[field] ?? '') === undefined)

  const save = async (): Promise<void> => {
    if (!snapshot.writable || saving || !dirty || invalid) return
    setSaving(true)
    setFailed(false)
    try {
      for (const field of fields) {
        if (!Object.prototype.hasOwnProperty.call(drafts, field)) continue
        if (drafts[field] === null) await scope.unset(field)
        else {
          const write = parsedDraft(field, drafts[field] ?? '')
          if (write?.kind === 'set') await scope.set(field, write.value)
          else if (write?.kind === 'clear') await scope.unset(field)
        }
      }
      setDrafts({})
    } catch {
      setFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return <li style={styles.card}>
    <button type="button" style={styles.cardHeader} aria-expanded={open} aria-label={`${t(open ? 'collapse' : 'expand')}: ${t('configTitle')}`} onClick={() => { setOpen(current => !current) }}>
      <span style={styles.cardHeadText}><strong style={styles.cardTitle}>{t('configTitle')}</strong><span style={styles.cardDescription}>{t('configDescription')}</span></span>
      {dirty ? <span style={styles.tag}>{t('unsaved')}</span> : null}
      <span aria-hidden="true">{open ? '−' : '+'}</span>
    </button>
    {open ? <div style={styles.body}>
      {!snapshot.writable ? <p role="status" style={styles.readOnly}>{t('readOnly')}</p> : null}
      {fields.map(field => {
        const meta = FIELD_META[field]
        const text = draftText(drafts, snapshot.value, field)
        const fieldInvalid = Object.prototype.hasOwnProperty.call(drafts, field)
          && drafts[field] !== null
          && parsedDraft(field, drafts[field] ?? '') === undefined
        const overridden = Object.prototype.hasOwnProperty.call(drafts, field)
          ? drafts[field] !== null && parsedDraft(field, drafts[field] ?? '')?.kind === 'set'
          : hasField(snapshot.user, field)
        return <label key={field} style={styles.field}>
          <span style={styles.fieldHead}>
            <span style={styles.label}>{t(meta.label)}</span>
            <span style={styles.fieldActions}>
              {overridden ? <span style={styles.tag}>{t('overridden')}</span> : null}
              {overridden ? <button type="button" style={styles.textButton} disabled={!snapshot.writable || saving} onClick={event => {
                event.preventDefault()
                setDrafts(current => ({ ...current, [field]: null }))
              }}>{t('reset')}</button> : null}
            </span>
          </span>
          <input type="text" inputMode={meta.minimum === undefined ? undefined : 'numeric'} style={{ ...styles.input, ...(fieldInvalid ? styles.invalidInput : {}) }} aria-invalid={fieldInvalid || undefined} value={text} disabled={!snapshot.writable || saving} onChange={event => {
            const value = event.currentTarget.value
            setFailed(false)
            setDrafts(current => ({ ...current, [field]: value }))
          }} />
          <span style={{ ...styles.hint, ...(fieldInvalid ? styles.invalid : {}) }}>{t(fieldInvalid ? meta.invalid : meta.hint)}</span>
        </label>
      })}
      <div style={styles.footer}>
        {failed ? <p role="status" style={styles.failure}>{t('saveFailed')}</p> : null}
        <button type="button" style={styles.button} disabled={!dirty || saving} onClick={() => { setDrafts({}); setFailed(false) }}>{t('discard')}</button>
        <button type="button" style={{ ...styles.button, ...styles.primary }} disabled={!snapshot.writable || !dirty || invalid || saving} onClick={() => { void save() }}>{t(saving ? 'saving' : 'save')}</button>
      </div>
    </div> : null}
  </li>
}

function promptOf(block: ToolBlock): string {
  const raw = block.kind === 'tool-result' ? block.call?.argsRaw : block.argsRaw
  if (typeof raw !== 'string') return ''
  try {
    const parsed: unknown = JSON.parse(raw)
    const prompt = record(parsed)?.prompt
    return typeof prompt === 'string' ? prompt : ''
  } catch {
    return ''
  }
}

function imageMeta(block: ToolBlock): ImageMeta | undefined {
  if (block.kind !== 'tool-result') return undefined
  const meta = record(block.meta)
  if (meta?.kind !== 'image-gen') return undefined
  const attachment = record(meta.attachment)
  if (typeof attachment?.attachmentId !== 'string'
    || typeof attachment.mediaType !== 'string'
    || typeof attachment.bytes !== 'number'
    || typeof attachment.width !== 'number'
    || typeof attachment.height !== 'number') return undefined
  return {
    attachment: attachment as unknown as ImageAttachmentRef,
    ...(typeof meta.artifactPath === 'string' ? { artifactPath: meta.artifactPath } : {}),
  }
}

function resultText(block: ToolBlock): string {
  if (block.kind !== 'tool-result' || !Array.isArray(block.content)) return ''
  return block.content
    .map(record)
    .filter((item): item is Record<string, unknown> => item?.type === 'text' && typeof item.text === 'string')
    .map(item => String(item.text))
    .join('\n')
}

function ImageGenRow({ block, openFile, t, loadImage }: ToolRowProps & {
  loadImage: (attachment: ImageAttachmentRef) => Promise<string>
}): ReactElement {
  const settled = block.kind === 'tool-result'
  const failed = settled && block.isError === true
  const meta = imageMeta(block)
  const prompt = promptOf(block)
  const title = failed ? t('failed') : settled ? t('generated') : t('generating')
  return <div style={styles.toolCard} data-image-gen-state={failed ? 'error' : settled ? 'done' : 'running'}>
    <div style={styles.toolRow}>
      <span style={{ ...styles.dot, background: failed ? 'var(--dsw-alias-state-error-primary)' : settled ? 'var(--dsw-alias-state-success-primary)' : 'var(--dsw-alias-brand-primary)' }} />
      <span>{title}</span>
      {prompt ? <span style={styles.summary}>{prompt}</span> : null}
    </div>
    {settled ? <div style={styles.toolBody}>
      {meta ? <ImageGallery images={[{ attachment: meta.attachment }]} load={loadImage} align="start" labels={{ image: t('image'), open: t('open'), openNamed: (name: string) => t('openNamed', { name }), loading: t('loading'), loadFailed: t('loadFailed'), lightbox: { dialog: t('dialog'), close: t('close') } }} /> : null}
      {meta?.artifactPath ? <div style={styles.pathRow}><span style={styles.pathLabel}>{t('output')}</span><button type="button" style={styles.pathButton} onClick={() => openFile(meta.artifactPath!)}>{meta.artifactPath}</button></div> : null}
      {failed ? <div style={styles.error}>{resultText(block)}</div> : null}
      {!failed && meta === undefined ? <div style={styles.fallback}>{t('previewUnavailable')}</div> : null}
    </div> : null}
  </div>
}

export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'lifekernel-imagegen: dictionaries')
  const card: ImageCardProps = {
    scope: ctx.settingsScope.bind<ImageConfig>({ namespace: SETTINGS_NS }),
    t: ctx.locale.bind(NS),
  }
  const sessions = ctx.get('sessions') as unknown as ISessions
  const ToolRow = (props: ToolRowProps): ReactElement => {
    const conversation = sessions.scope(props.sessionId)?.get('conversation') as IConversation | undefined
    const loadImage = conversation === undefined
      ? () => Promise.reject(new Error(`image_gen: unknown session ${props.sessionId}`))
      : (attachment: ImageAttachmentRef) => conversation.loadImage(attachment)
    return <ImageGenRow {...props} loadImage={loadImage} />
  }
  ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
    name: 'tool.call.toolview',
    key: 'image_gen',
    locale: NS,
  } as never, ToolRow as never))
  ctx.slots.inject('settings.plugin.item', () => ctx.slots.register({
    name: 'settings.plugin.item',
    key: SETTINGS_NS,
    order: 30,
    locale: NS,
    inject: () => card,
  } as never, ImageGenSettingsCard as never))
}
