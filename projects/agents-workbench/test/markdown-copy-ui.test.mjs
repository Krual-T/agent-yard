import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { marked, Marked } from 'marked';
import { createMessageActions, messageCopyText } from '../public/message-actions.mjs';
import { turnPresentation, toolGroupLabel, commandActivityLabel, webSearchLabel } from '../public/turn-presentation.mjs';
import { createMcpResult } from '../public/tool-results.mjs';
import { createFileChanges, fileChanges, savedFileDiff } from '../public/file-changes.mjs';
import { createCommandActivity } from '../public/command-activity.mjs';
import { createAgentActivity, agentNames } from '../public/agent-activity.mjs';
import { createContextCompaction } from '../public/context-compaction.mjs';
import { reconcileMarkdown } from '../public/markdown-dom.mjs';
import { createCodeHighlight } from '../public/code-highlighting.mjs';
import { codeLanguage } from '../public/code-languages.mjs';
import { StreamingText } from '../public/streaming-text.mjs';
import { createTextFade } from '../public/text-fade.mjs';
import { createUserMessageText } from '../public/user-message.mjs';
import { createUserMarkdown, userMessageHtml } from '../public/user-markdown.mjs';
import { localFileReference } from '../public/files.mjs';
import { streamingClock } from './streaming-clock.mjs';
import { createThreadState, applyEvent, mergeSnapshot, itemText, reasoningSummary, isRunning, itemOutput, outputTruncated, OUTPUT_LIMIT } from '../public/state.mjs';

const source = await readFile(new URL('../public/app.mjs', import.meta.url), 'utf8');
function block(start, end) {
  const first = source.indexOf(start), last = source.indexOf(end, first);
  assert.ok(first >= 0 && last > first, `application function boundaries: ${start}`);
  return source.slice(first, last);
}
const uiCode = block('function codeFenceOpen(', 'function renderThreads()')
  + block('function activityTitle(', 'function render()');

class Element {
  get parentNode() { return this.parentElement; }
  get nodeType() { return this.tag === '#text' ? 3 : this.tag === 'fragment' ? 11 : 1; }
  get nodeName() { return this.tagName; }
  get data() { return this.textContent; }
  set data(value) { this.textContent = value; }
  replaceData(offset, count, text) { this.data = this.data.slice(0, offset) + text + this.data.slice(offset + count); }
  get childNodes() {
    if (this.tag !== '#text' && !this.children.length && this._textContent) {
      const text = new Element('#text'); text._textContent = this._textContent; this._textContent = '';
      this.append(text);
    }
    return this.children;
  }
  get lastElementChild() { return this.children.filter(child => child.nodeType === 1).at(-1); }
  getAttributeNames() { return [...this.attributes.keys(), ...(this.className ? ['class'] : [])]; }
  hasAttribute(name) { return this.getAttribute(name) !== null; }
  cloneNode(deep) {
    const copy = new Element(this.tag);
    for (const field of ['className', 'hidden', 'disabled', 'title', 'type', 'innerHTML']) copy[field] = this[field];
    copy.attributes = new Map(this.attributes);
    if (this.nodeType === 3) copy.data = this.data;
    else if (deep) copy.append(...this.childNodes.map(child => child.cloneNode(true)));
    return copy;
  }
  isEqualNode(other) {
    return this.nodeName === other.nodeName && this.textContent === other.textContent
      && ['className', 'hidden', 'disabled', 'title', 'type', 'innerHTML'].every(field => this[field] === other[field])
      && this.attributes.size === other.attributes.size && [...this.attributes].every(([key, value]) => other.attributes.get(key) === value)
      && this.childNodes.length === other.childNodes.length && this.childNodes.every((child, index) => child.isEqualNode(other.childNodes[index]));
  }
  get textContent() { return this.children.length ? this.children.map(child => child.textContent).join('') : this._textContent || ''; }
  set textContent(value) { this._textContent = value; this.children = []; }
  constructor(tag = 'div') {
    this.tag = tag;
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.dataset = {};
    this.className = '';
    this.style = { setProperty(name, value) { this[name] = value; } };
    this.scrollTop = 0;
    this.clientHeight = 240;
    this.classList = {
      contains: name => this.className.split(' ').includes(name),
      remove: (...names) => { this.className = this.className.split(' ').filter(name => !names.includes(name)).join(' '); },
      toggle: (name, on) => {
        const names = new Set(this.className.split(' ').filter(Boolean));
        on ? names.add(name) : names.delete(name);
        this.className = [...names].join(' ');
      },
    };
  }
  append(...children) {
    for (const child of children) {
      if (child.tag === 'fragment') { this.append(...[...child.children]); continue; }
      child.remove(); child.parentElement = this; this.children.push(child);
    }
  }
  remove() {
    if (this.parentElement) this.parentElement.children.splice(this.parentElement.children.indexOf(this), 1);
    this.parentElement = null;
  }
  replaceChildren(...children) { for (const child of [...this.children]) child.remove(); this.append(...children); }
  replaceWith(...others) {
    const parent = this.parentElement, index = parent.children.indexOf(this);
    this.remove();
    for (const other of others) { other.remove(); other.parentElement = parent; }
    parent.children.splice(index, 0, ...others);
  }
  insertBefore(child, before) {
    child.remove(); child.parentElement = this;
    const index = this.children.indexOf(before); this.children.splice(index < 0 ? this.children.length : index, 0, child);
  }
  setAttribute(name, value) { if (name === 'class') this.className = String(value); else this.attributes.set(name, String(value)); }
  getAttribute(name) { return name === 'class' ? this.className || null : this.attributes.get(name) ?? null; }
  removeAttribute(name) { if (name === 'class') this.className = ''; else this.attributes.delete(name); }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  removeEventListener(name, callback) { if (this.listeners.get(name) === callback) this.listeners.delete(name); }
  querySelectorAll(selector) {
    if (selector.includes(',')) return [...new Set(selector.split(',').flatMap(part => this.querySelectorAll(part.trim())))];
    const match = element => {
      if (selector.startsWith('.')) return selector.slice(1).split('.').every(name => element.classList.contains(name));
      const [_, tag, attribute] = /^(\w+)(?:\[([^\]]+)\])?$/.exec(selector);
      return element.tag === tag && (!attribute || element.attributes.has(attribute));
    };
    return this.children.flatMap(child => [...(match(child) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
}

function harness(t) {
  const document = { createElement: tag => new Element(tag), createDocumentFragment: () => new Element('fragment'), createTextNode: text => {
    const node = new Element('#text'); node.textContent = text;
    Object.defineProperty(node, 'data', { get: () => node.textContent, set: value => { node.textContent = value; } });
    node.appendData = value => { node.textContent += value; };
    return node;
  } };
  const originals = ['document', 'navigator', 'window', 'ResizeObserver'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  const writes = [], notices = [], decorations = [], html = [], opened = [], highlights = [], streams = [], userTexts = [];
  const clock = streamingClock();
  let writeText = async () => {};
  Object.defineProperty(globalThis, 'document', { value: document, configurable: true });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    getComputedStyle: () => ({ fontSize: '14px', lineHeight: '22px' }), addEventListener() {}, removeEventListener() {},
  } });
  Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, value: class { observe() {} disconnect() {} } });
  Object.defineProperty(globalThis, 'navigator', {
    value: { clipboard: { writeText: text => { writes.push(text); return writeText(text); } } }, configurable: true,
  });
  t.after(() => {
    for (const highlight of highlights) highlight.dispose();
    for (const stream of streams) stream.dispose();
    for (const view of userTexts) view.dispose();
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const context = {
    marked, Marked, createUserMarkdown, userMessageHtml, localFileReference, document, reconcileMarkdown, codeLanguage, createTextFade,
    createUserMessageText: options => { const view = createUserMessageText(options); userTexts.push(view); return view; },
    StreamingText: class extends StreamingText {
      constructor(...args) { super(...args, clock.runtime); streams.push(this); }
    },
    textRepaints: new Set(), motionPreference: { matches: true }, scheduleRender() {},
    createCodeHighlight: () => {
      const highlight = createCodeHighlight({ document, load: async () => ({ loadCodeLanguage: async () => null }) });
      highlights.push(highlight); return highlight;
    },
    createMessageActions, messageCopyText, itemText, reasoningSummary, isRunning,
    turnPresentation, toolGroupLabel, commandActivityLabel, webSearchLabel, createMcpResult, createFileChanges, createCommandActivity, createAgentActivity, createContextCompaction, agentNames, fileChanges, itemOutput, outputTruncated, OUTPUT_LIMIT, messageEditor: null,
    conversationState: () => context.state, scheduleHistoryAutofill: () => {}, holdConversationViewport: () => {},
    showNotice: text => notices.push(text),
    fileBrowser: { decorateMarkdown: (...args) => decorations.push(args), openFile: (...args) => opened.push(args), updatePlan() {}, isPlanOpen: () => false },
    node: (tag, className = '', text) => {
      const element = new Element(tag); element.className = className; element.textContent = text; return element;
    },
    // A small DOM stand-in exercises the actual marked tokens and UI state.
    // DOMPurify, link/image rendering, and browser layout are checked separately in Chromium.
    DOMPurify: { sanitize(html) {
      renderedHTML.push(html);
      const fragment = new Element('fragment');
      for (const match of html.matchAll(/<pre\b([^>]*)><code(?:\s[^>]*)?>([\s\S]*?)<\/code><\/pre>/g)) {
        const pre = new Element('pre'), code = new Element('code');
        for (const attr of match[1].matchAll(/([\w:-]+)="([^"]*)"/g)) pre.setAttribute(attr[1], attr[2]);
        code.textContent = match[2]; pre.append(code); fragment.append(pre);
      }
      return fragment;
    } },
    state: createThreadState('thread'), attachments: null, MAX_ITEMS: 60, agentPreview: null, agentIdentityRevision: 0,
  };
  const renderedHTML = html;
  vm.createContext(context); vm.runInContext(uiCode, context);
  const render = (text, { streaming = false, actions = [], file = false, element = new Element() } = {}) => {
    context.markdown(element, text, file ? { cwd: '/project', path: 'README.md' } : undefined, file ? undefined : { streaming, actions });
    return { element, actions };
  };
  const event = (method, params) => applyEvent(context.state, { method, params: { threadId: 'thread', turnId: 'turn', ...params } });
  const turnView = () => {
    const element = new Element(), itemHistory = new Element('div'), result = new Element();
    element.append(itemHistory, result);
    return { element, result, itemHistory, itemHistorySpinner: new Element('span'), itemHistoryNote: new Element('span'), itemHistoryRetry: new Element('button'),
      itemLatestButton: new Element('button'), itemLatest: true, itemStart: 0, items: new Map(), revision: -1 };
  };
  return { context, render, event, turnView, writes, notices, decorations, html, opened, clock,
    writer: fn => { writeText = fn; }, click: actions => actions.element.children[0].listeners.get('click')(),
    copied: actions => actions.element.classList.contains('is-copied'),
  };
}

test('streamed text keeps settled words and moved paragraphs while appending and finishing', () => {
  const root = new Element(), document = { createElement: tag => new Element(tag) };
  const fade = createTextFade(root, { document, now: () => 100, segmenter: null });
  const render = (paragraphs, animate = true) => {
    const fragment = new Element('fragment');
    for (const text of paragraphs) {
      const p = new Element('p'), marker = new Element('span');
      marker.setAttribute('data-text', ''); marker.textContent = text; p.append(marker); fragment.append(p);
    }
    fade.decorate(fragment, 'data-text', { animate });
    reconcileMarkdown(root, fragment, fade.keyFor); fade.bind({ animate, adaptive: true });
  };
  render(['Hello world.']);
  const paragraph = root.children[0], word = paragraph.children[0], text = word.childNodes[0];
  root.listeners.get('animationend')({ target: word });
  render(['Hello world. Continues.']);
  assert.equal(root.children[0], paragraph); assert.equal(paragraph.children[0], word);
  assert.equal(word.childNodes[0], text); assert.equal(word.classList.contains('is-fading'), false);
  render(['New introduction.', 'Hello world. Continues.']);
  assert.equal(root.children[1], paragraph); assert.equal(paragraph.children[0], word);
  render(['New introduction.', 'Hello world. Continues. End.'], false);
  assert.equal(root.children[1], paragraph); assert.equal(paragraph.children[0], word);
  assert.equal(root.querySelectorAll('.is-fading').length, 0);
  assert.equal(root.classList.contains('has-text-animation'), false);
  assert.equal(root.textContent, 'New introduction.Hello world. Continues. End.');
  fade.dispose(); assert.equal(root.listeners.size, 0);
});

test('user Markdown retains its code and copy state through answer updates and whole-turn completion', async t => {
  const h = harness(t), view = h.turnView();
  const text = '  **要求** [文档](my folder/note.md)\n\n```js\nconst 中文 = "👋";  \n```\n\n![说明](image.png)  ';
  h.event('item/started', { item: { id: 'user', type: 'userMessage', content: [{ type: 'text', text }] } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const user = view.items.get('user'), body = user.userText.element.children[0].children[0];
  const code = body.children[0], pre = code.children[1], actions = user.codeActions[0];
  pre.scrollLeft = 37;
  assert.match(h.html.at(-1), /<strong>要求<\/strong>/);
  assert.match(h.html.at(-1), /!<a href="image.png">说明<\/a>/);
  assert.doesNotMatch(h.html.at(-1), /<img\b/);
  await h.click(actions); assert.equal(h.writes.at(-1), 'const 中文 = "👋";  ');
  await h.click(user.actions); assert.equal(h.writes.at(-1), text);
  h.event('item/completed', { item: { id: 'answer', type: 'agentMessage', text: '新回答', phase: 'final_answer' } });
  h.context.renderTurn(turn, view);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(body.children[0], code); assert.equal(pre.scrollLeft, 37);
  assert.equal(user.codeActions[0], actions); assert.equal(h.copied(actions), true);
  h.context.disposeItemView(user); assert.equal(actions.element.hidden, true);
});

test('code copying uses marked token text, preserving Unicode, body whitespace, and closed empty blocks', async t => {
  const h = harness(t);
  const { actions, element } = h.render('```text\n  你好👋\t  \n\n```\n\n```\n```\n\n    indented\n\nInline `x()`');
  assert.equal(actions.length, 3);
  assert.equal(element.querySelectorAll('.message-code').length, 3);
  for (const actionsForBlock of actions) await h.click(actionsForBlock);
  assert.deepEqual(h.writes, ['  你好👋\t  \n', '', 'indented']);
  assert.equal(element.querySelectorAll('.message-code-language')[0].textContent, 'Plain text');
  assert.equal(h.render('Inline `x()`').actions.length, 0);
});

test('only the final open fence is unavailable while streaming, including nested lists and blockquotes', t => {
  const h = harness(t);
  const { actions } = h.render('```js\nclosed()\n```\n\n- nested\n\n  ```js\n  stillOpen()', { streaming: true });
  assert.equal(actions.length, 2);
  assert.equal(actions[0].element.hidden, false);
  assert.equal(actions[1].element.hidden, true);
  const quoted = h.render('> ```js\n> stillOpen()', { streaming: true });
  assert.equal(quoted.actions[0].element.hidden, true);
  const earlier = h.render('- ```js\n  openButEarlier()\n\nOutside paragraph', { streaming: true });
  assert.equal(earlier.actions[0].element.hidden, false);
  const finished = h.render('```js\nfinalWithoutClosingFence()', { streaming: false });
  assert.equal(finished.actions[0].element.hidden, false);
});

test('fence completion follows the real marked parser, retaining four-space and tab-indented fence lines as code', t => {
  const h = harness(t);
  for (const [raw, expected] of [
    ['```js\nx()\n```', false], ['```\n```', false], ['~~~js\nx()\n~~~~  ', false],
    ['````js\n```\n', true], ['```js\n~~~\n', true], ['```js\n```extra\n', true],
    ['```bad`info\ntext', false], ['  ```js\nx()\n\t```\t', true],
    ['```txt\nx\n    ```\n', true], ['```txt\nx\n    ```\n```\n', false],
    ['```txt\nx\n\t```\n', true], ['```txt\nx\n\t```\n```\n', false],
    ['```txt\nx\n```\t\n', true], ['```txt\nx\n```\t\n```\n', false],
    ['~~~js\nx()\n~~~~ \t', true], ['```js\nx()\n```~~~\n', false],
  ]) assert.equal(h.context.codeFenceOpen(raw), expected, raw);
  for (const body of ['    ```', '\t```', '```\t']) {
    const open = '```txt\nx\n' + body + '\n', closed = open + '```\n';
    assert.equal(marked.lexer(open)[0].text, 'x\n' + body);
    assert.equal(marked.lexer(closed)[0].text, 'x\n' + body);
    const { actions } = h.render(open, { streaming: true });
    assert.equal(actions[0].element.hidden, true, open);
    h.render(closed, { streaming: true, actions });
    assert.equal(actions[0].element.hidden, false, closed);
  }
});

test('streamed prose updates preserve an unchanged block clipboard request and its success feedback', async t => {
  const h = harness(t);
  let finish;
  h.writer(() => new Promise(resolve => { finish = resolve; }));
  const original = '```js\nunchanged()\n```\n\nProse';
  const { actions } = h.render(original, { streaming: true });
  const first = actions[0], button = first.element.children[0];
  const copying = h.click(first);
  h.render(original + ' continues', { streaming: true, actions });
  assert.equal(actions[0], first);
  assert.equal(button.disabled, true);
  await h.click(first); assert.deepEqual(h.writes, ['unchanged()']);
  finish(); await copying;
  h.render(original + ' continues again', { streaming: true, actions });
  assert.equal(h.copied(first), true);
  assert.equal(button.disabled, true);
  t.mock.timers.tick(2000);
  assert.equal(h.copied(first), false);
  assert.equal(button.disabled, false);
});

test('streaming Markdown retains closed code blocks, their scroll positions and the live copy action', t => {
  const h = harness(t), original = '```js\n' + 'longCodeLine();\n'.repeat(30) + '```\n\nMore text';
  const { element, actions } = h.render(original, { streaming: true });
  const block = element.children[0], pre = block.children[1], action = actions[0].element;
  pre.scrollTop = 144; pre.scrollLeft = 90;
  h.render(original + ' arrives', { streaming: true, element, actions });
  assert.equal(element.children[0], block); assert.equal(block.children[1], pre);
  assert.equal(pre.scrollTop, 144); assert.equal(pre.scrollLeft, 90);
  assert.equal(block.children[0].lastElementChild, action);
  assert.equal(action.parentElement, block.children[0]);
});

test('an open code fence grows in the same text node and exposes the existing copy button when it closes', async t => {
  const h = harness(t), original = '```js\nconst value = 1;';
  const { element, actions } = h.render(original, { streaming: true });
  const pre = element.children[0].children[1], code = pre.children[0], text = code.childNodes[0].childNodes[0];
  h.render(original + '\nconsole.log(value);', { streaming: true, element, actions });
  assert.equal(element.children[0].children[1], pre); assert.equal(code.childNodes[0].childNodes[0], text);
  assert.equal(code.textContent, 'const value = 1;\nconsole.log(value);\n');
  assert.equal(actions[0].element.hidden, true);
  h.render(original + '\nconsole.log(value);\n```', { streaming: true, element, actions });
  assert.equal(code.childNodes[0].childNodes[0], text); assert.equal(actions[0].element.hidden, false);
  await h.click(actions[0]); assert.deepEqual(h.writes, ['const value = 1;\nconsole.log(value);']);
  h.render('Replacement without code', { element, actions });
  assert.equal(element.children.length, 0); assert.equal(actions.length, 0);
});

test('turn completion without an item revision exposes plan copying, its open code, and implementation', async t => {
  const h = harness(t), view = h.turnView();
  const plan = ' \n# 计划\n\n```js\n  执行()  \n\n';
  h.event('item/started', { item: { id: 'plan', type: 'plan', text: '' } });
  h.event('item/plan/delta', { itemId: 'plan', delta: plan });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const itemView = view.items.get('plan'), revision = turn.items.get('plan').revision;
  assert.equal(itemView.actions.element.hidden, true);
  assert.equal(itemView.codeActions[0].element.hidden, true);
  assert.equal(itemView.element.querySelectorAll('.implement-plan').length, 0);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } });
  assert.equal(turn.items.get('plan').revision, revision);
  h.context.renderTurn(turn, view);
  assert.equal(itemView.actions.element.hidden, false);
  assert.equal(itemView.element.children[0].children[0].className, 'message-plan-header');
  assert.equal(itemView.codeActions[0].element.hidden, false);
  assert.equal(itemView.element.querySelectorAll('.implement-plan').length, 1);
  await h.click(itemView.actions);
  await h.click(itemView.codeActions[0]);
  assert.deepEqual(h.writes, [plan, '  执行()  \n']);
});

test('only the latest plan card follows the answer and opens its complete current text in the shared panel', async t => {
  const h = harness(t), view = h.turnView(), opened = [];
  h.context.fileBrowser.openPlan = (...args) => opened.push(args);
  h.context.fileBrowser.updatePlan = () => {};
  for (const item of [
    { id: 'old-plan', type: 'plan', text: '被替代的计划' },
    { id: 'plan', type: 'plan', text: '# 完整计划\n\n```js\nbuild();\n```' },
    { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '方案说明。' },
  ]) h.event('item/started', { item });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const plan = view.items.get('plan'), answer = view.items.get('answer');
  assert.equal(view.items.has('old-plan'), false);
  assert.ok(view.element.children.indexOf(plan.element) > view.element.children.indexOf(answer.element));
  assert.equal(plan.planTitle.textContent, '正在撰写计划');
  assert.equal(plan.planOpen.hidden, true);
  assert.equal(plan.planPreviewOpen.hidden, true);
  const code = plan.content.children[0]; code.children[1].scrollLeft = 91;
  h.event('item/plan/delta', { itemId: 'plan', delta: '\n\n最终步骤。' }); h.context.renderTurn(turn, view);
  assert.equal(plan.content.children[0], code);
  assert.equal(code.children[1].scrollLeft, 91);
  h.event('item/completed', { item: { id: 'plan', type: 'plan', text: itemText(turn.items.get('plan')) } });
  h.context.renderTurn(turn, view);
  assert.equal(plan.planTitle.textContent, '计划');
  assert.equal(plan.planOpen.hidden, false);
  assert.equal(plan.planDownload.hidden, false);
  assert.equal(plan.planPreviewOpen.hidden, false);
  plan.planPreviewOpen.listeners.get('click')();
  assert.equal(opened.length, 1);
  assert.equal(opened[0][1], itemText(turn.items.get('plan')));
  assert.equal(answer.actions.element.hidden, true, 'a finished plan does not finish the normal response');
  h.context.fileBrowser.isPlanOpen = key => key === 'thread:turn';
  view.revision = -1;
  h.context.renderTurn(turn, view);
  assert.equal(plan.element.classList.contains('is-open'), true);
  assert.equal(plan.planOpen.getAttribute('aria-label'), '关闭计划侧栏');
  assert.equal(plan.planOpen.getAttribute('aria-expanded'), 'true');
  h.context.fileBrowser.isPlanOpen = () => false;
  view.revision = -1;
  h.context.renderTurn(turn, view);
  assert.equal(plan.element.classList.contains('is-open'), false);
  assert.equal(plan.planOpen.getAttribute('aria-label'), '在侧栏打开计划');
});

test('plan download uses the latest complete Markdown without trimming or preview truncation', async t => {
  const h = harness(t), view = h.turnView(), blobs = [], downloads = [], revoked = [];
  h.context.Blob = Blob;
  h.context.URL = { createObjectURL: blob => { blobs.push(blob); return 'blob:plan'; }, revokeObjectURL: url => revoked.push(url) };
  const create = h.context.document.createElement;
  h.context.document.createElement = tag => {
    const element = create(tag);
    if (tag === 'a') element.click = () => downloads.push({ href: element.href, download: element.download });
    return element;
  };
  h.event('item/started', { item: { id: 'plan', type: 'plan', text: '# 开始' } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const raw = ' \n# 完整计划\n\n' + '保留全文和空白。\n'.repeat(200) + '\n```js\n  run();\n```\n\n';
  h.event('item/completed', { item: { id: 'plan', type: 'plan', text: raw } });
  h.context.renderTurn(turn, view);
  view.items.get('plan').planDownload.listeners.get('click')();
  assert.equal(await blobs[0].text(), raw);
  assert.equal(blobs[0].type, 'text/markdown;charset=utf-8');
  assert.deepEqual(downloads, [{ href: 'blob:plan', download: 'PLAN.md' }]);
  assert.deepEqual(revoked, ['blob:plan']);
});

test('stopped partial plans remain readable and copyable without an implementation action', t => {
  const h = harness(t);
  for (const status of ['interrupted', 'failed']) {
    h.context.state = createThreadState('thread');
    const view = h.turnView();
    h.event('item/started', { item: { id: 'plan', type: 'plan', text: '# 尚未写完的计划\n\n部分步骤' } });
    const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
    h.event('turn/completed', { turn: { id: 'turn', status, items: [] } }); h.context.renderTurn(turn, view);
    const plan = view.items.get('plan');
    assert.equal(plan.planOpen.hidden, false);
    assert.equal(plan.planDownload.hidden, false);
    assert.equal(plan.actions.element.hidden, false);
    assert.equal(plan.planFooter.hidden, true);
    // Terminal history snapshots mark their loaded items complete, including a
    // proposal cut short by interruption. That marker must not offer execution.
    turn.items.get('plan')._complete = true; turn.items.get('plan').revision++; turn.revision++;
    h.context.renderTurn(turn, view);
    assert.equal(plan.planFooter.hidden, true);
  }
});

test('completed, interrupted, and failed turns expose an unfinished assistant code fence without new item content', t => {
  const h = harness(t);
  for (const status of ['completed', 'interrupted', 'failed']) {
    h.context.state = createThreadState('thread');
    const view = h.turnView();
    h.event('item/started', { item: { id: 'answer', type: 'agentMessage', text: '```js\npartial()' } });
    const turn = h.context.state.turns.get('turn');
    h.context.renderTurn(turn, view);
    const itemView = view.items.get('answer');
    assert.equal(itemView.codeActions[0].element.hidden, true);
    assert.equal(itemView.actions.element.hidden, true);
    h.event('turn/completed', { turn: { id: 'turn', status, items: [] } });
    h.context.renderTurn(turn, view);
    assert.equal(itemView.codeActions[0].element.hidden, false, status);
    assert.equal(itemView.actions.element.hidden, false, status);
  }
});

test('scrolling away from the latest items preserves the work disclosure across streaming and completion', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'user', type: 'userMessage', content: [{ type: 'text', text: '检查对话渲染' }] } });
  h.event('item/completed', { item: { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '正在检查。' } });
  h.event('item/completed', { item: { id: 'command', type: 'commandExecution', command: '检查布局', status: 'completed' } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '回答开头。' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const answer = view.items.get('answer');
  assert.equal(view.activity.body.hidden, true);

  // Scrolling up freezes the item window. It must not open work on the next delta.
  view.itemLatest = false;
  h.event('item/agentMessage/delta', { itemId: 'answer', delta: ' 后续回答。' });
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, true);
  assert.equal(answer.actions.element.hidden, true);

  view.activity.toggle.listeners.get('click')();
  assert.equal(view.activity.body.hidden, false);
  view.itemLatest = true;
  h.event('item/agentMessage/delta', { itemId: 'answer', delta: ' 再次追加。' });
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, false, 'returning to the latest items keeps the user choice');

  view.activity.toggle.listeners.get('click')();
  view.itemLatest = false;
  h.event('item/completed', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '完整回答。' } });
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, true);
  assert.equal(answer.actions.element.hidden, true, 'item completion keeps the turn running');
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, true);
  assert.equal(answer.actions.element.hidden, false);
});

test('a normal turn separates working messages and grouped tools from the final answer, with no early answer toolbar', async t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'user', type: 'userMessage', content: [{ type: 'text', text: '检查页面' }] } });
  h.event('item/completed', { item: { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '我先检查页面。' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  assert.equal(view.thinking.hidden, false, 'a completed fragment still leaves the turn working');
  for (const id of ['command-a', 'command-b']) {
    h.event('item/completed', { item: { id, type: 'commandExecution', command: '检查文件', status: 'completed' } });
  }
  h.event('item/started', { item: { id: 'thought', type: 'reasoning', summary: ['**核对布局**\n\n正在核对内容。'] } });
  h.context.renderTurn(turn, view);
  const group = view.toolGroups.get('command-a');
  assert.equal(group.label.textContent, '正在核对内容。');
  assert.equal(group.element.dataset.state, 'thinking');
  assert.equal(group.element.classList.contains('is-running'), true);
  assert.deepEqual(group.body.children.map(element => element.dataset.itemId), ['command-a', 'command-b']);
  assert.equal(view.thinking.hidden, true, 'the group owns the thinking status');
  assert.equal(view.items.has('thought'), false, 'ordinary reasoning contributes a heading, not a separate card');
  h.event('item/completed', { item: { id: 'thought', type: 'reasoning', summary: ['**核对布局**\n\n已核对内容。'] } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '最终回答' } });
  h.context.renderTurn(turn, view);
  const answer = view.items.get('answer');
  assert.equal(view.activity.body.hidden, true, 'final answer starts outside the collapsed working history');
  assert.equal(answer.element.parentElement, view.element);
  assert.equal(answer.actions.element.hidden, true);
  assert.equal(answer.more.hidden, true);
  assert.equal(answer.element.querySelectorAll('.message-label').length, 0, 'the native transcript has no repeated Codex role heading');
  h.event('item/completed', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '最终回答' } });
  h.context.renderTurn(turn, view);
  assert.equal(answer.actions.element.hidden, true, 'item completion still does not complete the turn');
  const revision = turn.items.get('answer').revision;
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(turn.items.get('answer').revision, revision);
  assert.equal(answer.actions.element.hidden, false);
  assert.equal(answer.more.hidden, false);
  const menus = []; h.context.navigation = { openTurnMenu: (...args) => menus.push(args) };
  answer.more.listeners.get('click')();
  assert.equal(menus[0][1], 'turn'); assert.equal(menus[0][2], answer.more);
  assert.equal(view.items.get('progress').more.hidden, true);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  await h.click(answer.actions); assert.deepEqual(h.writes, ['最终回答']);
  view.activity.toggle.listeners.get('click')();
  assert.equal(view.activity.body.hidden, false);
  assert.equal(view.activity.toggle.getAttribute('aria-expanded'), 'true');
  assert.deepEqual(view.activity.body.children.map(element => element.dataset.itemId || element.className), ['progress', 'activity-group']);
  turn.revision++;
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, false, 'later renders preserve the reader’s expansion');
  assert.equal(view.toolGroups.get('command-a'), group, 'unmodified tool DOM and expansion state survive');
});

test('restored running messages, reasoning, and final fragments use the same rendering as a live turn', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'inProgress', items: [
    { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '进展', completedAtMs: 1 },
    { id: 'thought', type: 'reasoning', summary: ['**标题**\n\n思考摘要'], completedAtMs: 2 },
    { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '回答仍未结束', completedAtMs: 3 },
  ] }] });
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  assert.equal(view.items.get('answer').actions.element.hidden, true);
  assert.equal(view.activity.body.hidden, true);
  assert.equal(view.thinking.hidden, true);
});

test('adaptive answer rendering flushes pending Markdown on item completion and keeps answer actions tied to the turn', async t => {
  const h = harness(t), view = h.turnView(); h.context.motionPreference.matches = false;
  const initial = '```js\nconst first = 1;';
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: initial } });
  const turn = h.context.state.turns.get('turn');
  h.context.scheduleRender = () => h.context.renderTurn(turn, view);
  h.context.renderTurn(turn, view);
  const itemView = view.items.get('answer');
  const delta = '\n// ' + '继续生成 '.repeat(30) + '\n```\n\n最终正文。';
  h.event('item/agentMessage/delta', { itemId: 'answer', delta }); h.context.renderTurn(turn, view);
  assert.equal(itemText(turn.items.get('answer')), initial + delta, 'the source state is never delayed');
  assert.equal(itemView.textStream.getSnapshot().text, initial);
  assert.equal(itemView.codeActions[0].element.hidden, true);
  h.clock.advance(66);
  assert.ok(itemView.textStream.getSnapshot().text.length > initial.length);
  assert.ok(itemView.textStream.getSnapshot().text.length < initial.length + delta.length);
  assert.equal(itemView.actions.element.hidden, true);
  h.event('item/completed', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: initial + delta } });
  h.context.renderTurn(turn, view);
  assert.equal(itemView.textStream, null);
  assert.equal(h.clock.pending, 0); assert.equal(h.context.textRepaints.size, 0);
  assert.ok(h.html.at(-1).includes('最终正文。'));
  assert.equal(itemView.codeActions[0].element.hidden, false);
  assert.equal(itemView.actions.element.hidden, true);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(itemView.actions.element.hidden, false);
  await h.click(itemView.actions); assert.deepEqual(h.writes, [initial + delta]);
});

test('commentary and plans bypass the adaptive answer buffer, while a motion change flushes an active answer', t => {
  const h = harness(t), view = h.turnView(); h.context.motionPreference.matches = false;
  for (const item of [
    { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '中途说明' },
    { id: 'plan', type: 'plan', text: '计划正文' },
    { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '初始回答' },
  ]) h.event('item/started', { item });
  const turn = h.context.state.turns.get('turn');
  h.context.scheduleRender = () => h.context.renderTurn(turn, view);
  h.context.renderTurn(turn, view);
  assert.equal(view.items.get('progress').textStream, null);
  assert.equal(view.items.get('plan').textStream, null);
  h.event('item/agentMessage/delta', { itemId: 'answer', delta: ' 后续文字 '.repeat(40) }); h.context.renderTurn(turn, view);
  assert.equal(h.context.textRepaints.size, 1); assert.ok(h.clock.pending > 0);
  h.context.motionPreference.matches = true;
  for (const repaint of h.context.textRepaints) repaint();
  assert.equal(view.items.get('answer').textStream, null);
  assert.equal(h.context.textRepaints.size, 0); assert.equal(h.clock.pending, 0);
  // The harness records HTML before DOMPurify consumes the temporary text markers.
  assert.equal(h.html.at(-1).replace(/<\/?span(?: data-message-text)?>/g, ''), marked.parse(itemText(turn.items.get('answer'))));
});

test('stopping or failing a buffered answer reveals its full source and cancels later rendering', t => {
  const h = harness(t); h.context.motionPreference.matches = false;
  for (const status of ['interrupted', 'failed']) {
    h.context.state = createThreadState('thread');
    const view = h.turnView(), initial = '初始正文。', delta = ' 最后收到的正文。'.repeat(40);
    h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: initial } });
    const turn = h.context.state.turns.get('turn');
    h.context.scheduleRender = () => h.context.renderTurn(turn, view);
    h.context.renderTurn(turn, view);
    const answer = view.items.get('answer');
    assert.equal(answer.content.classList.contains('has-text-animation'), true);
    h.event('item/agentMessage/delta', { itemId: 'answer', delta }); h.context.renderTurn(turn, view);
    assert.equal(answer.textStream.getSnapshot().text, initial);
    assert.ok(h.clock.pending > 0);
    h.event('turn/completed', { turn: { id: 'turn', status, items: [] } }); h.context.renderTurn(turn, view);
    assert.equal(itemText(turn.items.get('answer')), initial + delta);
    assert.ok(h.html.at(-1).includes(delta), status);
    assert.equal(answer.content.classList.contains('has-text-animation'), false, status);
    assert.equal(answer.textStream, null); assert.equal(answer.actions.element.hidden, false);
    assert.equal(h.clock.pending, 0); assert.equal(h.context.textRepaints.size, 0);
    const count = h.html.length; h.clock.advance(1000);
    assert.equal(h.html.length, count, 'no old frame redraws after the terminal state');
  }
});

test('restored terminal answers show the complete Markdown without a fade controller', t => {
  const h = harness(t); h.context.motionPreference.matches = false;
  for (const status of ['completed', 'interrupted', 'failed']) {
    h.context.state = createThreadState('thread');
    const text = '**历史正文** 已完整保存。', view = h.turnView();
    mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status, items: [
      { id: 'answer', type: 'agentMessage', phase: 'final_answer', text },
    ] }] });
    h.context.renderTurn(h.context.state.turns.get('turn'), view);
    const answer = view.items.get('answer');
    assert.equal(answer.textFade, undefined, status);
    assert.equal(answer.content.classList.contains('has-text-animation'), false);
    assert.equal(h.html.at(-1), marked.parse(text));
    assert.equal(h.clock.pending, 0);
  }
});

test('read-only agent answers repaint with their own source and release callbacks when the item disappears', t => {
  const h = harness(t), view = h.turnView(); h.context.motionPreference.matches = false;
  const owner = createThreadState('agent');
  applyEvent(owner, { method: 'item/started', params: { threadId: 'agent', turnId: 'child-turn',
    item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: 'Agent 初始回答' } } });
  const turn = owner.turns.get('child-turn'); let repaints = 0;
  view.context = { owner, readOnly: true, render() { repaints++; h.context.renderTurn(turn, view); } };
  h.context.renderTurn(turn, view);
  applyEvent(owner, { method: 'item/agentMessage/delta', params: { threadId: 'agent', turnId: 'child-turn', itemId: 'answer', delta: ' Agent 后续回答'.repeat(20) } });
  h.context.renderTurn(turn, view);
  assert.equal(view.items.get('answer').textStream.streamId, 'agent:answer');
  h.clock.advance(66); assert.equal(repaints, 1);
  assert.equal(h.context.state.order.length, 0);
  turn.items.delete('answer'); turn.order = []; turn.revision++;
  h.context.renderTurn(turn, view);
  assert.equal(h.clock.pending, 0); assert.equal(h.context.textRepaints.size, 0);
  h.clock.advance(1000); assert.equal(repaints, 1);
});

test('native command activity updates an existing group through streaming, completion and history restore', t => {
  const h = harness(t), view = h.turnView();
  const read = { id: 'read', type: 'commandExecution', command: 'head public/app.mjs', cwd: '/project', status: 'completed',
    commandActions: [{ type: 'read', command: 'head public/app.mjs', name: 'app.mjs', path: 'public/app.mjs' }], aggregatedOutput: 'original output' };
  const search = { id: 'search', type: 'commandExecution', command: 'rg renderTurn public', cwd: '/project', status: 'inProgress',
    commandActions: [{ type: 'search', command: 'rg renderTurn public', query: 'renderTurn', path: 'public' }] };
  h.event('item/completed', { item: read }); h.event('item/started', { item: search });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const group = view.toolGroups.get('read');
  assert.equal(group.label.textContent, '正在搜索 renderTurn（public）');
  assert.equal(view.items.get('read').element.children[0].getAttribute('aria-label'), '已读取 app.mjs');
  group.element.open = true;
  const itemView = view.items.get('read');
  assert.equal(itemView.element.querySelectorAll('details').length, 0);
  itemView.element.querySelectorAll('.command-read-path')[0].listeners.get('click')();
  assert.deepEqual(h.opened, [['/project/public/app.mjs']]);
  h.event('item/completed', { item: { ...search, status: 'completed', exitCode: 1 } });
  h.context.renderTurn(turn, view);
  assert.equal(group.label.textContent, '正在搜索 renderTurn（public） · 有失败');
  assert.equal(view.toolGroups.get('read'), group);
  assert.equal(group.element.open, true);
  assert.equal(view.items.get('search').element.children[0].getAttribute('aria-label'), '已搜索 renderTurn（public）');
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(group.label.textContent, '已读取 1 个文件、搜索 1 次 · 有失败');
  assert.equal(group.element.classList.contains('is-running'), false);
  const restored = createThreadState('thread');
  mergeSnapshot(restored, { turns: [{ id: 'turn', status: 'completed', items: [read, { ...search, status: 'completed', exitCode: 1 }] }] });
  h.context.state = restored; const restoredView = h.turnView(); h.context.renderTurn(restored.turns.get('turn'), restoredView);
  assert.equal(restoredView.toolGroups.get('read').label.textContent, group.label.textContent);
});

test('an interrupted partial answer keeps its working history expanded and exposes only that answer’s copy action', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/completed', { item: { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '开始处理' } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '回答到这里' } });
  h.event('turn/completed', { turn: { id: 'turn', status: 'interrupted', items: [] } });
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.activity.body.hidden, false);
  assert.equal(view.activity.toggle.hidden, true);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  assert.equal(view.items.get('answer').actions.element.hidden, false);
});

test('copy selection uses the full turn when history navigation has opened an earlier activity page', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'completed', items: [
    { id: 'progress', type: 'agentMessage', phase: 'commentary', text: '早先进展' },
    ...Array.from({ length: 70 }, (_, i) => ({ id: `tool-${i}`, type: 'commandExecution', command: `检查 ${i}`, status: 'completed' })),
    { id: 'answer', type: 'agentMessage', text: '最终回答，兼容无 phase 的旧记录' },
  ] }] });
  view.itemLatest = false; view.itemStart = 0; view.activityExpanded = true;
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.items.has('answer'), false);
  assert.equal(view.items.get('progress').actions.element.hidden, true);
  assert.equal(view.activity.body.hidden, false, 'reading an earlier item window keeps it visible');
  assert.equal(view.itemHistory.hidden, true, 'the oldest local window has no earlier-item boundary');
  assert.equal(view.itemLatestButton.hidden, false);
});

test('folding a long tool history keeps its loaded opening user message next to the final response', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'completed', items: [
    { id: 'opening', type: 'userMessage', content: [{ type: 'text', text: '检查长对话' }] },
    ...Array.from({ length: 95 }, (_, index) => ({ id: `tool-${index}`, type: 'commandExecution', command: '检查文件', status: 'completed' })),
    { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '检查完成' },
  ] }] });
  h.context.renderTurn(h.context.state.turns.get('turn'), view);
  assert.equal(view.activity.body.hidden, true);
  assert.equal(view.items.get('opening').element.parentElement, view.element);
  assert.equal(view.items.get('answer').element.parentElement, view.element);
  assert.equal(view.items.size, 61, 'opening context is retained alongside the bounded 60-item activity window');
  assert.equal(view.toolGroups.get('tool-0').label.textContent, '已执行 95 个命令', 'the summary counts the known group while its details use a bounded window');
});

test('pending tools stay visible beside an early final response, and waiting for input suppresses generic thinking', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'tool', type: 'commandExecution', command: '运行检查', status: 'inProgress' } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '已经得到结果' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, false);
  assert.equal(view.thinking.hidden, true);
  h.event('item/completed', { item: { id: 'tool', type: 'commandExecution', command: '运行检查', status: 'completed' } });
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, true);
  h.context.state = createThreadState('thread');
  h.event('turn/started', { turn: { id: 'turn', status: 'inProgress', items: [] } });
  const blockedView = h.turnView(), waitingTurn = h.context.state.turns.get('turn');
  h.context.renderTurn(waitingTurn, blockedView);
  assert.equal(blockedView.thinking.hidden, false);
  const revision = waitingTurn.revision;
  h.event('workbench/request', { id: 'request', method: 'item/tool/requestUserInput', params: { turnId: 'turn' } });
  assert.equal(waitingTurn.revision, revision);
  h.context.renderTurn(waitingTurn, blockedView);
  assert.equal(blockedView.thinking.hidden, true);
  h.event('serverRequest/resolved', { requestId: 'request' });
  h.context.renderTurn(waitingTurn, blockedView);
  assert.equal(blockedView.thinking.hidden, false);
});

test('stopping a turn clears a tool’s running indicator without requiring a late item completion', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'tool', type: 'commandExecution', command: '尚在执行', status: 'inProgress' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const tool = view.items.get('tool');
  const shell = tool.element.children[0];
  assert.equal(shell.classList.contains('is-running'), true);
  h.event('turn/completed', { turn: { id: 'turn', status: 'interrupted', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(shell.classList.contains('is-running'), false);
  assert.equal(shell.querySelectorAll('.command-result-footer')[0].textContent, '已停止');
  assert.equal(view.toolGroups.size, 0, 'the stopped single command becomes a standalone row');
  assert.equal(view.activity.body.hidden, false);
});

test('ordinary reasoning updates one plain-text status heading and preserves summary data without rendering raw content', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'reasoning', type: 'reasoning', summary: [], content: [] } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const thinking = view.thinking;
  assert.equal(view.thinkingStatus.label.textContent, '思考中');
  assert.equal(thinking.hidden, false);
  h.event('item/reasoning/summaryTextDelta', { itemId: 'reasoning', summaryIndex: 0, delta: '**Checking**\n\nVisible **summary** body\n<!-- private marker -->' });
  h.event('item/reasoning/textDelta', { itemId: 'reasoning', contentIndex: 0, delta: 'PRIVATE RAW CONTENT' });
  h.context.renderTurn(turn, view);
  assert.equal(view.thinking, thinking);
  assert.equal(view.thinkingStatus.label.textContent, 'Visible summary body');
  assert.equal(view.thinkingStatus.highlight.textContent, 'Visible summary body');
  assert.equal(view.items.has('reasoning'), false);
  assert.equal(h.html.length, 0, 'the ordinary transcript does not mount reasoning Markdown');
  h.event('item/completed', { item: { id: 'reasoning', type: 'reasoning', summary: ['Final title', 'Authoritative final body'], content: ['PRIVATE RAW CONTENT'] } });
  h.context.renderTurn(turn, view);
  assert.equal(view.thinkingStatus.label.textContent, 'Authoritative final body');
  assert.equal(thinking.hidden, false, 'item completion leaves the turn thinking between activities');
  assert.deepEqual(reasoningSummary(turn.items.get('reasoning')), ['Final title', 'Authoritative final body']);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(thinking.hidden, true);
  assert.equal(view.activity.element.hidden, true, 'reasoning alone creates no empty work disclosure');
});

test('restored reasoning uses the latest nonempty heading, hides at blocking or stop, and never creates historical cards', t => {
  const h = harness(t), view = h.turnView();
  mergeSnapshot(h.context.state, { turns: [{ id: 'turn', status: 'inProgress', items: [
    { id: 'heading', type: 'reasoning', summary: ['### A title\n\n- **Review [page](https://example.com) and `code()`**'], completedAtMs: 0 },
    { id: 'raw', type: 'reasoning', summary: ['<!-- hidden marker -->'], content: ['PRIVATE RAW CONTENT'] },
  ] }] });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  assert.equal(view.thinkingStatus.label.textContent, 'Review page and code()');
  assert.equal(view.thinking.hidden, false);
  assert.equal(view.items.size, 0);
  h.context.state.requests.set('request', {}); h.context.renderTurn(turn, view);
  assert.equal(view.thinking.hidden, true);
  h.context.state.requests.clear(); h.context.renderTurn(turn, view);
  assert.equal(view.thinking.hidden, false);
  h.event('turn/completed', { turn: { id: 'turn', status: 'interrupted', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(view.thinking.hidden, true);
  assert.equal(view.activity.element.hidden, true);
});

test('one tool keeps its disclosure and output through thinking, the next tool, final output and turn completion', t => {
  const h = harness(t), view = h.turnView();
  const command = { id: 'command', type: 'commandExecution', command: 'run checks', status: 'inProgress' };
  h.event('item/started', { item: command });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const group = view.toolGroups.get('command'), item = view.items.get('command');
  assert.equal(group.label.textContent, '正在执行 run checks');
  assert.equal(group.element.dataset.state, 'active');
  assert.equal(view.thinking.hidden, true);
  group.element.open = true; const shell = item.element.children[0]; shell.open = true;
  h.event('item/commandExecution/outputDelta', { itemId: 'command', delta: 'original output' });
  h.event('item/completed', { item: { ...command, status: 'completed', aggregatedOutput: 'original output' } });
  h.context.renderTurn(turn, view);
  assert.equal(group.element.dataset.state, 'thinking');
  assert.equal(group.label.textContent, '思考中');
  assert.equal(item.element.querySelectorAll('.command-output-text')[0].textContent, 'original output');
  h.event('item/started', { item: { id: 'thought', type: 'reasoning', summary: ['**Reviewing results**'] } });
  h.context.renderTurn(turn, view);
  assert.equal(group.label.textContent, 'Reviewing results');
  h.event('item/started', { item: { id: 'tool', type: 'mcpToolCall', tool: 'read_page', status: 'inProgress' } });
  h.context.renderTurn(turn, view);
  assert.equal(view.toolGroups.size, 1);
  assert.equal(view.toolGroups.get('command'), group);
  assert.equal(group.label.textContent, '正在调用 read_page');
  assert.equal(group.summary.getAttribute('aria-label'), '正在调用 read_page');
  assert.equal(group.element.open, true); assert.equal(shell.open, true);
  h.event('item/completed', { item: { id: 'tool', type: 'mcpToolCall', tool: 'read_page', status: 'completed' } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '结果' } });
  h.context.renderTurn(turn, view);
  assert.equal(group.element.dataset.state, 'summary');
  assert.equal(group.element.classList.contains('is-running'), false);
  assert.equal(group.label.textContent, '已执行 1 个命令、调用 1 次工具');
  assert.equal(view.thinking.hidden, true);
  assert.equal(view.items.get('answer').actions.element.hidden, true);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(view.items.get('answer').actions.element.hidden, false);
});

test('streamed command output preserves its text node, reading viewport and command copy while status changes', async t => {
  const h = harness(t), view = h.turnView();
  const item = { id: 'stream', type: 'commandExecution', command: '/bin/bash -lc "npm test"', status: 'inProgress', aggregatedOutput: 'first\n' };
  h.event('item/started', { item }); const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const command = view.items.get('stream').command, root = command.element, shell = root.children[0]; shell.open = true;
  shell.listeners.get('toggle')();
  const output = root.querySelectorAll('.command-output-text')[0], text = output.children[0].children[0];
  const viewport = root.querySelectorAll('.command-output')[0];
  viewport.scrollHeight = 1000; viewport.scrollTop = -200; viewport.scrollLeft = 18; viewport.listeners.get('scroll')();
  const copies = root.querySelectorAll('.message-actions');
  await copies[0].children[0].listeners.get('click')();
  assert.equal(h.writes.at(-1), 'npm test');
  h.event('item/commandExecution/outputDelta', { itemId: 'stream', delta: 'next\n' });
  viewport.scrollHeight = 1040; h.context.renderTurn(turn, view);
  assert.equal(output.children[0].children[0], text); assert.equal(text.data, 'first\nnext\n');
  assert.equal(shell.open, true); assert.equal(viewport.scrollTop, -240); assert.equal(viewport.scrollLeft, 18);
  assert.equal(copies[0].classList.contains('is-copied'), true);
  h.event('item/completed', { item: { ...item, status: 'completed', exitCode: 0, durationMs: 2345, aggregatedOutput: 'first\nnext\n' } });
  h.context.renderTurn(turn, view);
  assert.equal(root.querySelectorAll('.command-result-footer')[0].textContent, '✓ 成功');
  assert.match(root.querySelectorAll('.command-summary')[0].getAttribute('aria-label'), /^已执行命令，用时 2 秒$/);
});

test('native web searches render as plain rows, update after later activity and retain identity through turn completion', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'empty', type: 'webSearch', query: '' } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  assert.equal(view.items.size, 0);
  assert.equal(view.toolGroups.size, 0);
  h.event('item/started', { item: { id: 'search', type: 'webSearch', query: 'fallback', action: { type: 'openPage', url: 'https://example.com' } } });
  h.context.renderTurn(turn, view);
  const search = view.items.get('search'), row = search.element;
  assert.equal(row.tagName, 'DIV');
  assert.equal(row.querySelectorAll('summary').length, 0);
  assert.equal(row.querySelectorAll('pre').length, 0);
  assert.equal(row.querySelectorAll('a').length, 0);
  assert.equal(search.title.textContent, '正在搜索网页：https://example.com');
  assert.equal(row.classList.contains('is-running'), true);
  assert.equal(view.toolGroups.get('search').label.textContent, '正在搜索网页：https://example.com');
  h.event('item/completed', { item: { id: 'search', type: 'webSearch', query: 'fallback', action: { type: 'openPage', url: 'https://example.com' } } });
  h.context.renderTurn(turn, view);
  assert.equal(row.classList.contains('is-running'), true, 'native status remains positional after an item receipt');
  h.event('item/started', { item: { id: 'thought', type: 'reasoning', summary: ['**Reviewing search results**'] } });
  h.context.renderTurn(turn, view);
  assert.equal(search.title.textContent, '已搜索网页：https://example.com');
  assert.equal(row.classList.contains('is-running'), false);
  assert.equal(view.toolGroups.get('search').label.textContent, 'Reviewing search results');
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '检索完成' } });
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(view.items.get('answer').actions.element.hidden, true);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(view.items.get('search').element, row);
  assert.equal(view.items.get('answer').actions.element.hidden, false);
});

test('MCP text stays literal and annotated text is preserved alongside distinct structured results', t => {
  harness(t);
  const view = createMcpResult();
  const text = '**原文** <img src=x onerror=alert(1)>';
  view.update({ status: 'completed', result: { content: [{ type: 'text', text,
    annotations: { audience: ['user', 'assistant'], priority: 0, lastModified: '2026-10-25' } }], structuredContent: { ok: true } } });
  assert.equal(view.element.querySelectorAll('img').length, 0);
  assert.deepEqual(view.element.querySelectorAll('.mcp-block-label').map(element => element.textContent), ['plaintext', 'json']);
  assert.equal(view.element.querySelectorAll('.mcp-block-text')[0].textContent,
    `${text}\n注释：audience=user, assistant; priority=0; lastModified=2026-10-25`);
  assert.equal(view.element.querySelectorAll('.mcp-block-text')[1].textContent, '{\n  "ok": true\n}');
});

test('MCP JSON text is formatted once, while annotations, multiple blocks and different structured data remain visible', t => {
  harness(t);
  const view = createMcpResult();
  for (const content of [' {"中文":[1,2]} ', '[1,2]']) {
    const value = JSON.parse(content);
    view.update({ status: 'completed', result: { content: [{ type: 'text', text: content }], structuredContent: value } });
    assert.deepEqual(view.element.querySelectorAll('.mcp-block-text').map(element => element.textContent), [JSON.stringify(value, null, 2)]);
    assert.equal(view.element.querySelectorAll('.mcp-json').length, 1);
    assert.equal(view.element.querySelectorAll('.mcp-text').length, 0);
  }
  for (const text of ['true', '{broken']) {
    view.update({ status: 'completed', result: { content: [{ type: 'text', text }] } });
    assert.equal(view.element.querySelectorAll('.mcp-text').length, 1);
    assert.equal(view.element.querySelectorAll('.mcp-block-text')[0].textContent, text);
  }
  view.update({ status: 'completed', result: { content: [{ type: 'text', text: '{"ok":true}' }], structuredContent: { ok: false } } });
  assert.equal(view.element.querySelectorAll('.mcp-text').length, 1);
  assert.equal(view.element.querySelectorAll('.mcp-json').length, 1);
  view.update({ status: 'completed', result: { content: [{ type: 'text', text: '{"ok":true}', annotations: {} }], structuredContent: { ok: true } } });
  assert.equal(view.element.querySelectorAll('.mcp-text').length, 1, 'an explicit annotations object prevents promotion');
  view.update({ status: 'completed', result: { content: [{ type: 'text', text: '{}' }, { type: 'text', text: 'more' }] } });
  assert.equal(view.element.querySelectorAll('.mcp-text').length, 2);
  view.update({ status: 'completed', result: { content: [{ type: 'text', text: 123 }] } });
  assert.equal(view.element.querySelectorAll('.mcp-json').length, 1, 'malformed text falls back to its JSON payload');
});

const toolPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
test('MCP images open the existing preview and equivalent snapshots preserve media nodes and scroll positions', t => {
  harness(t);
  const previews = [], view = createMcpResult({ openImage: (...args) => previews.push(args) });
  const item = { id: 'tool', status: 'completed', result: { content: [
    { type: 'image', mimeType: 'image/png', data: toolPng },
    { type: 'audio', mimeType: 'audio/wav', data: 'UklGRg==' },
    { type: 'text', text: '可继续阅读的输出' },
  ] } };
  view.update(item);
  const image = view.element.querySelectorAll('img')[0], audio = view.element.querySelectorAll('audio')[0];
  const text = view.element.querySelectorAll('pre')[0]; text.scrollTop = 95;
  view.element.querySelectorAll('button')[0].listeners.get('click')();
  assert.deepEqual(previews, [[`data:image/png;base64,${toolPng}`, '工具返回的图片']]);
  assert.equal(audio.controls, true); assert.equal(audio.preload, 'metadata'); assert.equal(audio.autoplay, undefined);
  view.update({ ...structuredClone(item), _complete: true });
  assert.equal(view.element.querySelectorAll('img')[0], image);
  assert.equal(view.element.querySelectorAll('audio')[0], audio);
  assert.equal(view.element.querySelectorAll('pre')[0], text); assert.equal(text.scrollTop, 95);
  audio.listeners.get('error')();
  assert.equal(view.element.querySelectorAll('audio').length, 0);
  assert.equal(view.element.querySelectorAll('.mcp-result-note')[0].textContent, '音频无法播放');
});

test('MCP resources retain URI, MIME, annotations and body; unknown and malformed content has a readable fallback', t => {
  harness(t);
  const view = createMcpResult();
  view.update({ status: 'completed', result: { content: [
    { type: 'resource_link', name: 'fallback', title: '报告', uri: 'resource://report', annotations: { priority: 0 } },
    { type: 'resource', resource: { uri: 'resource://content', mimeType: 'text/plain', text: '正文 <script>literal</script>', annotations: { audience: ['user'] } } },
    { type: 'embedded_resource', resource: { uri: 'resource://blob', mimeType: 'application/octet-stream', blob: 'AA==' } },
    { type: 'custom_result', html: '<script>literal</script>' },
    { type: 'resource', resource: { text: 123 } },
    { type: 'image', mimeType: 'image/png', data: 'https://example.com/image.png' },
    { type: 'image', mimeType: 'image/svg+xml', data: 'PHN2Zy8+' },
    { type: 'audio', mimeType: 'text/html', data: 'PHNjcmlwdC8+' },
    null,
  ] } });
  assert.equal(view.element.querySelectorAll('.mcp-note')[0].children[0].textContent, '读取 报告\n注释：priority=0');
  assert.equal(view.element.querySelectorAll('.mcp-note')[0].title, 'resource://report');
  const resource = view.element.querySelectorAll('.mcp-resource')[0];
  assert.deepEqual(resource.children.map(element => element.textContent), [
    'URI：resource://content', 'MIME：text/plain', '注释：audience=user', '正文 <script>literal</script>',
  ]);
  assert.equal(view.element.querySelectorAll('script').length, 0);
  assert.equal(view.element.querySelectorAll('img').length, 0);
  assert.equal(view.element.querySelectorAll('audio').length, 0);
  assert.equal(view.element.querySelectorAll('a').length, 0, 'resource details do not fetch a remote resource');
  assert.ok(view.element.querySelectorAll('.mcp-json').some(element => element.children[1].textContent === 'null'));
});

test('MCP protocol and tool failures expose their actual error instead of presenting arguments as a result', t => {
  harness(t);
  const view = createMcpResult();
  const check = (item, expected) => {
    view.update(item);
    assert.equal(view.element.querySelectorAll('.mcp-block-text')[0].textContent, expected);
    assert.equal(view.element.querySelectorAll('.mcp-block-text')[0].getAttribute('role'), 'alert');
  };
  check({ error: { message: '连接已关闭' }, result: { content: [{ type: 'text', text: 'stale result' }] } }, '连接已关闭');
  check({ status: 'failed', arguments: { query: 'private' }, result: { content: [{ type: 'text', text: '请求被拒绝' }] } }, '请求被拒绝');
  check({ status: 'failed', result: { content: [], structuredContent: { code: 403 } } }, '{\n  "code": 403\n}');
  check({ status: 'failed' }, '工具执行失败');
});

test('MCP raw output is created on demand, remains complete after visible truncation and releases its DOM when closed', t => {
  harness(t);
  const view = createMcpResult(), text = '开头' + '完整结果\n'.repeat(5000) + '结尾';
  const item = { id: 'tool', server: 'fixture', tool: 'read', arguments: { path: '中文.md' }, status: 'completed', durationMs: 25,
    result: { content: [{ type: 'text', text }] } };
  view.update(item);
  assert.equal(view.element.querySelectorAll('.mcp-block-text')[0].textContent, text.slice(-OUTPUT_LIMIT));
  assert.equal(view.element.querySelectorAll('.output-truncated').length, 1);
  assert.equal(view.element.querySelectorAll('.mcp-raw-output').length, 0);
  const raw = view.element.querySelectorAll('details')[0]; raw.open = true; raw.listeners.get('toggle')();
  const output = view.element.querySelectorAll('.mcp-raw-output')[0];
  assert.equal(JSON.parse(output.textContent).result.content[0].text, text);
  assert.deepEqual(JSON.parse(output.textContent).invocation, { server: 'fixture', tool: 'read', arguments: { path: '中文.md' } });
  raw.open = false; raw.listeners.get('toggle')();
  assert.equal(view.element.querySelectorAll('.mcp-raw-output').length, 0); assert.equal(output.textContent, '');
  view.update({ status: 'inProgress', arguments: { doNotDisplayAsResult: true } });
  assert.equal(view.element.querySelectorAll('.mcp-block-text')[0].textContent, '等待结果…');
  view.update({ status: 'completed', result: { content: [] } });
  assert.equal(view.element.querySelectorAll('.mcp-block-text')[0].textContent, '工具未返回内容');
});

test('native MCP result events keep expanded media and raw details through the final answer and whole-turn completion', t => {
  const h = harness(t), view = h.turnView(), previews = [];
  h.context.attachments = { openPreview: (...args) => previews.push(args) };
  h.event('item/started', { item: { id: 'tool', type: 'mcpToolCall', server: 'fixture', tool: 'read', arguments: { path: '中文.md' }, status: 'inProgress' } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const itemView = view.items.get('tool'); itemView.element.open = true; itemView.element.listeners.get('toggle')();
  assert.equal(itemView.content.querySelectorAll('.mcp-block-text')[0].textContent, '等待结果…');
  h.event('item/completed', { item: { id: 'tool', type: 'mcpToolCall', status: 'completed', result: { content: [{ type: 'image', mimeType: 'image/png', data: toolPng }] } } });
  h.context.renderTurn(turn, view);
  const image = itemView.content.querySelectorAll('img')[0], raw = itemView.content.querySelectorAll('details')[0];
  raw.open = true; raw.listeners.get('toggle')();
  itemView.content.querySelectorAll('button')[0].listeners.get('click')();
  assert.deepEqual(previews, [[`data:image/png;base64,${toolPng}`, '工具返回的图片', 'tool:tool']]);
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '检查完成' } }); h.context.renderTurn(turn, view);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(itemView.content.querySelectorAll('img')[0], image);
  assert.equal(itemView.content.querySelectorAll('details')[0], raw); assert.equal(raw.open, true);
  assert.equal(itemView.element.open, true);
  assert.equal(JSON.parse(itemView.content.querySelectorAll('.mcp-raw-output')[0].textContent).result.content[0].data, toolPng);
});

test('a terminal turn clears an unfinished MCP wait in open details and when closed details are reopened', t => {
  const h = harness(t);
  for (const status of ['interrupted', 'failed', 'completed']) {
    h.context.state = createThreadState('thread');
    const view = h.turnView();
    h.event('item/started', { item: { id: 'tool', type: 'mcpToolCall', tool: 'read', status: 'inProgress' } });
    const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
    const itemView = view.items.get('tool');
    itemView.element.open = true; itemView.element.listeners.get('toggle')();
    assert.equal(itemView.content.querySelectorAll('.mcp-block-text')[0].textContent, '等待结果…');
    // Closing must not leave the old waiting view cached after the turn ends.
    if (status === 'completed') itemView.element.open = false;
    h.event('turn/completed', { turn: { id: 'turn', status, items: [] } }); h.context.renderTurn(turn, view);
    itemView.element.open = true; itemView.element.listeners.get('toggle')();
    assert.equal(itemView.content.querySelectorAll('.mcp-block-text')[0].textContent, '工具未返回内容');
    assert.equal(itemView.badge.classList.contains('running'), false);
  }
});

test('a completed whitespace-only plan has neither copy nor implementation actions', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'plan', type: 'plan', text: '' } });
  h.event('item/completed', { item: { id: 'plan', type: 'plan', text: ' \n\t' } });
  const turn = h.context.state.turns.get('turn');
  h.context.renderTurn(turn, view);
  const itemView = view.items.get('plan');
  assert.equal(itemView.actions.element.hidden, true);
  assert.equal(itemView.content.querySelectorAll('.implement-plan').length, 0);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } });
  h.context.renderTurn(turn, view);
  assert.equal(itemView.actions.element.hidden, true);
  assert.equal(itemView.content.querySelectorAll('.implement-plan').length, 0);
});

test('file Markdown stays undecorated and raw HTML cannot impersonate a generated code marker', async t => {
  const h = harness(t);
  const file = h.render('```js\nfile()\n```', { file: true });
  assert.equal(file.element.querySelectorAll('.message-code').length, 0);
  assert.equal(file.element.querySelectorAll('pre').length, 1);
  assert.equal(h.decorations[0][2].path, 'README.md');
  const message = h.render('<pre data-message-code="0"><code>raw HTML</code></pre>\n\n```text\nactual code\n```');
  assert.equal(message.actions.length, 1);
  assert.equal(message.element.querySelectorAll('.message-code').length, 1);
  await h.click(message.actions[0]);
  assert.deepEqual(h.writes, ['actual code']);
});

test('file changes render saved patches lazily, copy the complete diff, and retain reading through snapshots and completion', async t => {
  const h = harness(t), view = h.turnView();
  const contents = Array.from({ length: 8000 }, (_, index) => `行 ${index + 1}`).join('\n');
  const change = { path: '/project/long.txt', kind: { type: 'add' }, diff: contents };
  h.event('item/started', { item: { id: 'patch', type: 'fileChange', status: 'inProgress', changes: [change] } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const patch = view.items.get('patch').element, file = patch.querySelectorAll('details')[0];
  assert.equal(patch.querySelectorAll('.patch-diff-row').length, 0, 'closed files have no line DOM');
  assert.equal(patch.querySelectorAll('.activity-state').length, 0);
  file.open = true; file.listeners.get('toggle')();
  const viewport = patch.querySelectorAll('.patch-diff')[0];
  viewport.scrollTop = 7990 * 20; viewport.listeners.get('scroll')();
  assert.ok(patch.querySelectorAll('.patch-diff-row').length < 50);
  assert.ok(patch.querySelectorAll('.patch-line-text').some(row => row.textContent === '+行 8000'));
  const row = patch.querySelectorAll('.patch-diff-row')[0];
  const copy = patch.querySelectorAll('.message-copy')[0]; await copy.listeners.get('click')();
  assert.deepEqual(h.writes, [savedFileDiff(change)]);
  const originalScroll = viewport.scrollTop;
  h.event('item/completed', { item: { id: 'patch', type: 'fileChange', status: 'completed', changes: [{ ...change }] } });
  h.context.renderTurn(turn, view);
  assert.equal(patch.querySelectorAll('.patch-diff-row')[0], row);
  assert.equal(viewport.scrollTop, originalScroll); assert.equal(file.open, true);
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '完成' } }); h.context.renderTurn(turn, view);
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(view.items.get('patch').element, patch);
  assert.equal(file.open, true); assert.equal(viewport.scrollTop, originalScroll);
  assert.equal(view.toolGroups.size, 0, 'a summary containing one single-file patch is standalone');
  assert.equal(file.dataset.state, 'applied');
  assert.equal(patch.querySelectorAll('.patch-diff-row')[0], row);
  file.open = false; file.listeners.get('toggle')(); file.open = true; file.listeners.get('toggle')();
  assert.equal(viewport.scrollTop, originalScroll);
  viewport.clientHeight = 0; viewport.scrollTop = 0; viewport.listeners.get('scroll')();
  view.items.get('patch').patch.restoreViewport();
  viewport.clientHeight = 240; view.items.get('patch').patch.restoreViewport();
  assert.equal(viewport.scrollTop, originalScroll, 'hiding an ancestor cannot replace the last visible reading position with zero');
});

test('file approval changes update without item revisions, stop clears shimmer and file links open source separately', t => {
  const h = harness(t), view = h.turnView();
  const changes = [{ path: '/project/old.js', kind: { type: 'update', move_path: '/project/new.js' }, diff: '@@ -7 +7 @@\n-old\n+new\n' },
    { path: '/project/deleted.txt', kind: { type: 'delete' }, diff: 'removed' }];
  h.event('item/started', { item: { id: 'patch', type: 'fileChange', status: 'inProgress', changes } });
  const turn = h.context.state.turns.get('turn');
  h.context.state.requests.set('other', { method: 'item/tool/requestUserInput', params: {} });
  h.context.renderTurn(turn, view);
  const patch = view.items.get('patch').element, file = patch.querySelectorAll('details')[0];
  assert.equal(file.dataset.state, 'streaming');
  h.context.state.requests.set('approval', { method: 'item/fileChange/requestApproval', params: { itemId: 'patch' } });
  h.context.renderTurn(turn, view);
  assert.equal(file.dataset.state, 'pending', 'another blocker already existed, but the matching approval still redraws');
  assert.equal(file.classList.contains('is-running'), false);
  const link = patch.querySelectorAll('.patch-file-path')[0];
  let prevented = false;
  link.listeners.get('click')({ preventDefault() { prevented = true; }, stopPropagation() {} });
  assert.equal(prevented, true); assert.equal(Boolean(file.open), false);
  assert.deepEqual(h.opened, [['/project/new.js', { line: 7 }]]);
  assert.equal(patch.querySelectorAll('.patch-file-path')[2].disabled, true);
  h.context.state.requests.delete('approval'); h.context.renderTurn(turn, view);
  assert.equal(file.dataset.state, 'streaming');
  h.event('turn/completed', { turn: { id: 'turn', status: 'interrupted', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(file.dataset.state, 'stopped');
  assert.equal(file.classList.contains('is-running'), false);
  assert.equal(patch.querySelectorAll('.patch-file-status')[0].children[0].textContent, '已停止编辑');
});

test('collaboration actions keep disclosure and instruction reading through result updates and final collapse', t => {
  const h = harness(t), view = h.turnView();
  const item = { id: 'collab', type: 'collabAgentToolCall', tool: 'sendInput', status: 'inProgress', receiverThreadIds: ['a'],
    prompt: '核对全部原始指令\n<script>literal</script>', agentsStates: { a: { status: 'running' } } };
  h.event('item/started', { item: { id: 'started', type: 'subAgentActivity', agentThreadId: 'a', agentPath: '/root/check_ui', kind: 'started' } });
  h.event('item/started', { item });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const action = view.items.get('collab').element, notification = view.items.get('started').element;
  assert.equal(notification.tagName, 'DIV');
  assert.equal(notification.textContent, 'Check ui 开始工作');
  assert.equal(notification.querySelectorAll('.activity-state').length, 0);
  assert.equal(action.classList.contains('is-running'), true);
  assert.equal(view.thinking.hidden, true);
  action.open = true;
  const prompt = action.querySelectorAll('.agent-action-prompt')[0];
  prompt.listeners.get('click')();
  assert.equal(prompt.getAttribute('aria-expanded'), 'true'); assert.equal(prompt.textContent, item.prompt);
  h.event('item/completed', { item: { ...item, status: 'completed' } }); h.context.renderTurn(turn, view);
  assert.equal(view.items.get('collab').element, action); assert.equal(action.open, true);
  assert.equal(action.querySelectorAll('.agent-action-prompt')[0], prompt);
  assert.equal(prompt.getAttribute('aria-expanded'), 'true'); assert.equal(action.classList.contains('is-running'), false);
  assert.equal(view.thinking.hidden, false);
  h.event('item/completed', { item: { id: 'finished', type: 'subAgentActivity', agentThreadId: 'a', agentPath: '/root/check_ui', kind: 'completed' } });
  h.event('item/started', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '完成' } });
  h.context.renderTurn(turn, view);
  assert.equal(view.activity.body.hidden, true);
  assert.equal(view.items.get('finished').element.textContent, 'Check ui 已完成');
  view.activity.toggle.listeners.get('click')();
  assert.equal(action.open, true); assert.equal(prompt.getAttribute('aria-expanded'), 'true');
});

test('subagent message events use recipient text and collaboration stop clears running effects', t => {
  const h = harness(t), view = h.turnView();
  for (const [id, path] of [['parent', '/root'], ['child', '/root/code_review']]) {
    h.event('item/started', { item: { id, type: 'subAgentActivity', agentThreadId: id, agentPath: path, kind: 'interacted' } });
  }
  h.event('item/started', { item: { id: 'wait', type: 'collabAgentToolCall', tool: 'wait', status: 'inProgress', receiverThreadIds: ['child'], agentsStates: {} } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  assert.equal(view.items.get('parent').element.textContent, '已向父 Agent 发送消息');
  assert.equal(view.items.get('child').element.textContent, '已向 Code review 发送消息');
  h.event('turn/completed', { turn: { id: 'turn', status: 'interrupted', items: [] } }); h.context.renderTurn(turn, view);
  assert.equal(view.items.get('wait').element.classList.contains('is-running'), false);
  assert.equal(view.items.get('wait').element.querySelectorAll('.agent-action-label')[0].children[0].textContent, '已中断 1 个 Agent');
  assert.equal(view.activity.body.hidden, false);
});

test('hydrated agent identity updates existing rows without a turn revision and links to that agent', t => {
  const h = harness(t), identities = new Map(), opened = [];
  h.context.agentPreview = { hydrate() {}, identities, canOpen: id => identities.has(id), open: (...args) => opened.push(args) };
  h.event('turn/started', { turn: { id: 'turn', status: 'inProgress', items: [] } });
  h.event('item/completed', { item: { id: 'spawn', type: 'collabAgentToolCall', tool: 'spawnAgent', status: 'completed', receiverThreadIds: ['child'], prompt: 'Inspect UI' } });
  const turn = h.context.state.turns.get('turn'), view = h.turnView();
  h.context.renderTurn(turn, view);
  const action = view.items.get('spawn').element; action.open = true;
  identities.set('child', { id: 'child', agentNickname: 'Ada <UI>', agentRole: 'explorer' });
  h.context.agentIdentityRevision++;
  h.context.renderTurn(turn, view);
  assert.equal(view.items.get('spawn').element, action); assert.equal(action.open, true);
  const link = action.querySelectorAll('.agent-name-link').find(link => !link.hidden);
  assert.equal(link.textContent, 'Ada <UI>');
  link.listeners.get('click')();
  assert.equal(opened[0][0], 'child'); assert.equal(opened[0][1], 'Ada <UI>');
});

test('read-only agent transcript uses its own blocking state and keeps copy without main-thread actions', t => {
  const h = harness(t), child = createThreadState('child'), edits = [];
  h.context.state.requests.set('parent-approval', { method: 'item/fileChange/requestApproval', params: { itemId: 'other' } });
  h.context.messageEditor = { updateItem: (...args) => edits.push(args) };
  mergeSnapshot(child, { thread: { id: 'child' }, turns: [{ id: 'child-turn', status: 'inProgress', items: [
    { id: 'question', type: 'userMessage', content: [{ type: 'text', text: 'Inspect' }] },
    { id: 'thinking', type: 'reasoning', summary: ['Check interface'] },
  ] }] });
  const turn = child.turns.get('child-turn'), view = h.turnView(); view.context = { owner: child, readOnly: true };
  h.context.renderTurn(turn, view);
  assert.equal(view.thinking.hidden, false, 'parent approval does not block child rendering');
  assert.equal(edits.length, 0);
  applyEvent(child, { method: 'item/completed', params: { threadId: 'child', turnId: 'child-turn', item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: 'Complete' } } });
  applyEvent(child, { method: 'turn/completed', params: { threadId: 'child', turn: { id: 'child-turn', status: 'completed' } } });
  h.context.renderTurn(turn, view);
  assert.equal(view.items.get('answer').more, undefined);
  assert.equal(view.items.get('answer').actions.element.hidden, false);
  assert.equal(edits.length, 0);
});

test('compaction uses the dedicated status row and stays visible as the only work beside a finished answer', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'compact', type: 'contextCompaction', startedAtMs: 0 } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  const row = view.items.get('compact').element;
  assert.equal(row.tag, 'div'); assert.equal(row.getAttribute('role'), 'status');
  assert.equal(row.querySelectorAll('summary').length, 0);
  assert.equal(row.querySelectorAll('.context-compaction-label')[0].children[0].textContent, '正在压缩上下文 · 可能需要几分钟');
  assert.equal(view.thinking.hidden, true);
  h.event('item/completed', { item: { id: 'compact', type: 'contextCompaction' } });
  h.event('item/completed', { item: { id: 'answer', type: 'agentMessage', phase: 'final_answer', text: '继续处理完成。' } });
  h.context.renderTurn(turn, view);
  assert.equal(view.items.get('compact').element, row);
  assert.equal(view.activity.toggle.hidden, true); assert.equal(view.activity.body.hidden, false);
  assert.equal(view.items.get('answer').actions.element.hidden, true, 'item completion still waits for the turn');
  h.event('turn/completed', { turn: { id: 'turn', status: 'completed' } }); h.context.renderTurn(turn, view);
  assert.equal(row.querySelectorAll('.context-compaction-label')[0].children[0].textContent, '上下文已自动压缩');
  assert.equal(row.classList.contains('is-running'), false);
  assert.equal(view.items.get('answer').actions.element.hidden, false);
});

test('empty file-change placeholders stay out of the timeline, and oversized content has an explicit preview limit', t => {
  const h = harness(t), view = h.turnView();
  h.event('item/started', { item: { id: 'empty', type: 'fileChange', status: 'inProgress', changes: [] } });
  const turn = h.context.state.turns.get('turn'); h.context.renderTurn(turn, view);
  assert.equal(view.items.size, 0); assert.equal(view.toolGroups.size, 0);
  h.event('item/completed', { item: { id: 'large', type: 'fileChange', status: 'declined', changes: [{ path: 'huge', kind: { type: 'add' }, diff: 'x'.repeat(1048577) }] } });
  h.context.renderTurn(turn, view);
  const patch = view.items.get('large').element, file = patch.querySelectorAll('details')[0];
  file.open = true; file.listeners.get('toggle')();
  assert.equal(file.dataset.state, 'rejected');
  assert.equal(patch.querySelectorAll('.patch-preview-note')[0].textContent, '差异过大，无法预览');
  assert.equal(patch.querySelectorAll('.message-actions')[0].hidden, true);
  const binary = createFileChanges({ openFile() {}, showNotice() {} });
  binary.update({ status: 'completed', changes: [{ path: 'image.png', kind: { type: 'update' }, diff: 'Binary files a/image.png and b/image.png differ' }] }, 'completed');
  const binaryFile = binary.element.querySelectorAll('details')[0]; binaryFile.open = true; binaryFile.listeners.get('toggle')();
  assert.equal(binary.element.querySelectorAll('.patch-line-text')[0].textContent, 'Binary files a/image.png and b/image.png differ');
  assert.equal(binary.element.querySelectorAll('.patch-diff')[0].classList.contains('is-fallback'), true);
  assert.equal(binary.element.querySelectorAll('.patch-line-number').every(number => number.textContent === ''), true);
});
