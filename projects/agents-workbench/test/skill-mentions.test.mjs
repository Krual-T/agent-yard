import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { matchingCommands } from '../public/command-menu.mjs';
import { actionHistoryShortcut } from '../public/action-history.mjs';
import { skillMentionAt, mentionSkills, mentionItems } from '../public/skill-mentions.mjs';
import { skillReference } from '../public/skills.mjs';

const sources = await Promise.all(['skills', 'composer-history', 'skill-mentions'].map(async name =>
  (await readFile(new URL(`../public/${name}.mjs`, import.meta.url), 'utf8'))
    .replace(/^import .*;\n/gm, '').replaceAll('export function ', 'function ')));
const tick = () => new Promise(resolve => setImmediate(resolve));
const skill = (name, overrides = {}) => ({ name, path: `/skills/${name}/SKILL.md`, scope: 'user', enabled: true,
  description: `Description for ${name}`, ...overrides });
const data = (...skills) => [{ cwd: '/workspace', skills, errors: [] }];

class DomEvent {
  constructor(type, options = {}) { this.type = type; Object.assign(this, options); }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this.propagationStopped = true; }
}
class Element {
  constructor(document) {
    this.ownerDocument = document; this.children = []; this.attributes = new Map(); this.listeners = new Map();
    this.value = ''; this.selectionStart = this.selectionEnd = 0; this.scrollTop = 0;
    this.style = { setProperty(name, value) { this[name] = value; } };
  }
  set textContent(value) { this.replaceChildren(); this.text = String(value); }
  get textContent() { return this.text || this.children.map(child => child.textContent).join(''); }
  append(...children) { for (const child of children) { child.parentElement = this; this.children.push(child); } }
  replaceChildren(...children) { this.children = []; this.text = ''; this.append(...children); }
  contains(element) { return this === element || this.children.some(child => child.contains(element)); }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); }
  addEventListener(name, handler) { if (!this.listeners.has(name)) this.listeners.set(name, []); this.listeners.get(name).push(handler); }
  dispatchEvent(event) { event.target ||= this; for (const handler of this.listeners.get(event.type) || []) handler(event); return !event.defaultPrevented; }
  fire(name, options) { const event = new DomEvent(name, options); this.dispatchEvent(event); return event; }
  focus() { this.ownerDocument.activeElement = this; }
  scrollIntoView() { this.scrolled = true; }
  getBoundingClientRect() { return this.ownerDocument.box; }
  setSelectionRange(start, end) { this.selectionStart = start; this.selectionEnd = end; }
  setRangeText(text, start, end) { this.value = this.value.slice(0, start) + text + this.value.slice(end); this.setSelectionRange(start + text.length, start + text.length); }
}
function harness() {
  const elements = new Map(), listeners = new Map(), requests = [], frames = new Map(), windowListeners = new Map();
  let nextFrame = 0;
  const document = { createElement: () => new Element(document), activeElement: null,
    box: { top: 600, left: 0, right: 400, width: 400 },
    addEventListener(name, handler) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(handler); },
    fire(name, options) { const event = new DomEvent(name, options); for (const handler of listeners.get(name) || []) handler(event); },
  };
  const $ = id => { if (!elements.has(id)) { const element = document.createElement(); element.id = id; elements.set(id, element); } return elements.get(id); };
  $('skill-mention-picker').append(...['results', 'state', 'error', 'retry', 'close'].map(name => $(`skill-mention-${name}`)));
  $('composer-with-files').append($('skill-mention-picker'));
  $('skill-mention-picker').hidden = true;
  const current = { key: 'thread-a', cwd: '/workspace', generation: 1, supported: true, connected: true, loading: false };
  let clock = 0, picker;
  const sandbox = { document, window: { innerHeight: 900, addEventListener: (name, handler) => windowListeners.set(name, handler) },
    requestAnimationFrame(callback) { frames.set(++nextFrame, callback); return nextFrame; }, cancelAnimationFrame: id => frames.delete(id),
    InputEvent: DomEvent, URLSearchParams, AbortController, matchingCommands, actionHistoryShortcut,
    Date: class extends Date { static now() { return clock; } } };
  vm.createContext(sandbox);
  vm.runInContext(sources.join('\n') + '\nthis.createSkillMentions = createSkillMentions; this.createComposerHistory = createComposerHistory;', sandbox);
  const h = { $, current, document, requests, changes: 0, opens: 0 };
  // Match app.mjs: composer history refreshes controls before the picker sees input.
  h.history = sandbox.createComposerHistory({ input: $('prompt'), scope: () => current.key, appHistory: () => null,
    onChange: () => { h.changes++; picker?.syncContext(); } });
  picker = h.picker = sandbox.createSkillMentions({ $, context: () => current, onOpen: () => h.opens++,
    api: (path, options) => new Promise((resolve, reject) => requests.push({ path, ...options, resolve, reject })) });
  h.input = (value, start = value.length, end = start) => {
    const input = $('prompt'); input.focus(); input.fire('beforeinput', { inputType: 'insertText', cancelable: true });
    input.value = value; input.setSelectionRange(start, end); input.fire('input', { inputType: 'insertText' });
  };
  h.rows = () => $('skill-mention-results').children;
  h.resolve = async (value, index = requests.length - 1) => { requests[index].resolve({ data: value }); await tick(); };
  h.key = (key, options = {}) => {
    const event = new DomEvent('keydown', { key, target: $('prompt'), ...options });
    event.handled = picker.handleKeydown(event) || h.history.handleKeydown(event); return event;
  };
  h.click = element => { const event = element.fire('click'); if (!event.propagationStopped) document.fire('click', { target: element }); };
  h.cursor = (start, end = start) => { $('prompt').setSelectionRange(start, end); document.fire('selectionchange'); };
  h.advance = time => { clock += time; };
  h.resize = height => { sandbox.window.innerHeight = height; windowListeners.get('resize')(); };
  h.frame = sandbox.requestAnimationFrame;
  h.flushFrame = () => { const pending = [...frames.values()]; frames.clear(); pending.forEach(callback => callback()); };
  return h;
}

test('skill triggers require a collapsed caret and a separate dollar token', () => {
  for (const value of ['price$1', '$one$two', 'hello', '$a b', '[$skill](/path)', '$`code', '$<tag']) assert.equal(skillMentionAt(value, value.length), null);
  assert.equal(skillMentionAt('$skill', 0, 6), null);
  assert.deepEqual(skillMentionAt('Use\n$img later', 8), { start: 4, end: 8, query: 'img' });
  assert.deepEqual(skillMentionAt('$', 1), { start: 0, end: 1, query: '' });
  assert.deepEqual(skillMentionAt('用 $技能', 5), { start: 2, end: 5, query: '技能' });
});

test('composer discovery deduplicates by path and retains enabled plugins and same-name skills', () => {
  const a = skill('same', { path: '/repo/skills/same/SKILL.md', scope: 'repo' });
  const b = skill('same'), plugin = skill('plugin:draw', { pluginId: 'paint', path: '/plugins/paint/skills/draw/SKILL.md' });
  const input = [{ cwd: '/repo', skills: [a, skill('disabled', { enabled: false }), b, plugin] },
    { cwd: '/parent', skills: [{ ...a, enabled: false }] }];
  const output = mentionSkills(input);
  assert.equal(output.length, 3); assert.equal(output.find(item => item.path === a.path).cwd, '/repo');
  assert.equal(output.filter(item => item.name === 'same').length, 2);
  assert.deepEqual(mentionSkills(input, 'draw').map(item => item.path), [plugin.path]);
  assert.deepEqual(mentionSkills(input, '/plugins/paint/').map(item => item.path), [plugin.path]);
  assert.deepEqual(mentionSkills(input, 'paint'), []);
  assert.deepEqual(mentionSkills(input, 'missing'), []);
});

test('typing while discovery is pending keeps one read and filters its result using the latest query', async () => {
  const h = harness(); h.input('$'); h.input('$i'); h.input('$image');
  assert.equal(h.requests.length, 1); assert.equal(h.requests[0].signal.aborted, false);
  const url = new URL(h.requests[0].path, 'http://fixture'); assert.equal(url.searchParams.get('cwd'), '/workspace');
  await h.resolve(data(skill('imagegen'), skill('writing')));
  assert.equal(h.rows().length, 1); assert.match(h.rows()[0].textContent, /Imagegen/);
  const row = h.rows()[0]; h.document.fire('selectionchange'); h.$('prompt').fire('keyup'); h.picker.syncContext();
  assert.equal(h.rows()[0], row); // A pending click keeps the same target.
  assert.equal(h.$('prompt').getAttribute('aria-activedescendant'), row.id);
});

test('a caret move before selectionchange cannot strand the shared directory read in loading', async () => {
  const h = harness(), value = '$alpha $beta'; h.input(value, '$alpha'.length);
  h.$('prompt').setSelectionRange(value.length, value.length);
  await h.resolve(data(skill('alpha'), skill('beta'))); h.document.fire('selectionchange');
  assert.equal(h.rows().length, 1); assert.match(h.rows()[0].textContent, /Beta/);
  h.key('Enter'); assert.equal(h.$('prompt').value, '$alpha ' + skillReference(skill('beta')) + ' ');
});

test('selection replaces only the current token, retains focus and supports composer undo/redo', async () => {
  const h = harness(), original = 'Please $im and keep the rest'; h.input(original, 'Please $im'.length);
  await h.resolve(data(skill('imagegen'))); const event = h.key('Enter');
  const expected = `Please ${skillReference(skill('imagegen'))}  and keep the rest`;
  assert.equal(event.handled, true); assert.equal(event.defaultPrevented, true); assert.equal(h.$('prompt').value, expected);
  assert.equal(h.$('prompt').selectionStart, expected.indexOf(' and keep'));
  assert.equal(h.$('skill-mention-picker').hidden, true); assert.equal(h.document.activeElement, h.$('prompt'));
  h.key('z', { ctrlKey: true }); assert.equal(h.$('prompt').value, original);
  h.key('z', { ctrlKey: true, shiftKey: true }); assert.equal(h.$('prompt').value, expected);
});

test('arrow keys, Tab and pointer selection work without submitting the composer', async () => {
  const h = harness(); h.input('$'); assert.equal(h.key('Enter').handled, true);
  await h.resolve(data(skill('alpha'), skill('beta'), skill('gamma')));
  h.key('ArrowUp'); assert.equal(h.rows()[2].getAttribute('aria-selected'), 'true');
  h.key('ArrowDown'); h.key('ArrowDown'); assert.equal(h.rows()[1].getAttribute('aria-selected'), 'true');
  assert.equal(h.key('Tab').handled, true); assert.equal(h.$('prompt').value, skillReference(skill('beta')) + ' ');
  h.input('$'); h.rows()[2].fire('pointermove'); h.click(h.rows()[2]);
  assert.equal(h.$('prompt').value, skillReference(skill('gamma')) + ' ');
});

test('IME composition and modified Enter cannot select or submit', async () => {
  const h = harness(); h.input('$'); await h.resolve(data(skill('imagegen')));
  assert.equal(h.key('Enter', { ctrlKey: true }).handled, true); assert.equal(h.$('prompt').value, '$');
  assert.equal(h.key('Enter', { isComposing: true }).handled, false);
  assert.equal(h.key('Enter', { keyCode: 229 }).handled, false);
  h.$('prompt').fire('compositionstart'); assert.equal(h.$('skill-mention-picker').hidden, true);
  h.input('$图'); assert.equal(h.requests.length, 1); assert.equal(h.$('skill-mention-picker').hidden, true);
  assert.equal(h.key('Enter').handled, false); h.$('prompt').fire('compositionend');
  assert.equal(h.$('skill-mention-picker').hidden, false); assert.equal(h.rows().length, 0);
  assert.equal(h.key('Enter').handled, true); assert.equal(h.$('prompt').value, '$图');
});

test('escape and close dismiss the same query until the text or caret changes', async () => {
  const h = harness(); h.input('$'); await h.resolve(data(skill('alpha')));
  assert.equal(h.key('Escape').handled, true); h.$('prompt').fire('keyup'); h.document.fire('selectionchange');
  assert.equal(h.$('skill-mention-picker').hidden, true); h.input('$a'); assert.equal(h.$('skill-mention-picker').hidden, false);
  h.click(h.$('skill-mention-close')); h.$('prompt').fire('click'); assert.equal(h.$('skill-mention-picker').hidden, true);
  h.input('normal'); h.input('$a'); assert.equal(h.$('skill-mention-picker').hidden, false);
});

test('outside click and a selected range close discovery, and stale rows cannot insert', async () => {
  const h = harness(); h.input('$'); await h.resolve(data(skill('alpha'))); const row = h.rows()[0];
  h.document.fire('click', { target: h.$('outside') }); h.click(row); assert.equal(h.$('prompt').value, '$');
  h.input('$a'); h.cursor(0, 2); assert.equal(h.$('skill-mention-picker').hidden, true);
});

test('read failure and partial results retain a retry and never cache an incomplete list', async () => {
  const h = harness(); h.input('$'); h.requests[0].reject(new Error('offline')); await tick();
  assert.match(h.$('skill-mention-error').textContent, /offline/); assert.equal(h.$('skill-mention-retry').hidden, false);
  assert.equal(h.key('Enter').handled, true); h.click(h.$('skill-mention-retry'));
  assert.equal(new URL(h.requests.at(-1).path, 'http://fixture').searchParams.get('forceReload'), '1');
  await h.resolve([{ cwd: '/workspace', skills: [skill('alpha')], errors: [{ message: 'parse failed' }] }]);
  assert.equal(h.rows().length, 1); assert.match(h.$('skill-mention-error').textContent, /parse failed/);
  h.picker.close(); h.$('prompt').fire('click'); assert.equal(h.requests.length, 3);
  await h.resolve(data(skill('beta'))); assert.equal(h.$('skill-mention-error').hidden, true);
});

test('a complete list is cached for five minutes per directory and connection generation', async () => {
  const h = harness(); h.input('$'); await h.resolve(data(skill('alpha')));
  h.picker.close(); h.current.key = 'thread-b'; h.$('prompt').fire('click'); assert.equal(h.requests.length, 1);
  h.picker.close(); h.advance(5 * 60_000); h.$('prompt').fire('click'); assert.equal(h.requests.length, 2);
  await h.resolve(data(skill('beta'))); h.current.cwd = '/other'; h.picker.syncContext(); h.$('prompt').fire('click');
  assert.equal(new URL(h.requests.at(-1).path, 'http://fixture').searchParams.get('cwd'), '/other');
  await h.resolve(data(skill('other'))); h.current.generation++; h.picker.syncContext(); h.$('prompt').fire('click');
  assert.equal(h.requests.length, 4);
});

test('switching conversations, losing connection or capability cancels requests and ignores late responses', async () => {
  for (const change of [value => value.key = 'thread-b', value => value.cwd = '/other', value => value.generation++,
    value => value.connected = false, value => value.supported = false, value => value.loading = true]) {
    const h = harness(); h.input('$'); change(h.current); h.picker.syncContext();
    assert.equal(h.requests[0].signal.aborted, true); await h.resolve(data(skill('late')));
    assert.equal(h.$('skill-mention-picker').hidden, true); assert.equal(h.rows().length, 0);
    assert.equal(h.$('prompt').value, '$');
  }
});

test('skill change notifications discard cached and in-flight results', async () => {
  const h = harness(); h.input('$'); h.picker.invalidate(); assert.equal(h.requests[0].signal.aborted, true);
  await h.resolve(data(skill('old')), 0); assert.equal(h.rows().length, 0);
  await h.resolve(data(skill('fresh')), 1); assert.match(h.rows()[0].textContent, /Fresh/);
  h.picker.close(); h.picker.invalidate(); h.$('prompt').fire('click'); assert.equal(h.requests.length, 3);
});

test('cancelled replacement leaves the draft intact, and closing never clears another picker ARIA', async () => {
  const h = harness(); h.input('$'); await h.resolve(data(skill('alpha')));
  h.$('prompt').addEventListener('beforeinput', event => { if (event.inputType === 'insertReplacementText') event.preventDefault(); });
  h.key('Enter'); assert.equal(h.$('prompt').value, '$'); assert.equal(h.$('skill-mention-picker').hidden, false);
  h.$('prompt').setAttribute('aria-controls', 'file-reference-results'); h.$('prompt').setAttribute('aria-expanded', 'true');
  h.$('prompt').setAttribute('aria-activedescendant', 'file-row'); h.picker.close();
  assert.equal(h.$('prompt').getAttribute('aria-expanded'), 'true'); assert.equal(h.$('prompt').getAttribute('aria-activedescendant'), 'file-row');
});

test('viewport resizing positions suggestions after the shared shell has committed its new geometry', async () => {
  const h = harness(); h.input('$'); await h.resolve(data(skill('alpha')));
  h.resize(380);
  // followVisualViewport's later listener commits layout in the same next frame.
  h.frame(() => { h.document.box.top = 120; }); h.flushFrame(); h.flushFrame();
  assert.equal(h.$('skill-mention-picker').style['--skill-picker-bottom'], '268px');
  assert.equal(h.$('skill-mention-picker').style['--skill-picker-height'], '100px');
  h.resize(844); h.picker.close(); h.flushFrame(); h.flushFrame();
  assert.equal(h.$('skill-mention-picker').hidden, true);
});

const app = (id, overrides = {}) => ({ id, name: id, isAccessible: true, isEnabled: true, description: `Use ${id}`, ...overrides });

test('skills and enabled callable apps share discovery while keeping distinct references', () => {
  const items = mentionItems(data(skill('calendar')), [app('calendar'), app('disabled', { isEnabled: false }),
    app('unlinked', { isAccessible: false }), app('calendar')]);
  assert.equal(items.length, 2); assert.deepEqual(items.map(item => item.kind), ['skill', 'app']);
  assert.equal(items[1].path, 'app://calendar');
  assert.equal(mentionItems([], [app('id', { name: 'Google Calendar' })])[0].name, 'google-calendar');
  assert.equal(mentionItems([], [app('id', { name: '飞书' })])[0].name, 'app');
  assert.equal(mentionItems([], [app('id', { name: 'Google Calendar' })], 'gcal').length, 1);
});

test('an application can be selected while skills are still loading, then undone and redone', async () => {
  const h = harness(); h.current.appsSupported = true; h.input('Use $cal', 8);
  assert.equal(h.requests[1].path, '/api/apps');
  await h.resolve([app('calendar-id', { name: 'Calendar' })], 1);
  assert.equal(h.rows()[0].getAttribute('data-mention-kind'), 'app');
  assert.equal(h.key('Enter').handled, true); assert.equal(h.$('prompt').value, 'Use [$calendar](app://calendar-id) ');
  assert.equal(h.requests[0].signal.aborted, true); assert.equal(h.document.activeElement, h.$('prompt'));
  h.key('z', { ctrlKey: true }); assert.equal(h.$('prompt').value, 'Use $cal');
  h.key('z', { ctrlKey: true, shiftKey: true }); assert.equal(h.$('prompt').value, 'Use [$calendar](app://calendar-id) ');
  await h.resolve(data(skill('late')), 0); assert.equal(h.$('skill-mention-picker').hidden, true);
});

test('either source can fail without blocking the other, and retry forces both native refreshes', async () => {
  const h = harness(); h.current.appsSupported = true; h.input('$');
  await h.resolve(data(skill('writing')), 0); h.requests[1].reject(new Error('Apps temporarily unavailable')); await tick();
  assert.match(h.$('skill-mention-error').textContent, /应用读取失败/); assert.equal(h.rows().length, 1);
  h.click(h.$('skill-mention-retry'));
  assert.equal(new URL(h.requests[2].path, 'http://fixture').searchParams.get('forceReload'), '1');
  assert.equal(h.requests[3].path, '/api/apps?forceRefetch=1');
  h.requests[2].reject(new Error('Skill scan failed')); await h.resolve([app('calendar')], 3);
  assert.equal(h.rows().length, 1); assert.match(h.$('skill-mention-error').textContent, /技能读取失败/);
  h.key('Tab'); assert.equal(h.$('prompt').value, '[$calendar](app://calendar) ');
});

test('app changes refresh only app discovery and ignore its old in-flight snapshot', async () => {
  const h = harness(); h.current.appsSupported = true; h.input('$'); await h.resolve(data(skill('writing')), 0);
  h.picker.invalidate('apps'); assert.equal(h.requests[1].signal.aborted, true);
  assert.equal(h.requests.length, 3); assert.equal(h.requests[2].path, '/api/apps');
  await h.resolve([app('old')], 1); assert.equal(h.rows().length, 1);
  await h.resolve([app('fresh')], 2); assert.equal(h.rows().length, 2); assert.match(h.rows()[1].textContent, /fresh/);
  h.picker.close(); h.current.cwd = '/other'; h.$('prompt').fire('click');
  assert.equal(h.requests.length, 4); assert.match(h.requests[3].path, /cwd=%2Fother/);
  assert.equal(h.rows()[0].getAttribute('data-mention-kind'), 'app');
});

test('app-only discovery and empty results preserve the same keyboard dismissal', async () => {
  const h = harness(); h.current.supported = false; h.current.appsSupported = true; h.input('$');
  assert.equal(h.requests.length, 1); assert.equal(h.requests[0].path, '/api/apps');
  await h.resolve([]); assert.match(h.$('skill-mention-state').textContent, /没有找到/);
  assert.equal(h.key('Enter').handled, true); h.key('Escape'); assert.equal(h.$('prompt').value, '$');
  assert.equal(h.$('skill-mention-picker').hidden, true);
});

test('the second discovery response keeps existing pointer targets and the highlighted path', async () => {
  const h = harness(); h.current.appsSupported = true; h.input('$'); await h.resolve(data(skill('writing')), 0);
  const row = h.rows()[0]; row.fire('mousedown');
  await h.resolve([app('calendar')], 1);
  assert.equal(h.rows()[0], row); assert.equal(row.getAttribute('aria-selected'), 'true');
  h.click(row); assert.equal(h.$('prompt').value, skillReference(skill('writing')) + ' ');
});
