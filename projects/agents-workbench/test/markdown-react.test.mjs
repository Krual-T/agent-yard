import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { marked, Marked } from 'marked';
import createDOMPurify from 'dompurify';
import { flushSync } from 'react-dom';
import { loadReactModule } from './load-react.mjs';
import { createCodeHighlight } from '../public/code-highlighting.mjs';
import { createTextFade } from '../public/text-fade.mjs';

const { createMarkdownRenderer } = await loadReactModule(new URL('../src/Markdown.tsx', import.meta.url));
const { createUserMessageText } = await loadReactModule(new URL('../src/UserMessage.tsx', import.meta.url));
const idleDom = new JSDOM('<!doctype html><body></body>');
globalThis.window = idleDom.window;
globalThis.document = idleDom.window.document;

function setup(t) {
  const dom = new JSDOM('<!doctype html><html><body><main></main><aside>Outside</aside></body></html>');
  const document = dom.window.document, root = document.querySelector('main');
  const originals = ['window', 'document', 'navigator', 'ResizeObserver'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]);
  Object.defineProperties(globalThis, {
    window: { configurable: true, value: dom.window }, document: { configurable: true, value: document },
    navigator: { configurable: true, value: { clipboard: { writeText: async text => { writes.push(text); } } } },
    ResizeObserver: { configurable: true, value: class { observe() {} disconnect() {} } },
  });
  const warnings = [], writes = [], highlights = [], actions = [], disposers = [];
  t.mock.method(console, 'error', (...args) => warnings.push(args.map(String).join(' ')));
  const renderer = createMarkdownRenderer({ marked, Marked, purify: createDOMPurify(dom.window), decorate() {}, showNotice() {},
    createHighlight: () => {
      const highlight = createCodeHighlight({ document, load: async () => ({ loadCodeLanguage: async () => null }) });
      highlights.push(highlight); return highlight;
    },
  });
  t.after(() => {
    renderer.dispose(root);
    for (const dispose of disposers) dispose();
    for (const action of actions) action.dispose();
    for (const highlight of highlights) highlight.dispose();
    for (const [key, descriptor] of originals) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key];
    }
    dom.window.close();
    assert.deepEqual(warnings, [], 'React renders without DOM ownership or attribute warnings');
  });
  return { dom, document, root, renderer, actions, writes, disposers,
    render: (text, context = {}) => renderer.render(root, text, undefined, { actions, ...context }),
  };
}

test('React Markdown preserves real sanitized semantic HTML, Unicode code and safe attributes', async t => {
  const h = setup(t);
  h.render('# 标题\n\n**粗体** [文档](https://example.com)\n\n| 项 | 值 |\n|---|---|\n| 中文 | 👋 |\n\n```js\nconst x = "<中文>&";  \n```\n\n<script>alert(1)</script><img src="x" onerror="alert(1)"><a href="javascript:alert(1)">危险</a><div style="color:red">正文</div>');
  assert.equal(h.root.querySelector('h1').textContent, '标题');
  assert.equal(h.root.querySelector('strong').textContent, '粗体');
  assert.equal(h.root.querySelectorAll('td').length, 2);
  assert.equal(h.root.querySelector('a').target, '_blank');
  assert.equal(h.root.querySelector('code').textContent, 'const x = "<中文>&";  \n');
  assert.equal(h.root.querySelector('script, [onerror], [style]'), null);
  assert.equal(h.root.querySelector('a[href^="javascript:"]'), null);
  await h.actions[0].copy(); flushSync(() => {});
  assert.deepEqual(h.writes, ['const x = "<中文>&";  ']);
});

test('growing prose retains forward and backward selections, including an outside endpoint', t => {
  const h = setup(t), selection = h.document.getSelection();
  h.render('Hello world', { streaming: true });
  const text = h.root.querySelector('p').firstChild;
  selection.setBaseAndExtent(text, 6, text, 11);
  h.render('Hello world continues', { streaming: true });
  assert.equal(selection.toString(), 'world');
  assert.equal(selection.anchorOffset, 6); assert.equal(selection.focusOffset, 11);
  selection.setBaseAndExtent(text, 11, text, 6);
  h.render('Hello world continues again', { streaming: false });
  assert.equal(selection.toString(), 'world');
  assert.equal(selection.anchorOffset, 11); assert.equal(selection.focusOffset, 6);
  const outside = h.document.querySelector('aside').firstChild;
  selection.setBaseAndExtent(text, 6, outside, 3);
  h.render('Hello world continues again.');
  assert.equal(selection.anchorNode, text); assert.equal(selection.anchorOffset, 6);
  assert.equal(selection.focusNode, outside); assert.equal(selection.focusOffset, 3);
});

test('streamed code retains nodes, both scroll axes, button focus and a pending clipboard request', async t => {
  const h = setup(t);
  let finish;
  navigator.clipboard.writeText = text => { h.writes.push(text); return new Promise(resolve => { finish = resolve; }); };
  const original = '```js\n' + 'longLine();\n'.repeat(30) + '```\n\nProse';
  h.render(original, { streaming: true });
  const pre = h.root.querySelector('pre'), code = pre.firstChild, text = code.firstChild;
  const button = h.root.querySelector('button');
  pre.scrollLeft = 90; pre.scrollTop = 144; button.focus();
  let copying;
  flushSync(() => { copying = h.actions[0].copy(); });
  h.render(original + ' continues', { streaming: true });
  assert.equal(h.root.querySelector('pre'), pre); assert.equal(pre.firstChild, code); assert.equal(code.firstChild, text);
  assert.equal(pre.scrollLeft, 90); assert.equal(pre.scrollTop, 144);
  assert.equal(h.document.activeElement, button); assert.equal(button.disabled, true);
  finish(); await copying; flushSync(() => {});
  h.render(original + ' completed', { streaming: false });
  assert.equal(h.root.querySelector('button'), button); assert.equal(button.getAttribute('aria-label'), '已复制');
  assert.equal(h.writes.length, 1);
});

test('React adopts fade identities so moved paragraphs and settled words keep their state', t => {
  const h = setup(t), fade = createTextFade(h.root, { document: h.document, now: () => 100, segmenter: null });
  h.disposers.push(() => fade.dispose());
  h.render('Hello world.', { streaming: true, animate: true, adaptive: true, fade });
  const paragraph = h.root.querySelector('p'), word = paragraph.firstChild;
  word.dispatchEvent(new h.dom.window.Event('animationend', { bubbles: true }));
  h.render('Hello world. Continues.', { streaming: true, animate: true, adaptive: true, fade });
  assert.equal(h.root.querySelector('p'), paragraph); assert.equal(paragraph.firstChild, word);
  assert.equal(word.classList.contains('is-fading'), false);
  h.render('Introduction.\n\nHello world. Continues.', { streaming: true, animate: true, adaptive: true, fade });
  assert.equal(h.root.querySelectorAll('p')[1], paragraph); assert.equal(paragraph.firstChild, word);
  h.render('Introduction.\n\nHello world. Continues. End.', { streaming: false, animate: false, adaptive: true, fade });
  assert.equal(h.root.querySelectorAll('p')[1], paragraph); assert.equal(h.root.querySelector('.is-fading'), null);
  assert.equal(h.root.classList.contains('has-text-animation'), false);
});

test('failed local images keep their fallback through streaming and recover for a different source', t => {
  const h = setup(t);
  h.render('![说明](first.png)\n\nText', { streaming: true });
  flushSync(() => h.root.querySelector('img').dispatchEvent(new h.dom.window.Event('error')));
  h.render('![说明](first.png)\n\nText continues', { streaming: true });
  assert.equal(h.root.querySelector('img'), null);
  assert.equal(h.root.querySelector('.image-unavailable').textContent, '说明');
  h.render('![新图](second.png)\n\nText continues', { streaming: false });
  assert.equal(h.root.querySelector('img').getAttribute('src'), 'second.png');
});

test('file viewer can release Markdown, show native source, and mount another Markdown without stale roots', t => {
  const h = setup(t);
  h.renderer.render(h.root, '# File\n\nFirst');
  h.renderer.dispose(h.root);
  h.root.append(h.document.createTextNode('source'));
  h.renderer.render(h.root, '# New\n\nSecond');
  assert.equal(h.root.querySelector('h1').textContent, 'New');
  assert.equal(h.root.textContent.includes('source'), false);
  h.renderer.dispose(h.root); h.renderer.dispose(h.root);
  assert.equal(h.root.childNodes.length, 0);
});

test('user Markdown renders in its parent React tree and keeps exact code through user updates', t => {
  const h = setup(t);
  const user = createUserMessageText({ renderContent: text => h.renderer.content(text, undefined, { role: 'user', actions: h.actions }) });
  h.root.append(user.element); h.disposers.push(() => user.dispose());
  user.update('**要求**\n\n```js\nconst 中文 = "👋";\n```');
  const pre = h.root.querySelector('pre'); pre.scrollLeft = 37;
  user.update('**要求**\n\n```js\nconst 中文 = "👋";\n```\n\n追加要求');
  assert.equal(h.root.querySelector('pre'), pre); assert.equal(pre.scrollLeft, 37);
  assert.equal(h.root.querySelector('strong').textContent, '要求');
  assert.equal(h.root.querySelector('code').textContent, 'const 中文 = "👋";\n');
});
