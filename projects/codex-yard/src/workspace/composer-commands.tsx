import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { EditorView } from 'prosemirror-view';
import { closeHistory } from 'prosemirror-history';
import { Slice, type Fragment } from 'prosemirror-model';
import { listComposerPlugins, request } from './host.ts';
import { record } from '../native/protocol.ts';
import { pluginMentionMarkup } from './output-types.ts';
import { skillMentionMarkup, type ComposerSkill } from './composer-input.ts';
import './composer-commands.css';

export type ComposerCommand = {
  id: string; title: string; description: string; group?: string; aliases?: string[];
  disabled?: boolean; requiresEmpty?: boolean; insert?: string; run?(): void | Promise<unknown>;
};
type MenuState = { source: 'slash' | 'button'; query: string; from?: number; to?: number; empty: boolean };

function slashAtCursor(view: EditorView): MenuState | undefined {
  const { selection, doc } = view.state;
  if (!selection.empty || selection.$from.parent.type.name !== 'paragraph') return;
  const before = selection.$from.parent.textBetween(0, selection.$from.parentOffset, '\0', '\0');
  const match = /(?:^|\s)\/([^\s/\0]*)$/.exec(before);
  if (!match) return;
  const from = selection.from - match[1]!.length - 1;
  return { source: 'slash', query: match[1]!, from, to: selection.from,
    empty: !doc.textBetween(0, from, '\n').trim() && !doc.textBetween(selection.from, doc.content.size, '\n').trim() };
}

export function useComposerCommands({ editor, anchor, scope, cwd, hostId, disabled, commands, parse, fail }: {
  editor: RefObject<EditorView | null>; anchor: RefObject<HTMLFormElement | null>;
  scope: string; cwd?: string; hostId: string; disabled: boolean; commands: ComposerCommand[];
  parse(text: string): Fragment;
  fail(message: string): void;
}) {
  const id = useId(), surface = useRef<HTMLDivElement>(null), search = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState<MenuState>(), [selected, setSelected] = useState(0);
  const dismissed = useRef<string | undefined>(undefined);
  const [catalog, setCatalog] = useState<{ key: string; commands: ComposerCommand[]; errors: string[]; pending: number }>();
  const [revision, setRevision] = useState(0);
  const key = JSON.stringify([scope, hostId, cwd]), current = useRef(key);
  current.current = key;
  const opened = !!menu;
  useEffect(() => { setMenu(undefined); setCatalog(undefined); dismissed.current = undefined; }, [scope, hostId]);
  useEffect(() => {
    if (!opened) return;
    let active = true;
    setCatalog({ key, commands: [], errors: [], pending: 2 });
    const reads = [
      request('skills/list', { cwds: cwd ? [cwd] : [], forceReload: false }, { hostId }).then(value => {
        const data = record(value).data;
        if (!Array.isArray(data)) throw new Error('Could not load skills');
        const skills = new Map<string, ComposerSkill & { description: string }>();
        for (const entry of data.map(record)) for (const item of (Array.isArray(entry.skills) ? entry.skills : []).map(record)) {
          if (item.enabled !== false && typeof item.name === 'string' && typeof item.path === 'string') {
            skills.set(item.path, { name: item.name, path: item.path,
              description: typeof item.description === 'string' ? item.description : 'Use ' + item.name });
          }
        }
        return [...skills.values()].map(skill => ({ id: 'skill:' + skill.path, title: skill.name,
          description: skill.description, group: 'Skills', insert: skillMentionMarkup(skill) }));
      }),
      listComposerPlugins(cwd, hostId).then(plugins => plugins.map(plugin => ({ id: 'plugin:' + plugin.plugin,
        title: plugin.label, description: 'Use ' + plugin.label, group: 'Plugins', aliases: [plugin.plugin], insert: pluginMentionMarkup(plugin) }))),
    ];
    for (const read of reads) void read.then(commands => {
      if (active) setCatalog(before => before?.key === key ? { ...before, commands: [...before.commands, ...commands], pending: before.pending - 1 } : before);
    }, error => {
      if (active) setCatalog(before => before?.key === key ? { ...before, errors: [...before.errors, String(error)], pending: before.pending - 1 } : before);
    });
    return () => { active = false; };
  }, [opened, key, revision]);
  const query = menu?.query.toLocaleLowerCase().trim() ?? '';
  const items = [...commands, ...(catalog?.key === key ? catalog.commands : [])].filter(command =>
    (!command.requiresEmpty || menu?.empty) && (!query || [command.group ? '' : command.id, command.title, command.description, ...(command.aliases ?? [])]
      .some(value => value.toLocaleLowerCase().includes(query))));
  const enabled = items.filter(item => !item.disabled);
  const activeItem = enabled[Math.min(selected, Math.max(0, enabled.length - 1))];

  function close() {
    if (menu) dismissed.current = JSON.stringify(menu);
    setMenu(undefined);
  }
  function update(view: EditorView) {
    const next = disabled ? undefined : slashAtCursor(view);
    if (!next) { dismissed.current = undefined; setMenu(before => before?.source === 'slash' ? undefined : before); return; }
    if (JSON.stringify(next) === dismissed.current) return;
    setMenu(before => {
      if (JSON.stringify(before) === JSON.stringify(next)) return before;
      setSelected(0); return next;
    });
  }
  function choose(command: ComposerCommand) {
    const view = editor.current;
    if (!view || view.composing || disabled || command.disabled) return;
    const state = view.state;
    const transaction = closeHistory(state.tr);
    const slash = menu?.source === 'slash' ? slashAtCursor(view) : undefined;
    if (slash?.from != null && slash.to != null) transaction.delete(slash.from, slash.to);
    if (command.insert) transaction.replaceSelection(new Slice(parse(command.insert + ' '), 0, 0));
    close();
    view.dispatch(transaction.scrollIntoView()); view.focus();
    const selectedKey = key;
    // Close the shared popover before opening another picker or dialog.
    surface.current?.hidePopover();
    try {
      void Promise.resolve(command.run?.()).catch(error => {
        if (current.current === selectedKey) fail(error instanceof Error ? error.message : String(error));
      });
    } catch (error) { fail(error instanceof Error ? error.message : String(error)); }
  }
  function keyDown(_view: EditorView | undefined, event: KeyboardEvent) {
    if (!menu || disabled || event.isComposing || event.keyCode === 229 || editor.current?.composing ||
        event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return false;
    if (event.key === 'Escape') { close(); return true; }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      setSelected(value => enabled.length ? (value + (event.key === 'ArrowUp' ? -1 : 1) + enabled.length) % enabled.length : 0);
      return true;
    }
    if (event.key === 'Enter' || event.key === 'Tab') {
      if (activeItem) { choose(activeItem); return true; }
      // A disabled command, or a skill whose discovery is still pending, must
      // never fall through to sending the slash expression as a user message.
      if (items.length || catalog?.key !== key || catalog.pending) return true;
    }
    return false;
  }
  useLayoutEffect(() => {
    if (!menu || disabled) { surface.current?.hidePopover(); return; }
    const popup = surface.current, form = anchor.current;
    if (!popup || !form) return;
    if (!popup.matches(':popover-open')) popup.showPopover();
    function position() {
      const bounds = form!.querySelector('[data-composer-body]')?.getBoundingClientRect() ?? form!.getBoundingClientRect();
      Object.assign(popup!.style, { left: Math.max(8, bounds.left) + 'px', width: Math.min(bounds.width, innerWidth - 16) + 'px',
        bottom: Math.max(8, innerHeight - bounds.top + 4) + 'px', maxHeight: Math.max(80, Math.min(380, bounds.top - 12)) + 'px' });
    }
    position();
    if (menu.source === 'button') search.current?.focus({ preventScroll: true });
    const observer = new ResizeObserver(position); observer.observe(form);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => { observer.disconnect(); window.removeEventListener('resize', position); window.removeEventListener('scroll', position, true); };
  }, [opened, menu?.source, disabled]);
  useLayoutEffect(() => {
    if (!menu) return;
    const dom = editor.current?.dom;
    if (!dom) return;
    dom.setAttribute('aria-controls', id + '-list'); dom.setAttribute('aria-expanded', 'true'); dom.setAttribute('aria-autocomplete', 'list');
    if (activeItem) dom.setAttribute('aria-activedescendant', id + '-option-' + items.indexOf(activeItem));
    else dom.removeAttribute('aria-activedescendant');
    surface.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
    return () => { for (const attr of ['aria-controls', 'aria-expanded', 'aria-autocomplete', 'aria-activedescendant']) dom.removeAttribute(attr); };
  }, [menu, activeItem?.id]);

  return { update, keyDown, opened,
    open() {
      if (disabled) return;
      if (menu?.source === 'button') { close(); return; }
      dismissed.current = undefined; setSelected(0);
      setMenu({ source: 'button', query: '', empty: !editor.current?.state.doc.textContent.trim() });
    },
    menu: <div id={id} ref={surface} popover="auto" role="dialog" aria-label="Composer commands"
      className="yard-composer-commands rounded-3xl bg-surface text-default"
      onToggle={event => { if (event.target === event.currentTarget && event.newState === 'closed') close(); }}>
      {menu && <>
        {menu.source === 'button' && <input ref={search} type="search" aria-label="Search commands and skills"
          aria-controls={id + '-list'} aria-expanded="true" aria-autocomplete="list"
          aria-activedescendant={activeItem ? id + '-option-' + items.indexOf(activeItem) : undefined}
          placeholder="Search commands and skills" value={menu.query}
          onChange={event => { setMenu({ ...menu, query: event.currentTarget.value }); setSelected(0); }}
          onKeyDown={event => { if (keyDown(undefined, event.nativeEvent)) { event.preventDefault(); event.stopPropagation(); } }} />}
        <div id={id + '-list'} role="listbox" aria-label="Commands and skills">
          {items.map((command, index) => <button type="button" role="option" id={id + '-option-' + index}
            aria-selected={activeItem?.id === command.id} aria-label={command.title} disabled={command.disabled}
            key={command.id} tabIndex={-1} data-active={activeItem?.id === command.id}
            onPointerMove={() => { const index = enabled.indexOf(command); if (index >= 0) setSelected(index); }}
            onMouseDown={event => event.preventDefault()} onClick={() => choose(command)}>
            <span className="yard-composer-command-prefix" aria-hidden="true">{command.group === 'Add' ? '+' : command.group === 'Skills' ? '$' : '/'}</span>
            <span><strong>{command.title}</strong><small>{command.description}</small></span>
            <span className="yard-composer-command-group">{command.group ?? 'Commands'}</span>
          </button>)}
        </div>
        {!items.length && <p>No matching commands or skills</p>}
        {(catalog?.key !== key || catalog.pending > 0) && <p role="status">Loading skills and plugins…</p>}
        {!!catalog?.errors.length && <p role="alert">{catalog.errors.join(' · ')} <button type="button" onClick={() => setRevision(value => value + 1)}>Retry</button></p>}
      </>}
    </div>,
  };
}
