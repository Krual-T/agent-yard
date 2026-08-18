/** Provider request-header editor contributed as an external Plugins tab. */

import React, { useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties, type ReactElement } from 'react'
import type { ClientContext, SettingsScope } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings-plugins/client'

const SETTINGS_NAMESPACE = 'llm-pi-ai'
const HEADER_NAME = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/

interface ProviderProfile {
  headers?: Record<string, string>
  [key: string]: unknown
}

interface PiAiSettings {
  providers?: Record<string, ProviderProfile>
}

/** One editable HTTP request-header row. */
export interface HeaderRow {
  id: number
  name: string
  value: string
}

/** Per-row validation result. */
export interface HeaderRowError {
  name?: 'required' | 'invalid' | 'duplicate'
  value?: 'required'
}

type HeaderDrafts = Record<string, HeaderRow[]>

/** Convert one stored dictionary into stable editable rows. */
export function headerRows(value: unknown): HeaderRow[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return []
  let id = 0
  return Object.entries(value)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([name, headerValue]) => ({ id: id++, name, value: headerValue }))
}

/** Validate RFC 9110 field names, non-empty values, and case-insensitive uniqueness. */
export function validateHeaderRows(rows: readonly HeaderRow[]): HeaderRowError[] {
  const errors = rows.map<HeaderRowError>(() => ({}))
  const seen = new Map<string, number>()
  rows.forEach((row, index) => {
    const error = errors[index]
    if (error === undefined) return
    const name = row.name.trim()
    if (name.length === 0) error.name = 'required'
    else if (!HEADER_NAME.test(name)) error.name = 'invalid'
    else {
      const normalized = name.toLocaleLowerCase()
      const previous = seen.get(normalized)
      if (previous === undefined) seen.set(normalized, index)
      else {
        error.name = 'duplicate'
        const previousError = errors[previous]
        if (previousError !== undefined) previousError.name = 'duplicate'
      }
    }
    if (row.value.trim().length === 0) error.value = 'required'
  })
  return errors
}

/** Materialize validated rows as a trimmed provider dictionary. */
export function headersFromRows(rows: readonly HeaderRow[]): Record<string, string> | undefined {
  if (rows.length === 0) return undefined
  return Object.fromEntries(rows.map(row => [row.name.trim(), row.value.trim()]))
}

function draftsFrom(settings: PiAiSettings | undefined): HeaderDrafts {
  if (settings?.providers === undefined) return {}
  return Object.fromEntries(Object.entries(settings.providers).map(([route, profile]) => [
    route,
    headerRows(profile.headers),
  ]))
}

function invalidDrafts(drafts: HeaderDrafts): boolean {
  return Object.values(drafts).some(rows => validateHeaderRows(rows)
    .some(error => error.name !== undefined || error.value !== undefined))
}

const css: Record<string, CSSProperties> = {
  root: { display: 'grid', gap: 16 },
  intro: { margin: 0, color: 'var(--dsw-alias-label-secondary)', lineHeight: 1.55 },
  route: { display: 'grid', gap: 12, padding: 16, border: '1px solid var(--dsw-alias-border-l1)', background: 'var(--dsw-alias-bg-layer-1)' },
  routeTitle: { margin: 0, fontSize: 15, color: 'var(--dsw-alias-label-primary)' },
  rows: { display: 'grid', gap: 8 },
  row: { display: 'grid', gridTemplateColumns: 'minmax(150px, 0.8fr) minmax(220px, 1.2fr) auto', gap: 8, alignItems: 'start' },
  field: { display: 'grid', gap: 4 },
  input: { minWidth: 0, height: 34, padding: '0 10px', color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-2)', border: '1px solid var(--dsw-alias-border-l1)', borderRadius: 0 },
  error: { margin: 0, color: 'var(--dsw-alias-state-error-primary)', fontSize: 12 },
  button: { minHeight: 32, padding: '0 12px', border: '1px solid var(--dsw-alias-border-l1)', borderRadius: 0, color: 'var(--dsw-alias-label-primary)', background: 'var(--dsw-alias-bg-layer-2)', cursor: 'pointer' },
  danger: { color: 'var(--dsw-alias-state-error-primary)' },
  actions: { display: 'flex', justifyContent: 'flex-end', gap: 8 },
  empty: { margin: 0, color: 'var(--dsw-alias-label-secondary)' },
}

function errorText(error: HeaderRowError['name'] | HeaderRowError['value']): string | undefined {
  if (error === 'invalid') return '请求头名称不符合 HTTP field-name 语法。'
  if (error === 'duplicate') return '同一 Provider 中的请求头名称不能重复（忽略大小写）。'
  if (error === 'required') return '此字段不能为空。'
  return undefined
}

interface HeadersTabProps {
  scope: SettingsScope<PiAiSettings>
}

function ProviderHeadersTab({ scope }: HeadersTabProps): ReactElement {
  const snapshot = useSyncExternalStore(
    listener => scope.subscribe(listener),
    () => scope.getSnapshot(),
    () => scope.getSnapshot(),
  )
  const [drafts, setDrafts] = useState<HeaderDrafts>(() => draftsFrom(snapshot.value))
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const routes = useMemo(() => Object.keys(snapshot.value?.providers ?? {}).sort(), [snapshot.value])

  useEffect(() => {
    if (dirty) return
    setDrafts(draftsFrom(snapshot.value))
  }, [dirty, snapshot.revision, snapshot.value])

  const updateRows = (route: string, update: (rows: HeaderRow[]) => HeaderRow[]): void => {
    setDirty(true)
    setDrafts(current => ({ ...current, [route]: update(current[route] ?? []) }))
  }
  const save = async (): Promise<void> => {
    const providers = snapshot.value?.providers
    if (providers === undefined || invalidDrafts(drafts)) return
    const nextProviders: Record<string, ProviderProfile> = {}
    for (const [route, profile] of Object.entries(providers)) {
      const headers = headersFromRows(drafts[route] ?? [])
      if (headers === undefined) {
        const { headers: _removed, ...rest } = profile
        nextProviders[route] = rest
      } else {
        nextProviders[route] = { ...profile, headers }
      }
    }
    setSaving(true)
    try {
      await scope.set('providers', nextProviders)
      setDirty(false)
    } finally {
      setSaving(false)
    }
  }

  if (snapshot.status !== 'ready') {
    return <p style={css.empty}>{snapshot.mode === 'memory' ? '远程页面不允许读取 Provider 设置。' : '正在读取 Provider 设置…'}</p>
  }
  return <div style={css.root}>
    <p style={css.intro}>在外部插件中维护 `llm-pi-ai` Provider 的静态请求头。Harness 自身的归因请求头在重名时优先；密钥应继续使用凭据引用，不要写进这里。</p>
    {routes.length === 0 ? <p style={css.empty}>当前没有配置任何 llm-pi-ai Provider。</p> : routes.map((route) => {
      const rows = drafts[route] ?? []
      const errors = validateHeaderRows(rows)
      return <section key={route} style={css.route}>
        <h3 style={css.routeTitle}>{route}</h3>
        {rows.length === 0 ? <p style={css.empty}>没有自定义请求头。</p> : <div style={css.rows}>{rows.map((row, index) => {
          const error = errors[index] ?? {}
          return <div key={row.id} style={css.row}>
            <label style={css.field}>
              <span>名称</span>
              <input style={css.input} value={row.name} aria-invalid={error.name !== undefined} disabled={!snapshot.writable || saving} onChange={(event) => {
                const name = event.target.value
                updateRows(route, current => current.map(entry => entry.id === row.id ? { ...entry, name } : entry))
              }} />
              {errorText(error.name) === undefined ? null : <span role="alert" style={css.error}>{errorText(error.name)}</span>}
            </label>
            <label style={css.field}>
              <span>值</span>
              <input style={css.input} value={row.value} aria-invalid={error.value !== undefined} disabled={!snapshot.writable || saving} onChange={(event) => {
                const value = event.target.value
                updateRows(route, current => current.map(entry => entry.id === row.id ? { ...entry, value } : entry))
              }} />
              {errorText(error.value) === undefined ? null : <span role="alert" style={css.error}>{errorText(error.value)}</span>}
            </label>
            <button type="button" style={{ ...css.button, ...css.danger }} disabled={!snapshot.writable || saving} onClick={() => {
              updateRows(route, current => current.filter(entry => entry.id !== row.id))
            }}>删除</button>
          </div>
        })}</div>}
        <div>
          <button type="button" style={css.button} disabled={!snapshot.writable || saving} onClick={() => {
            updateRows(route, current => [...current, {
              id: current.reduce((maximum, row) => Math.max(maximum, row.id), -1) + 1,
              name: '',
              value: '',
            }])
          }}>新增请求头</button>
        </div>
      </section>
    })}
    <div style={css.actions}>
      <button type="button" style={css.button} disabled={!dirty || saving} onClick={() => {
        setDrafts(draftsFrom(snapshot.value))
        setDirty(false)
      }}>放弃修改</button>
      <button type="button" style={css.button} disabled={!snapshot.writable || !dirty || saving || invalidDrafts(drafts)} onClick={() => { void save() }}>{saving ? '保存中…' : '保存'}</button>
    </div>
  </div>
}

/** Required Client services. */
export const inject = ['slots', 'settingsScope']

/** Register the independent Provider Headers tab. */
export function apply(ctx: ClientContext): void {
  const scope = ctx.settingsScope.bind<PiAiSettings>({ namespace: SETTINGS_NAMESPACE })
  ctx.slots.inject('settings.plugins.tab', () => ctx.slots.register({
    name: 'settings.plugins.tab',
    id: 'provider-headers',
    order: 40,
    label: 'Provider Headers',
    inject: () => ({ scope }),
  } as never, ProviderHeadersTab as never))
}
