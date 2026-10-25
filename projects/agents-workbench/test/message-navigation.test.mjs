import test from 'node:test';
import assert from 'node:assert/strict';
import { createMessageNavigation } from '../public/message-navigation.mjs';
import { createThreadState, mergeSnapshot, mergeItemsPage } from '../public/state.mjs';

const settle = async () => { await new Promise(resolve => setImmediate(resolve)); };
function deferred() {
  let resolve, reject;
  const promise = new Promise((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
}
const user = (id, text = id) => ({ id, type: 'userMessage', content: [{ type: 'text', text }] });
const turn = (id, ...items) => ({ id, status: 'completed', items, itemsNextCursor: null });
const entry = (turnId, descendingOffset = 0) => ({ turnId, pageBackwardsCursor: `page:${turnId}`, descendingOffset });
const rect = (left = 0, top = 0, width = 800, height = 500) => ({ left, top, width, height, right: left + width, bottom: top + height });

// The navigation module uses native elements and observers. This harness supplies
// geometry, events and HTTP receipts; the assertions exercise the public API.
function harness(t, { turns = [], index, complete = true, historyComplete = false, reduced = false, respond, renderPreview } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const calls = [], scrolls = [], reveals = [], notices = [], events = [], frames = new Map(), idle = new Map(), observers = [], hitPoints = [];
  let nextFrame = 0, nextIdle = 0;
  class Events {
    listeners = new Map();
    addEventListener(type, listener) {
      if (!this.listeners.has(type)) this.listeners.set(type, new Set());
      this.listeners.get(type).add(listener);
    }
    removeEventListener(type, listener) { this.listeners.get(type)?.delete(listener); }
    fire(type, properties = {}) {
      const event = { type, target: this, defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; }, ...properties };
      let current = this;
      while (current) {
        for (const listener of [...(current.listeners?.get(type) || [])]) listener(event);
        current = current.parentElement;
      }
      return event;
    }
  }
  class Element extends Events {
    constructor(tag) {
      super(); this.tagName = tag.toUpperCase(); this.children = []; this.dataset = {}; this.attributes = new Map();
      this.className = ''; this.hidden = false; this.parentElement = null; this.ownerDocument = doc;
      this.properties = new Map(); this.style = { setProperty: (name, value) => this.properties.set(name, value),
        getPropertyValue: name => this.properties.get(name) };
      this.classList = {
        contains: name => this.className.split(/\s+/).includes(name),
        add: (...names) => { this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), ...names])].join(' '); },
        remove: (...names) => { this.className = this.className.split(/\s+/).filter(name => !names.includes(name)).join(' '); },
        toggle: (name, value) => { if (value ?? !this.classList.contains(name)) this.classList.add(name); else this.classList.remove(name); },
      };
      this.captured = new Set(); this.scrollTop = this.scrollLeft = this.clientTop = 0;
      this.offsetWidth = 800; this.offsetHeight = 500;
    }
    set textContent(value) { this._text = value; this.replaceChildren(); }
    get textContent() { return (this._text || '') + this.children.map(child => child.textContent).join(''); }
    get firstElementChild() { return this.children[0] || null; }
    get lastElementChild() { return this.children.at(-1) || null; }
    append(...children) { for (const child of children) this.insertBefore(child, null); }
    insertBefore(child, before) {
      if (child === before) return;
      child.remove(); const position = before ? this.children.indexOf(before) : this.children.length;
      this.children.splice(position, 0, child); child.parentElement = this;
    }
    remove() {
      if (this.parentElement) this.parentElement.children = this.parentElement.children.filter(child => child !== this);
      this.parentElement = null;
    }
    replaceChildren(...children) { for (const child of [...this.children]) child.remove(); this.append(...children); }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    removeAttribute(name) { this.attributes.delete(name); }
    getAttribute(name) {
      if (name.startsWith('data-')) return this.dataset[name.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())] ?? null;
      return this.attributes.get(name) ?? null;
    }
    matches(selector) {
      return selector.split(',').some(part => {
        part = part.trim();
        if (part === ':focus-visible') return this.focusVisible === true;
        if (part.startsWith('.')) return this.classList.contains(part.slice(1));
        const attribute = /^(?:([\w-]+))?\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(part);
        if (attribute) return (!attribute[1] || this.tagName.toLowerCase() === attribute[1])
          && this.getAttribute(attribute[2]) !== null && (attribute[3] === undefined || this.getAttribute(attribute[2]) === attribute[3]);
        return this.tagName.toLowerCase() === part;
      });
    }
    closest(selector) { let current = this; while (current) { if (current.matches(selector)) return current; current = current.parentElement; } return null; }
    querySelectorAll(selector) {
      const found = [];
      for (const child of this.children) { if (child.matches(selector)) found.push(child); found.push(...child.querySelectorAll(selector)); }
      return found;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    contains(node) { while (node) { if (node === this) return true; node = node.parentElement; } return false; }
    getBoundingClientRect() {
      if (this.geometry) return this.geometry;
      if (this.classList.contains('message-navigation-item')) return rect(16, 100 + h.buttons().indexOf(this) * 10, 36, 10);
      if (this.classList.contains('message-navigation-list')) return rect(16, 100, 36, 400);
      if (this.classList.contains('message-navigation-preview')) return rect(52, 100, 320, 80);
      return rect();
    }
    scrollIntoView(options) {
      const item = this.closest('[data-item-id]'), parent = this.closest('[data-turn-id]');
      const value = { turnId: parent?.dataset.turnId, itemId: item?.dataset.itemId, node: this, ...options };
      scrolls.push(value); events.push({ type: 'scroll', itemId: value.itemId });
      h.shell.scrollTop = 442;
    }
    scrollTo(options) {
      // Tests control geometry and scroll progress, including delayed smooth scrolling.
      scrolls.push({ container: this, ...options }); events.push({ type: 'scroll' });
      if (options.left != null) this.scrollLeft = options.left;
    }
    setPointerCapture(id) { this.captured.add(id); }
    hasPointerCapture(id) { return this.captured.has(id); }
    releasePointerCapture(id) { this.captured.delete(id); }
  }
  class Observer {
    constructor(callback, options) { this.callback = callback; this.options = options; this.targets = new Set(); observers.push(this); }
    observe(node) { this.targets.add(node); }
    unobserve(node) { this.targets.delete(node); }
    disconnect() { this.targets.clear(); this.disconnected = true; }
    emit(entries) { this.callback(entries); }
  }
  const doc = new Events(), win = new Events(), media = new Events(); media.matches = reduced;
  Object.assign(win, { innerHeight: 900, innerWidth: 1200, matchMedia: () => media,
    requestAnimationFrame: callback => { const id = ++nextFrame; frames.set(id, callback); return id; },
    cancelAnimationFrame: id => frames.delete(id),
    requestIdleCallback: callback => { const id = ++nextIdle; idle.set(id, callback); return id; },
    cancelIdleCallback: id => idle.delete(id), IntersectionObserver: Observer, ResizeObserver: Observer, MutationObserver: Observer });
  doc.defaultView = win; doc.createElement = tag => new Element(tag);
  doc.elementFromPoint = (x, y) => { hitPoints.push({ x, y }); return h.hit; };
  const shell = new Element('main'), mount = new Element('div'), scroll = new Element('section'), content = new Element('div');
  shell.className = 'shell'; shell.append(mount);
  scroll.className = 'conversation-scroll'; scroll.geometry = rect(); content.geometry = rect(64, 0, 672, 1500);
  mount.append(scroll); scroll.append(content);
  const state = createThreadState('thread'); mergeSnapshot(state, { turns });
  const context = { threadId: 'thread', generation: 1, connected: true, enabled: true, turns: state.turns, order: state.order, historyComplete };
  const h = { calls, scrolls, reveals, notices, events, frames, idle, observers, hitPoints, context, state, shell, mount, scroll, content, doc, win, media,
    respond: respond || (async path => path.endsWith('/navigation') ? { items: index ?? context.order.map(entry), complete, nextCursor: complete ? null : 'more' }
      : { turnCursor: 'turn-cursor', previews: [] }),
    reveal: async item => { h.attach(item.turnId, item.itemId, 600); return true; },
    buttons: () => mount.querySelectorAll('.message-navigation-item'),
    nav: () => mount.querySelector('.message-navigation'), tooltip: () => mount.querySelector('.message-navigation-preview'),
    feedback: () => mount.querySelector('.message-navigation-feedback'),
    runFrames() { const pending = [...frames.values()]; frames.clear(); for (const callback of pending) callback(); },
    runIdle() { const pending = [...idle.values()]; idle.clear(); for (const callback of pending) callback(); h.runFrames(); },
    attach(turnId, itemId, top = 0) {
      let wrapper = content.querySelectorAll('[data-turn-id]').find(node => node.dataset.turnId === turnId);
      if (!wrapper) { wrapper = new Element('section'); wrapper.dataset.turnId = turnId; wrapper.geometry = rect(64, top, 672, 120); content.append(wrapper); }
      const article = new Element('article'); article.dataset.itemId = itemId; article.className = 'message user'; article.geometry = rect(64, top, 672, 80);
      const bubble = new Element('div'); bubble.className = 'message-user-content'; bubble.geometry = article.geometry;
      article.append(bubble); wrapper.append(article); return article;
    },
    key(key, options = {}) { return doc.fire('keydown', { key, altKey: true, ...options }); },
    async ready() { await settle(); h.runIdle(); await settle(); h.runFrames(); },
    async tick(ms) { t.mock.timers.tick(ms); await settle(); h.runFrames(); },
  };
  const navigation = createMessageNavigation({ scroll, content, mount, getContext: () => context,
    api: (path, options) => { calls.push({ path, ...options }); return h.respond(path, options); },
    onReveal: item => { reveals.push(item); events.push({ type: 'reveal', itemId: item.itemId }); return h.reveal(item); },
    onHoldViewport: () => events.push({ type: 'hold' }), renderPreview, showNotice: message => notices.push(message) });
  h.navigation = navigation; t.after(() => navigation.destroy());
  return h;
}

test('complete index covers unloaded history and preserves every loaded steering message', async t => {
  const h = harness(t, { turns: [turn('tail', user('first'), user('steer'))],
    index: [...Array.from({ length: 6 }, (_, n) => entry(`old-${n}`, n)), entry('tail')], complete: true });
  await h.ready();
  assert.equal(h.nav().hidden, false);
  assert.equal(h.buttons().length, 8, 'six history placeholders plus two distinct users in the live tail');
  assert.equal(h.buttons()[6].dataset.navigationId, 'tail:0:user');
  assert.equal(h.buttons()[7].dataset.navigationId, 'tail:steer');
  for (let i = 0; i < 5; i++) h.navigation.update();
  await settle(); assert.equal(h.calls.length, 1, 'rendering reuses the completed background index');
  h.content.geometry.left = 47; h.navigation.update(); h.runFrames(); assert.equal(h.nav().hidden, true);
  h.content.geometry.left = 96; h.scroll.geometry.width = 1600; h.navigation.update(); h.runFrames();
  assert.equal(h.nav().hidden, false, 'gutter is normalized by the scroll transform scale');
  h.content.geometry.left = 95; h.navigation.update(); h.runFrames(); assert.equal(h.nav().hidden, true);
});

test('history placeholders prefetch at 150ms, preview at 250ms, and retain raw item identities', async t => {
  const id = 'raw:turn:one', first = 'raw:user:one', second = 'raw:user:two';
  const prompt = '<img src=x onerror=alert(1)> ' + '😀'.repeat(250), response = '[link](javascript:alert(1)) ' + '🧭'.repeat(250);
  const h = harness(t, { index: [entry(id, 7), entry('b'), entry('c'), entry('d')], respond: async path => path.endsWith('/navigation')
    ? { items: [entry(id, 7), entry('b'), entry('c'), entry('d')], complete: true }
    : { turnCursor: 'exact-turn-cursor', previews: [{ itemId: first, prompt, response, attachments: [
      { type: 'image', name: '<script>image</script>' }, { type: 'file', name: 'file' }, { type: 'file', name: 'third' },
    ] }, { itemId: second, prompt: 'steering', response: 'answer' }] } });
  await h.ready(); const button = h.buttons()[0], stableId = button.dataset.navigationId;
  button.fire('pointerenter'); await h.tick(149); assert.equal(h.calls.length, 1); assert.equal(h.tooltip().hidden, true);
  await h.tick(1); assert.equal(h.calls.length, 2); assert.equal(h.tooltip().hidden, true);
  assert.equal(h.buttons().length, 5); assert.equal(h.buttons()[0], button); assert.equal(button.dataset.navigationId, stableId);
  await h.tick(100); assert.equal(h.tooltip().hidden, false);
  const shownPrompt = h.tooltip().querySelector('.message-navigation-preview-prompt').textContent;
  const shownResponse = h.tooltip().querySelector('.message-navigation-preview-response').textContent;
  assert.equal(Array.from(shownPrompt).length, 240); assert.equal(Array.from(shownResponse).length, 240);
  assert.equal(Array.from(shownPrompt).at(-1), '😀'); assert.equal(Array.from(shownResponse).at(-1), '🧭');
  assert.equal(h.tooltip().querySelectorAll('img').length, 0); assert.equal(h.tooltip().querySelectorAll('a').length, 0);
  assert.match(h.tooltip().textContent, /<script>image<\/script>/); assert.match(h.tooltip().textContent, /\+1/);
  h.attach('other-turn', first, 100);
  button.fire('click'); await settle(); h.runFrames();
  assert.deepEqual(h.reveals[0], { turnId: id, itemId: first, turnCursor: 'exact-turn-cursor',
    pageBackwardsCursor: `page:${id}`, descendingOffset: 7, id: stableId });
  assert.equal(h.scrolls.at(-1).container, h.scroll); assert.equal(h.scrolls.at(-1).top, 600); assert.equal(h.scrolls.at(-1).behavior, 'instant');
  h.buttons()[1].fire('click'); await settle();
  assert.equal(h.reveals.at(-1).itemId, second, 'the second user in one turn is not collapsed into its first user');
  assert.equal(h.calls.length, 2, 'all messages in one preview share the same request');
  assert.deepEqual(h.events.slice(0, 3).map(event => event.type), ['hold', 'reveal', 'scroll']);
});

test('preview failure can retry on a later hover without a request loop', async t => {
  let previews = 0;
  const h = harness(t, { index: ['a', 'b', 'c', 'd'].map(entry), respond: async path => {
    if (path.endsWith('/navigation')) return { items: ['a', 'b', 'c', 'd'].map(entry), complete: true };
    if (++previews === 1) throw new Error('temporary');
    return { turnCursor: 'cursor', previews: [{ itemId: 'user-a', prompt: 'retried', response: 'answer' }] };
  } });
  await h.ready(); const button = h.buttons()[0]; button.fire('pointerenter'); await h.tick(250);
  assert.match(h.tooltip().textContent, /重试/);
  h.navigation.update(); h.navigation.update(); await settle(); assert.equal(previews, 1);
  button.fire('pointerleave'); button.fire('pointerenter'); await h.tick(250);
  assert.equal(previews, 2); assert.match(h.tooltip().textContent, /retried/);
});

test('Alt navigation works with a hidden incomplete rail and a composer draft, with independent modal gating', async t => {
  const h = harness(t, { turns: [turn('a', user('ua')), turn('b', user('ub')), turn('c', user('uc'))], complete: false });
  h.attach('a', 'ua', -160); h.attach('b', 'ub', 0); h.attach('c', 'uc', 260);
  await h.ready(); assert.equal(h.nav().hidden, true);
  const draft = h.doc.createElement('textarea'); draft.value = 'keep this draft';
  const event = h.key('ArrowUp', { target: draft }); await settle();
  assert.equal(event.defaultPrevented, true); assert.equal(h.scrolls.at(-1).top, -160);
  assert.equal(draft.value, 'keep this draft');
  assert.equal(h.content.querySelectorAll('.message-navigation-flash').length, 0, 'Alt navigation has no flash');
  assert.deepEqual(h.events.slice(0, 2).map(event => event.type), ['hold', 'scroll']);
  const before = h.scrolls.length;
  for (const options of [{ shiftKey: true }, { ctrlKey: true }, { metaKey: true }, { defaultPrevented: true }]) h.key('ArrowDown', options);
  const another = h.doc.createElement('section'); another.className = 'thread-scroll-container';
  const nested = h.doc.createElement('input'); another.append(nested); h.key('ArrowDown', { target: nested });
  h.context.enabled = false; h.navigation.update(); h.key('ArrowDown');
  await settle(); assert.equal(h.scrolls.length, before);
  h.context.enabled = true; h.navigation.update(); const next = h.key('ArrowDown', { target: draft }); await settle();
  assert.equal(next.defaultPrevented, true); assert.equal(h.scrolls.at(-1).top, 260);
});

test('click, Alt navigation and its delayed correction scroll only the conversation container', async t => {
  const h = harness(t, { turns: ['a', 'b', 'c', 'd'].map(id => turn(id, user(`u${id}`))) });
  h.shell.style.overflow = 'hidden';
  h.scroll.geometry = rect(20, 100, 1600, 1000); h.scroll.clientTop = 3;
  h.scroll.scrollTop = 240; h.scroll.scrollLeft = 17; h.content.geometry.left = 148;
  const article = h.attach('a', 'ua', 906), bubble = article.querySelector('.message-user-content');
  bubble.geometry = rect(148, 934, 672, 52);
  await h.ready(); assert.equal(h.nav().hidden, false);

  h.buttons()[0].fire('click'); await settle();
  assert.equal(h.scrolls[0].top, 640, 'click aligns the article, accounting for scale and container border');
  assert.equal(h.scrolls[0].behavior, 'smooth');
  const event = h.key('ArrowDown'); await settle();
  assert.equal(event.defaultPrevented, true);
  assert.equal(h.scrolls[1].top, 654, 'Alt aligns the user bubble within the same container');
  await h.tick(349); assert.equal(h.scrolls.length, 2);

  h.scroll.scrollTop = 300; bubble.geometry = rect(148, 174, 672, 52);
  await h.tick(1);
  assert.equal(h.scrolls.length, 3); assert.equal(h.scrolls[2].top, 334);
  assert.equal(h.scrolls[2].behavior, 'smooth');
  assert.ok(h.scrolls.every(value => value.container === h.scroll));
  assert.equal(h.shell.scrollTop, 0, 'the overflow:hidden shell keeps its header in place');
  assert.equal(h.scroll.scrollLeft, 17, 'vertical navigation preserves horizontal scroll');
  assert.deepEqual(h.notices, []);
});

test('reduced motion keeps local clicks and Alt navigation instant without delayed correction', async t => {
  const h = harness(t, { turns: ['a', 'b', 'c', 'd'].map(id => turn(id, user(`u${id}`))), reduced: true });
  h.attach('a', 'ua', 300); await h.ready();
  h.buttons()[0].fire('click'); await settle(); h.key('ArrowDown'); await settle();
  await h.tick(350);
  assert.equal(h.scrolls.length, 2);
  assert.ok(h.scrolls.every(value => value.container === h.scroll && value.top === 300 && value.behavior === 'instant'));
  assert.equal(h.shell.scrollTop, 0); assert.equal(h.content.querySelectorAll('.message-navigation-flash').length, 0);
});

test('a new local navigation cancels a pending reveal and a false reveal cannot reuse an old DOM node', async t => {
  const gate = deferred();
  const h = harness(t, { turns: [turn('a', user('ua')), turn('b', user('ub')), turn('c', user('uc')), turn('d', user('ud'))] });
  h.attach('b', 'ub', 160); await h.ready();
  h.reveal = () => gate.promise;
  h.buttons()[0].fire('click'); await settle();
  h.buttons()[1].fire('click'); await settle();
  h.attach('a', 'ua', 40); gate.resolve(true); await settle(); h.runFrames();
  assert.deepEqual(h.scrolls.map(value => value.top), [160]);
  assert.deepEqual(h.events.slice(0, 4).map(event => event.type), ['hold', 'reveal', 'hold', 'scroll']);
  const target = h.content.querySelectorAll('[data-item-id]').find(node => node.dataset.itemId === 'ua'); target.remove();
  h.reveal = item => { h.attach(item.turnId, item.itemId, 40); return false; };
  h.buttons()[0].fire('click'); await settle();
  assert.deepEqual(h.scrolls.map(value => value.top), [160]); assert.equal(h.notices.length, 0);
});

test('navigating to a loaded steering message expands its hidden work activity before scrolling', async t => {
  const h = harness(t, { turns: [turn('a', user('opening'), user('steer')), turn('b', user('ub')), turn('c', user('uc'))],
    historyComplete: true, respond: async () => ({ items: [], complete: true }) });
  h.attach('a', 'opening', 0);
  const target = h.attach('a', 'steer', 0), activity = h.doc.createElement('div');
  activity.setAttribute('hidden', ''); target.parentElement.append(activity); activity.append(target);
  await h.ready();
  h.reveal = async item => {
    assert.equal(item.itemId, 'steer');
    activity.removeAttribute('hidden'); target.geometry = rect(64, 360, 672, 80);
    return true;
  };
  const reads = h.calls.length;
  h.buttons()[1].fire('click'); await settle();
  assert.equal(h.reveals.length, 1, 'an existing hidden node still needs the caller to reveal it');
  assert.equal(h.calls.length, reads, 'locally loaded messages do not require a remote locator');
  assert.deepEqual(h.events.slice(0, 3).map(event => event.type), ['hold', 'reveal', 'scroll']);
  assert.equal(h.scrolls[0].top, 360); assert.equal(h.scrolls[0].behavior, 'instant');
  assert.deepEqual(h.notices, []);
});

test('pointer scrubbing skips unloaded placeholders, navigates loaded users instantly and suppresses the click', async t => {
  const h = harness(t, { turns: [turn('a', user('ua')), turn('b', user('ub'))],
    index: [entry('a'), entry('b'), entry('c'), entry('d')], reduced: true });
  h.attach('a', 'ua', 0); h.attach('b', 'ub', 160); await h.ready();
  const [a, b, c] = h.buttons();
  a.fire('pointerdown', { button: 0, pointerId: 3 }); assert.equal(a.hasPointerCapture(3), true);
  h.hit = c; a.fire('pointermove', { pointerId: 3, clientX: 20, clientY: 122 }); await settle();
  assert.equal(h.reveals.length, 0); assert.equal(h.scrolls.length, 0); assert.equal(h.calls.length, 1);
  h.hit = b; a.fire('pointermove', { pointerId: 3, clientX: -300, clientY: 112 }); await settle();
  assert.equal(h.hitPoints.at(-1).x, 34, 'horizontal departure keeps the hit test on the rail center');
  assert.equal(h.scrolls[0].top, 160); assert.equal(h.scrolls[0].container, h.scroll); assert.equal(h.scrolls[0].behavior, 'instant');
  a.fire('pointerup', { pointerId: 3 }); a.fire('click'); await settle();
  assert.equal(h.scrolls.length, 1); assert.equal(a.hasPointerCapture(3), false);
  assert.equal(h.content.querySelectorAll('.message-navigation-flash').length, 0);
  assert.equal(h.events.filter(event => event.type === 'hold').length, 1);
});

test('IntersectionObserver marks a continuous visible range and leaves it intact when all targets exit', async t => {
  const h = harness(t, { turns: ['a', 'b', 'c', 'd'].map(id => turn(id, user(`u${id}`))) });
  for (const [n, id] of ['a', 'b', 'c', 'd'].entries()) h.attach(id, `u${id}`, n * 160);
  await h.ready(); const observer = h.observers.find(value => value.options?.root === h.scroll);
  assert.equal(observer.options.rootMargin, '-16px 0px 0px 0px');
  const targets = [...observer.targets]; observer.emit([{ target: targets[1], isIntersecting: true }, { target: targets[3], isIntersecting: true }]);
  assert.deepEqual(h.buttons().map(button => button.getAttribute('aria-current')), ['false', 'true', 'true', 'true']);
  observer.emit(targets.map(target => ({ target, isIntersecting: false })));
  assert.deepEqual(h.buttons().map(button => button.getAttribute('aria-current')), ['false', 'true', 'true', 'true']);
  h.buttons()[1].fire('pointerenter');
  assert.deepEqual(h.buttons().map(button => button.style.getPropertyValue('--message-navigation-progress')), ['0.7', '1', '0.7', '0.4']);
});

for (const interaction of ['hover', 'focus']) test(`preview receipts preserve the rail viewport during ${interaction} while current markers update`, async t => {
  const preview = deferred(), index = Array.from({ length: 132 }, (_, n) => entry(`turn-${n}`, n));
  const h = harness(t, { turns: [turn('turn-130', user('user-130')), turn('turn-131', user('user-131'))], index,
    respond: path => path.endsWith('/navigation') ? Promise.resolve({ items: index, complete: true }) : preview.promise });
  h.attach('turn-130', 'user-130', 0); h.attach('turn-131', 'user-131', 200); await h.ready();
  const list = h.mount.querySelector('.message-navigation-list');
  for (const button of h.buttons()) button.getBoundingClientRect = () => rect(16, 140 + h.buttons().indexOf(button) * 10 - list.scrollTop, 36, 10);
  const observer = h.observers.find(value => value.options?.root === h.scroll);
  const targets = h.content.querySelectorAll('[data-turn-id]');
  observer.emit([{ target: targets[0], isIntersecting: true }]); list.scrollTop = 140;
  const button = h.buttons()[30];
  if (interaction === 'hover') button.fire('pointerenter');
  else { button.focusVisible = true; button.fire('focus'); }
  await h.tick(150); assert.match(h.calls.at(-1).path, /turnId=turn-30&/);
  observer.emit([{ target: targets[1], isIntersecting: true }]);
  assert.deepEqual(h.buttons().filter(value => value.getAttribute('aria-current') === 'true').map(value => value.dataset.navigationId), ['turn-130:0:user', 'turn-131:0:user']);

  preview.resolve({ turnCursor: 'cursor-30', previews: [{ itemId: 'user-30', prompt: 'hovered opening 30' }] });
  await settle(); h.runFrames(); await h.tick(100);
  assert.equal(list.scrollTop, 140, 'async preview measurement must not move the item under the pointer or keyboard focus');
  assert.equal(button.classList.contains('is-target'), true); assert.match(h.tooltip().textContent, /hovered opening 30/);
  assert.equal(h.calls.filter(call => /view=preview/.test(call.path)).length, 1);

  button.fire(interaction === 'hover' ? 'pointerleave' : 'blur'); h.scroll.fire('scroll'); h.runFrames();
  assert.ok(list.scrollTop > 140, 'the rail can follow the visible conversation again after the interaction ends');
});

test('large indexes are grouped in 64-item blocks and incomplete indexes never expose the rail', async t => {
  const index = Array.from({ length: 130 }, (_, n) => entry(`turn-${n}`, n));
  const h = harness(t, { index }); await h.ready();
  const groups = h.mount.querySelectorAll('.message-navigation-group');
  assert.deepEqual(groups.map(group => group.children.length), [64, 64, 2]);
  assert.deepEqual(groups.map(group => group.style.height), ['640px', '640px', '20px']);
  const first = groups[0]; h.navigation.update(); assert.equal(h.mount.querySelectorAll('.message-navigation-group')[0], first);
  h.respond = async () => ({ items: index, complete: false, nextCursor: 'unread' }); await h.navigation.refresh(); h.runFrames();
  assert.equal(h.nav().hidden, true);
});

test('index failures stop until explicit retry and retry uses the same read-only endpoint', async t => {
  let count = 0;
  const h = harness(t, { respond: async () => {
    if (++count === 1) throw new Error('offline');
    return { items: ['a', 'b', 'c', 'd'].map(entry), complete: true };
  } });
  await h.ready(); assert.equal(h.nav().hidden, true); assert.equal(h.feedback().hidden, false);
  assert.match(h.feedback().textContent, /offline/);
  h.navigation.update(); h.navigation.update(); await settle(); assert.equal(count, 1);
  h.feedback().querySelector('button').fire('click'); await settle(); h.runFrames();
  assert.equal(count, 2); assert.equal(h.nav().hidden, false); assert.equal(h.feedback().hidden, true);
  assert.ok(h.calls.every(call => call.path === '/api/threads/thread/navigation' && !call.body && !call.method));
});

test('A→B→A and connection changes discard late index and preview receipts', async t => {
  const indexes = [], oldPreview = deferred(); let previewCount = 0;
  const h = harness(t, { respond: path => {
    if (path.endsWith('/navigation')) { const value = deferred(); indexes.push(value); return value.promise; }
    return ++previewCount === 1 ? oldPreview.promise : Promise.resolve({ turnCursor: 'fresh', previews: [{ itemId: 'fresh-user', prompt: 'fresh' }] });
  } });
  h.context.threadId = 'B'; h.navigation.update(); h.context.threadId = 'thread'; h.navigation.update();
  assert.equal(h.calls[0].signal.aborted, true); assert.equal(h.calls[1].signal.aborted, true);
  indexes[0].resolve({ items: [entry('obsolete-A')], complete: true }); indexes[1].resolve({ items: [entry('obsolete-B')], complete: true });
  indexes[2].resolve({ items: ['a', 'b', 'c', 'd'].map(entry), complete: true }); await h.ready();
  assert.equal(h.buttons().length, 4); assert.equal(h.buttons()[0].dataset.navigationId, 'a:0:user');
  h.buttons()[0].fire('pointerenter'); await h.tick(150);
  const oldRequest = h.calls.at(-1); assert.match(oldRequest.path, /view=preview/);
  h.context.connected = false; h.navigation.update(); assert.equal(oldRequest.signal.aborted, true);
  h.context.connected = true; h.navigation.update(); indexes.at(-1).resolve({ items: ['a', 'b', 'c', 'd'].map(entry), complete: true });
  oldPreview.resolve({ turnCursor: 'obsolete', previews: [{ itemId: 'old-user', prompt: 'obsolete' }] }); await settle(); h.runFrames();
  h.buttons()[0].fire('pointerenter'); await h.tick(250);
  assert.equal(previewCount, 2); assert.match(h.tooltip().textContent, /fresh/); assert.doesNotMatch(h.tooltip().textContent, /obsolete/);
});

test('destroy aborts reads, releases pointer capture and settles pending DOM waits without scrolling', async t => {
  const h = harness(t, { turns: ['a', 'b', 'c', 'd'].map(id => turn(id, user(`u${id}`))) });
  await h.ready(); h.reveal = async () => true;
  const button = h.buttons()[0]; button.fire('click'); await settle();
  assert.ok(h.frames.size > 0, 'a successful hydration may still await its target DOM');
  button.fire('pointerdown', { button: 0, pointerId: 9 });
  h.navigation.destroy(); await settle();
  assert.equal(button.hasPointerCapture(9), false); assert.equal(h.scrolls.length, 0);
  assert.equal(h.mount.querySelector('.message-navigation'), null); assert.equal(h.frames.size, 0);
  assert.equal(h.doc.listeners.get('keydown').size, 0); assert.ok(h.observers.every(observer => observer.disconnected));
  h.navigation.update(); await h.navigation.refresh(); assert.equal(h.calls.length, 1);
});

test('partial local turns wait for real index locators, then hover discovers their opening user', async t => {
  const index = deferred();
  const partial = { ...turn('partial', user('tail', 'tail steering')), itemsView: 'summary', itemsNextCursor: 'older-items' };
  const h = harness(t, { turns: [partial, ...['b', 'c', 'd'].map(id => turn(id, user(`u${id}`)))], historyComplete: true,
    respond: path => path.endsWith('/navigation') ? index.promise : Promise.resolve({ turnCursor: 'partial-cursor', previews: [
      { itemId: 'opening', prompt: 'opening prompt', response: 'first answer' }, { itemId: 'tail', prompt: 'tail steering', response: 'tail answer' },
    ] }) });
  await h.ready(); assert.equal(h.nav().hidden, false);
  const button = h.buttons()[0]; button.fire('pointerenter'); await h.tick(250);
  assert.equal(h.calls.length, 1, 'local previews must not guess offset zero while the index is pending');
  assert.match(h.tooltip().textContent, /tail steering/);
  index.resolve({ items: ['partial', 'b', 'c', 'd'].map((id, n) => entry(id, n + 9)), complete: true }); await settle(); h.runFrames();
  button.fire('pointerleave'); button.fire('pointerenter'); await h.tick(250);
  assert.equal(h.calls.length, 2); assert.match(h.calls[1].path, /descendingOffset=9/);
  assert.equal(h.buttons().length, 5); assert.match(h.buttons()[0].getAttribute('aria-label'), /opening prompt/);
  h.buttons()[0].fire('click'); await settle();
  assert.equal(h.reveals[0].itemId, 'opening'); assert.equal(h.reveals[0].turnCursor, 'partial-cursor');
});

test('full local item order supersedes a shorter opening-and-tail preview', async t => {
  const partial = { ...turn('partial', user('tail', 'tail steering')), itemsView: 'summary', itemsNextCursor: 'older' };
  const h = harness(t, { turns: [partial, ...['b', 'c', 'd'].map(id => turn(id, user(`u${id}`)))], respond: async path => path.endsWith('/navigation')
    ? { items: ['partial', 'b', 'c', 'd'].map(entry), complete: true }
    : { turnCursor: 'cursor', previews: [{ itemId: 'opening', prompt: 'opening' }, { itemId: 'tail', prompt: 'tail steering' }] } });
  await h.ready(); h.buttons()[0].fire('pointerenter'); await h.tick(150);
  mergeItemsPage(h.state, 'partial', { items: [user('opening', 'opening'), user('middle', 'middle steering')], nextCursor: null }, { prepend: true });
  h.navigation.update();
  assert.deepEqual(h.buttons().slice(0, 3).map(button => button.dataset.navigationId), ['partial:0:user', 'partial:middle', 'partial:tail']);
  assert.match(h.buttons()[1].getAttribute('aria-label'), /middle steering/);
  h.buttons()[1].fire('click'); await settle(); assert.equal(h.reveals[0].itemId, 'middle');
});

test('a larger partial items window merges middle steering before shared preview tail users', async t => {
  const partial = { ...turn('partial', user('middle', 'middle'), user('tail', 'tail')), itemsView: 'summary', itemsNextCursor: 'older' };
  const h = harness(t, { turns: [partial, ...['b', 'c', 'd'].map(id => turn(id, user(`u${id}`)))], respond: async path => path.endsWith('/navigation')
    ? { items: ['partial', 'b', 'c', 'd'].map(entry), complete: true }
    : { turnCursor: 'cursor', previews: [{ itemId: 'opening', prompt: 'opening' }, { itemId: 'tail', prompt: 'tail' }] } });
  await h.ready(); h.buttons()[0].fire('pointerenter'); await h.tick(150);
  assert.deepEqual(h.buttons().slice(0, 3).map(button => button.dataset.navigationId), ['partial:0:user', 'partial:middle', 'partial:tail']);
});

test('successful empty previews remove non-user turns and later local users can restore their item', async t => {
  const h = harness(t, { index: ['empty', 'b', 'c', 'd'].map(entry), respond: async path => path.endsWith('/navigation')
    ? { items: ['empty', 'b', 'c', 'd'].map(entry), complete: true } : { turnCursor: 'cursor', previews: [] } });
  await h.ready(); h.buttons()[0].fire('click'); await settle(); h.runFrames();
  assert.equal(h.buttons().length, 3); assert.equal(h.nav().hidden, true); assert.equal(h.reveals.length, 0);
  mergeSnapshot(h.state, { turns: [turn('empty', user('new-user', 'new user'))] }); h.navigation.update(); h.runFrames();
  assert.equal(h.buttons().length, 4); assert.equal(h.nav().hidden, false); assert.match(h.buttons()[0].getAttribute('aria-label'), /new user/);
});

test('stale preview locators invalidate the index and explicit retry obtains a fresh tuple', async t => {
  let indexReads = 0, previewReads = 0;
  const h = harness(t, { respond: async path => {
    if (path.endsWith('/navigation')) return { items: ['a', 'b', 'c', 'd'].map(id => entry(id, ++indexReads)), complete: true };
    if (++previewReads === 1) throw Object.assign(new Error('tuple moved'), { status: 409, code: 'NAVIGATION_STALE' });
    return { turnCursor: 'fresh-cursor', previews: [{ itemId: 'fresh-user', prompt: 'fresh prompt' }] };
  } });
  await h.ready(); h.buttons()[0].fire('pointerenter'); await h.tick(150);
  assert.equal(h.nav().hidden, true); assert.equal(h.feedback().hidden, false); assert.match(h.feedback().textContent, /位置已变化/);
  const count = h.calls.length; h.navigation.update(); await settle(); assert.equal(h.calls.length, count, 'stale reads wait for an explicit action');
  h.feedback().querySelector('button').fire('click'); await settle(); h.runFrames();
  h.buttons()[0].fire('pointerenter'); await h.tick(250);
  assert.equal(previewReads, 2); assert.match(h.calls.at(-1).path, /descendingOffset=5/); assert.match(h.tooltip().textContent, /fresh prompt/);
});

test('stale reveal errors also expose a fresh-index retry instead of reusing the old tuple', async t => {
  let indexReads = 0;
  const h = harness(t, { turns: ['a', 'b', 'c', 'd'].map(id => turn(id, user(`u${id}`))), respond: async () => ({
    items: ['a', 'b', 'c', 'd'].map(id => entry(id, ++indexReads)), complete: true,
  }) });
  await h.ready(); h.reveal = async () => { throw Object.assign(new Error('moved'), { code: 'NAVIGATION_STALE' }); };
  h.buttons()[0].fire('click'); await settle(); h.runFrames(); assert.equal(h.feedback().hidden, false);
  h.feedback().querySelector('button').fire('click'); await settle(); h.runFrames();
  h.reveal = async item => { h.attach(item.turnId, item.itemId, 400); return true; };
  h.buttons()[0].fire('click'); await settle();
  assert.equal(h.reveals[0].descendingOffset, 1); assert.equal(h.reveals[1].descendingOffset, 5);
  assert.equal(h.scrolls.at(-1).top, 400);
});

test('scroll measurement scans the current DOM once even for a thousand indexed turns', async t => {
  const h = harness(t, { index: Array.from({ length: 1000 }, (_, n) => entry(`turn-${n}`, n)) });
  h.attach('turn-999', 'user', 100); await h.ready();
  let scans = 0; const query = h.content.querySelectorAll.bind(h.content);
  h.content.querySelectorAll = selector => { if (selector === '[data-item-id]') scans++; return query(selector); };
  h.scroll.fire('scroll'); h.runFrames(); assert.equal(scans, 1);
});

test('response rendering delegates clipped text to the supplied safe preview renderer', async t => {
  const rendered = [];
  const h = harness(t, { turns: [turn('a', user('ua', 'prompt'), { id: 'answer', type: 'agentMessage', text: '**safe response**' }),
    ...['b', 'c', 'd'].map(id => turn(id, user(`u${id}`)))], renderPreview: (node, text) => { rendered.push(text); node.textContent = `rendered ${text}`; } });
  await h.ready(); h.buttons()[0].fire('pointerenter'); await h.tick(250);
  assert.deepEqual(rendered, ['**safe response**']); assert.match(h.tooltip().textContent, /rendered \*\*safe response\*\*/);
});

test('full historical turns with a live tail gap remain partial and can discover the missing opening', async t => {
  const historical = { ...turn('gap', user('old-user', 'old historical user'), user('live-user', 'live user')), itemsView: 'full', itemTailGap: true };
  const h = harness(t, { turns: [historical, ...['b', 'c', 'd'].map(id => turn(id, user(`u${id}`)))], respond: async path => path.endsWith('/navigation')
    ? { items: ['gap', 'b', 'c', 'd'].map(entry), complete: true }
    : { turnCursor: 'gap-cursor', previews: [{ itemId: 'opening', prompt: 'opening user' }, { itemId: 'live-user', prompt: 'live user' }] } });
  await h.ready(); h.buttons()[0].fire('pointerenter'); await h.tick(150);
  assert.equal(h.calls.length, 2, 'full itemsView and no older cursor do not hide a known tail gap');
  assert.deepEqual(h.buttons().slice(0, 3).map(button => button.dataset.navigationId), ['gap:0:user', 'gap:old-user', 'gap:live-user']);
  assert.match(h.buttons()[0].getAttribute('aria-label'), /opening user/);
});

test('tail-gap projection keeps historical middle users before newly discovered remote tail users', async t => {
  const historical = { ...turn('gap', user('opening', 'opening'), user('old-middle', 'historical middle'), user('live', 'live')),
    itemsView: 'full', itemTailGap: true };
  const h = harness(t, { turns: [historical, ...['b', 'c', 'd'].map(id => turn(id, user(`u${id}`)))], respond: async path => path.endsWith('/navigation')
    ? { items: ['gap', 'b', 'c', 'd'].map(entry), complete: true }
    : { turnCursor: 'gap-cursor', previews: [{ itemId: 'opening', prompt: 'opening' }, { itemId: 'remote-tail', prompt: 'remote tail' }, { itemId: 'live', prompt: 'live' }] } });
  await h.ready(); h.buttons()[0].fire('pointerenter'); await h.tick(150);
  assert.deepEqual(h.buttons().slice(0, 4).map(button => button.dataset.navigationId), ['gap:0:user', 'gap:old-middle', 'gap:remote-tail', 'gap:live']);
});

test('a partial turn that already contains its opening still keeps newly previewed tail users', async t => {
  const partial = { ...turn('partial', user('opening', 'opening'), user('middle', 'middle')), itemsView: 'summary', itemsNextCursor: 'older' };
  const h = harness(t, { turns: [partial, ...['b', 'c', 'd'].map(id => turn(id, user(`u${id}`)))], respond: async path => path.endsWith('/navigation')
    ? { items: ['partial', 'b', 'c', 'd'].map(entry), complete: true }
    : { turnCursor: 'cursor', previews: [{ itemId: 'opening', prompt: 'opening' }, { itemId: 'near-tail', prompt: 'near tail' }] } });
  await h.ready(); h.buttons()[0].fire('pointerenter'); await h.tick(150);
  assert.deepEqual(h.buttons().slice(0, 3).map(button => button.dataset.navigationId), ['partial:0:user', 'partial:middle', 'partial:near-tail']);
  h.buttons()[2].fire('click'); await settle(); assert.equal(h.reveals.at(-1).itemId, 'near-tail');
});
