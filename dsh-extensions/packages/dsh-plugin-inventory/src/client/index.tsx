/** Package-oriented projection of the official read-only Host plugin inventory. */

import React, { useEffect, useId, useMemo, useState, type CSSProperties, type ReactElement } from 'react'
import type { PluginInventorySnapshot } from '@deepseek-ai/dsh-api-remotes/client'
import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import {
  groupPluginEntries, type PluginInventoryEntry, type PluginOrigin, type PluginPackageGroup,
} from './inventory.ts'
import { en, zh, type InventoryLocaleKey } from './locales.ts'

export * from './inventory.ts'

const NS = 'lifekernel.pluginInventory'

declare module '@deepseek-ai/dsh-client-ui-slots' {
  interface LocaleNamespaceMap {
    'lifekernel.pluginInventory': InventoryLocaleKey
  }
}

type Translator = (key: InventoryLocaleKey, params?: Record<string, string | number>) => string

interface InventoryTabInjected {
  list: () => Promise<PluginInventorySnapshot>
  origin: PluginOrigin
}

type InventoryTabProps =
  PropsRuntime<'settings.plugins.tab'>
  & PropsLocale<typeof NS>
  & InjectFace<InventoryTabInjected>

type ViewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; snapshot: PluginInventorySnapshot }

const ORIGIN_META = {
  user: { id: 'user', order: 10, tab: 'userTab', label: 'userOrigin' },
  thirdParty: { id: 'third-party', order: 20, tab: 'thirdPartyTab', label: 'thirdPartyOrigin' },
  official: { id: 'official', order: 30, tab: 'officialTab', label: 'officialOrigin' },
} as const satisfies Record<PluginOrigin, {
  id: string
  order: number
  tab: InventoryLocaleKey
  label: InventoryLocaleKey
}>

const style: Record<string, CSSProperties> = {
  root: { display: 'grid', gap: 12, width: '100%', maxWidth: 820 },
  status: { margin: 0, color: 'var(--dsw-alias-label-tertiary)', fontSize: 13 },
  retry: { width: 'fit-content', minHeight: 32, padding: '0 12px', border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 0, color: 'var(--dsw-alias-label-primary)', background: 'transparent', cursor: 'pointer' },
  search: { width: '100%', height: 36, boxSizing: 'border-box', padding: '0 12px', border: '1px solid var(--dsw-alias-border-l2)', borderRadius: 0, outline: 'none', background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-primary)' },
  heading: { display: 'flex', alignItems: 'baseline', gap: 8 },
  title: { margin: 0, fontSize: 14 },
  count: { color: 'var(--dsw-alias-label-tertiary)', fontSize: 12 },
  cards: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 10, margin: 0, padding: 0, listStyle: 'none' },
  card: { border: '1px solid var(--dsw-alias-border-l2)', background: 'var(--dsw-alias-bg-layer-3)' },
  summary: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: 12, alignItems: 'center', width: '100%', minHeight: 52, padding: '12px 14px', boxSizing: 'border-box', border: 0, borderRadius: 0, background: 'transparent', color: 'inherit', textAlign: 'left', cursor: 'pointer' },
  packageName: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 14 },
  tags: { display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 6 },
  tag: { padding: '2px 6px', background: 'var(--dsw-alias-bg-layer-1)', color: 'var(--dsw-alias-label-secondary)', fontSize: 11 },
  details: { display: 'grid', gap: 8, borderTop: '1px solid var(--dsw-alias-border-l2)', padding: '10px 14px 14px', background: 'var(--dsw-alias-bg-module-platform)' },
  dl: { display: 'grid', gridTemplateColumns: '92px minmax(0, 1fr)', gap: '6px 10px', margin: 0 },
  dt: { color: 'var(--dsw-alias-label-tertiary)', fontSize: 11 },
  dd: { margin: 0, overflowWrap: 'anywhere', color: 'var(--dsw-alias-label-secondary)', fontSize: 12 },
  entry: { display: 'grid', gap: 4, paddingTop: 6, borderTop: '1px solid var(--dsw-alias-border-l2)' },
  code: { overflowWrap: 'anywhere', color: 'var(--dsw-alias-label-primary)', fontFamily: 'var(--ds-font-family-code)', fontSize: 12 },
}

function phaseLabel(phase: PluginInventoryEntry['fiberPhase'], t: Translator): string {
  if (phase === null) return t('unobserved')
  return t(phase === 'loading' ? 'loadingPhase' : phase)
}

function configLabel(entries: readonly PluginInventoryEntry[], t: Translator): string {
  const enabled = entries.filter(entry => entry.enabled).length
  if (enabled === 0) return t('disabled')
  return enabled === entries.length ? t('enabled') : t('mixed')
}

function aggregatePhase(entries: readonly PluginInventoryEntry[]): PluginInventoryEntry['fiberPhase'] {
  const phases = entries.filter(entry => entry.enabled).map(entry => entry.fiberPhase)
  for (const phase of ['failed', 'unloading', 'loading', 'pending', 'active'] as const) {
    if (phases.includes(phase)) return phase
  }
  return null
}

function matches(group: PluginPackageGroup, query: string): boolean {
  if (query.length === 0) return true
  return [group.packageName, ...group.entries.flatMap(entry => [entry.moduleName, entry.entryId])]
    .some(value => value.toLocaleLowerCase().includes(query))
}

function InventoryTab({ list, origin, t }: InventoryTabProps): ReactElement {
  const detailsPrefix = useId()
  const [request, setRequest] = useState(0)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [state, setState] = useState<ViewState>({ status: 'loading' })

  useEffect(() => {
    let current = true
    void list().then(
      snapshot => { if (current) setState({ status: 'ready', snapshot }) },
      () => { if (current) setState({ status: 'error' }) },
    )
    return () => { current = false }
  }, [list, request])

  const packages = useMemo(() => state.status === 'ready'
    ? groupPluginEntries(state.snapshot.entries).filter(group => group.origin === origin)
    : [], [origin, state])
  const normalizedQuery = query.trim().toLocaleLowerCase()
  const filtered = useMemo(() => packages.filter(group => matches(group, normalizedQuery)), [normalizedQuery, packages])

  return <div style={style.root} aria-busy={state.status === 'loading'}>
    {state.status === 'loading' ? <p style={style.status}>{t('loading')}</p> : null}
    {state.status === 'error' ? <>
      <p role="alert" style={style.status}>{t('error')}</p>
      <button type="button" style={style.retry} onClick={() => { setState({ status: 'loading' }); setRequest(value => value + 1) }}>{t('retry')}</button>
    </> : null}
    {state.status === 'ready' ? <>
      <input type="search" style={style.search} value={query} placeholder={t('search')} aria-label={t('search')} onChange={event => { setQuery(event.currentTarget.value) }} />
      <div style={style.heading}><h3 style={style.title}>{t(ORIGIN_META[origin].tab)}</h3><span style={style.count}>{filtered.length}</span></div>
      {packages.length === 0 ? <p style={style.status}>{t('emptyCategory')}</p> : null}
      {packages.length > 0 && filtered.length === 0 ? <p style={style.status}>{t('emptySearch')}</p> : null}
      <ul style={style.cards}>{filtered.map(group => {
        const open = expanded === group.packageName
        const detailId = `${detailsPrefix}-${encodeURIComponent(group.packageName)}`
        const phase = aggregatePhase(group.entries)
        return <li key={group.packageName} style={style.card} data-plugin-package={group.packageName} data-plugin-origin={group.origin}>
          <button type="button" style={style.summary} aria-expanded={open} aria-controls={detailId} onClick={() => { setExpanded(current => current === group.packageName ? null : group.packageName) }}>
            <strong style={style.packageName} title={group.packageName}>{group.packageName}</strong>
            <span style={style.tags}>
              <span style={style.tag}>{t(ORIGIN_META[group.origin].label)}</span>
              <span style={style.tag}>{configLabel(group.entries, t)}</span>
              {group.entries.length > 1 ? <span style={style.tag}>{t('components', { count: group.entries.length })}</span> : null}
            </span>
          </button>
          {open ? <div id={detailId} style={style.details}>
            <dl style={style.dl}>
              <dt style={style.dt}>{t('origin')}</dt><dd style={style.dd}>{t(ORIGIN_META[group.origin].label)}</dd>
              <dt style={style.dt}>{t('configuration')}</dt><dd style={style.dd}>{configLabel(group.entries, t)}</dd>
              <dt style={style.dt}>{t('cordis')}</dt><dd style={style.dd}>{phaseLabel(phase, t)}</dd>
            </dl>
            {group.entries.map((entry, index) => <div key={entry.entryId} style={style.entry}>
              <strong>{group.entries.length === 1 ? t('entry') : `${t('entry')} ${index + 1}`}</strong>
              <code style={style.code}>{entry.moduleName}</code>
              <span style={style.dd}>{entry.entryId} · {entry.enabled ? t('enabled') : t('disabled')} · {phaseLabel(entry.fiberPhase, t)}</span>
            </div>)}
          </div> : null}
        </li>
      })}</ul>
    </> : null}
  </div>
}

/** Required Client services supplied by official DSH packages. */
export const inject = ['slots', 'locale', 'remote', 'remote.pluginInventory']

/** Replace the stock catch-all presentation with three package-provenance tabs. */
export function apply(ctx: ClientContext): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'lifekernel-plugin-inventory: dictionaries')
  const t = ctx.locale.bind(NS) as Translator
  const list = async (): Promise<PluginInventorySnapshot> => {
    const result = await ctx.remote.pluginInventory.list()
    if (!result.ok) throw new Error(`pluginInventory.list failed: ${result.error.code}: ${result.error.message}`)
    return result.value
  }
  for (const [origin, meta] of Object.entries(ORIGIN_META) as [PluginOrigin, (typeof ORIGIN_META)[PluginOrigin]][]) {
    ctx.slots.inject('settings.plugins.tab', () => ctx.slots.register({
      name: 'settings.plugins.tab',
      id: meta.id,
      order: meta.order,
      label: () => t(meta.tab),
      locale: NS,
      inject: (): InventoryTabInjected => ({ list, origin }),
    } as never, InventoryTab as never))
  }
}
