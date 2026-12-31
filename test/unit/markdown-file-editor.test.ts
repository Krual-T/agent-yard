import assert from 'node:assert/strict';
import test from 'node:test';
import { markdown } from '@codemirror/lang-markdown';
import { ensureSyntaxTree, syntaxTree } from '@codemirror/language';
import { EditorState, type TransactionSpec } from '@codemirror/state';
import { EditorView, ViewPlugin, type Decoration, type WidgetType } from '@codemirror/view';
import { GFM } from '@lezer/markdown';
import { fencedCodeLanguage, fileMath, renderedMarkdown, scanInlineMathEnd } from '../../packages/web-ui/src/features/markdown/markdown-file-editor.ts';

test('Math scans return exclusive document offsets and respect delimiter and line boundaries', () => {
  for (const source of ['$x^2$', '$$a+b$$', '\\(y\\)', '\\[z\\]', '$$a\nb$$', '\\[a\nb\\]'])
    assert.equal(scanInlineMathEnd('a ' + source + ' end', 2), 2 + source.length, source);
  for (const source of ['$ x$', '$x $', '$x$2', '$x\ny$', '\\(x\ny\\)', '$PATH', '$$x', '\\[z',
    '$$' + 'x'.repeat(4097) + '$$', '\\[' + 'x'.repeat(4097) + '\\]'])
    assert.equal(scanInlineMathEnd(source, 0), -1, source.slice(0, 20));
});

test('20,000 unmatched $PATH openers scan in under 20 ms without backtracking', () => {
  const line = '$PATH\n', text = line.repeat(20_000);
  const results = new Float64Array(20_000);
  const start = performance.now();
  for (let i = 0; i < results.length; i++) results[i] = scanInlineMathEnd(text, i * line.length);
  const elapsed = performance.now() - start;
  assert.equal(results.findIndex(end => end !== -1), -1);
  assert.ok(elapsed < 20, `${elapsed} ms`);
});

test('Fence language uses only the first nonblank token', () => {
  assert.equal(fencedCodeLanguage('text'), 'text');
  assert.equal(fencedCodeLanguage('  python title="a"'), 'python');
  assert.equal(fencedCodeLanguage(''), '');
  assert.equal(fencedCodeLanguage(' \t'), '');
});

function editor(doc: string) {
  const extensions = renderedMarkdown(() => assert.fail('Unexpected portal mount'));
  let state = EditorState.create({ doc, extensions: [markdown({ extensions: [GFM, fileMath] }), extensions] });
  const edits: [number, number, string][] = [];
  const view = {
    dom: { get ownerDocument() { return globalThis.document; } },
    get state() { return state; }, hasFocus: true,
    viewport: { from: 0, to: doc.length }, visibleRanges: [{ from: 0, to: doc.length }],
    dispatch(spec: TransactionSpec) {
      const transaction = state.update(spec);
      transaction.changes.iterChanges((from, to, _a, _b, insert) => { edits.push([from, to, insert.toString()]); });
      state = transaction.state;
    },
    posAtDOM: () => state.doc.toString().indexOf('['),
    focus() {},
  };
  function decorations() {
    const ranges: { from: number; to: number; value: Decoration }[] = [];
    for (const set of state.facet(EditorView.decorations)) {
      if (typeof set !== 'function') set.between(0, state.doc.length, (from, to, value) => { ranges.push({ from, to, value }); });
    }
    return ranges;
  }
  async function focusAt(anchor: number) {
    view.dispatch({ selection: { anchor } });
    // Start the actual viewport plugin without mounting an EditorView or measuring layout.
    const plugin = extensions.find(extension => extension instanceof ViewPlugin);
    assert.ok(plugin);
    const instance = Reflect.get(plugin, 'create')(view);
    await new Promise<void>(resolve => queueMicrotask(resolve));
    instance.destroy?.();
  }
  return { view: view as unknown as EditorView, edits, decorations, focusAt };
}

test('Closed fences hide only the delimiters and restore them while editing the block', async () => {
  const doc = 'before\n\n```text\nbody\n```\nafter';
  const { view, focusAt, decorations } = editor(doc);
  const { from, to } = view.state.doc.line(3), last = view.state.doc.line(5);
  assert.equal(syntaxTree(view.state).resolveInner(from + 1).parent?.name, 'FencedCode');
  function check(hidden: boolean) {
    const ranges = decorations();
    const line = (pos: number) => ranges.find(r => r.from === pos && r.to === pos && r.value.spec.class?.includes('yard-md-code'))?.value.spec;
    assert.equal(line(from)?.class, 'yard-md-code yard-md-code-first');
    assert.equal(line(from)?.attributes?.['data-language'], 'text');
    assert.equal(line(view.state.doc.line(4).from)?.class, 'yard-md-code');
    assert.equal(line(last.from)?.class, 'yard-md-code yard-md-code-last');
    assert.deepEqual(ranges.filter(r => r.value.point && r.to > r.from).map(r => [r.from, r.to]), hidden ? [[from, to], [last.from, last.to]] : []);
    assert.equal(view.state.doc.toString(), doc);
  }
  check(true);
  await focusAt(doc.indexOf('body'));
  check(false);
  await focusAt(0);
  check(true);
});

test('An incomplete code block retains the opening fence', () => {
  const { view, decorations } = editor('```text\nbody');
  assert.equal(syntaxTree(view.state).topNode.firstChild?.name, 'FencedCode');
  assert.ok(!decorations().some(r => r.value.point && r.from < 7 && r.to > r.from));
});

// Node supplies EventTarget but no input element. Model the browser click/default
// action only; the widget installs its own handlers and dispatches real transactions.
class ElementFixture extends EventTarget {
  tagName: string;
  className = ''; textContent = ''; type = ''; checked = false;
  attributes = new Map<string, string>();
  onclick?: (event: Event) => void;
  onchange?: (event: Event) => void;
  constructor(tag: string) { super(); this.tagName = tag.toUpperCase(); }
  set ariaHidden(value: string) { this.setAttribute('aria-hidden', value); }
  setAttribute(name: string, value: string) { this.attributes.set(name, value); }
  click() {
    this.checked = !this.checked;
    for (const type of ['click', 'input', 'change']) {
      const event = new Event(type, { cancelable: type === 'click' });
      this.dispatchEvent(event);
      if (type === 'click') this.onclick?.(event);
      if (type === 'change') this.onchange?.(event);
      if (event.defaultPrevented) break;
    }
  }
}

function mount(widget: WidgetType, view: EditorView) {
  const document = { createElement: (tag: string) => new ElementFixture(tag) };
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', { configurable: true, value: document });
  try { return widget.toDOM(view) as unknown as ElementFixture; }
  finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}

test('500 mixed list items stay inline, preserve numbers and use depth-specific bullets', async () => {
  const doc = ['- a', '  - b', '    - c', '', '1. one', '2. two', '', '- [ ] task', ...Array(494).fill('- d')].join('\n');
  const { view, decorations, focusAt } = editor(doc);
  const fullTree = ensureSyntaxTree(view.state, doc.length, 5000) ?? syntaxTree(view.state);
  view.dispatch({ selection: { anchor: 0 } });
  const marks: [number, number][] = [];
  fullTree.iterate({ enter(node) { if (node.name === 'ListMark') marks.push([node.from, node.to]); } });
  assert.equal(marks.length, 500);
  const ranges = decorations();
  assert.equal(ranges.filter(r => r.value.spec.widget?.constructor.name === 'PreviewWidget' || r.value.spec.block).length, 0);
  const byRange = new Map(ranges.map(r => [`${r.from}:${r.to}`, r.value]));
  for (const [i, [from, to]] of marks.entries()) {
    const marker = byRange.get(`${from}:${to}`) ?? byRange.get(`${from}:${to + 1}`);
    assert.ok(marker, `missing ListMark ${i}`);
    if (i === 3 || i === 4) {
      assert.equal(marker.spec.class, 'yard-md-list-number');
      assert.equal(marker.point, false);
    } else if (i === 5) {
      // Task list item hides its leading bullet so only the checkbox renders.
      assert.equal(marker.point, true);
      assert.equal(marker.spec.widget, undefined);
    } else {
      const start = view.state.doc.lineAt(from).from;
      assert.ok(byRange.get(`${start}:${start}`)?.spec.class?.includes('yard-md-list-item'));
      assert.ok(marker.point && marker.spec.widget);
      if (i < 3) {
        const bullet = mount(marker.spec.widget, view);
        assert.equal(bullet.tagName, 'SPAN');
        assert.equal(bullet.className, 'yard-md-list-marker');
        assert.equal(bullet.attributes.get('aria-hidden'), 'true');
        assert.equal(bullet.textContent, ['•', '◦', '▪'][i]);
      }
    }
  }
  await focusAt(2);
  assert.ok(!decorations().some(r => r.from === 0 && r.to === 1 && r.value.point));
  assert.equal(view.state.doc.toString(), doc);
});

test('Task checkbox clicks replace only the character between the brackets, in both directions', () => {
  const doc = 'intro\n\n- [ ] task\n- [x] keep', from = doc.indexOf('[');
  const { view, edits, decorations } = editor(doc);
  assert.equal(syntaxTree(view.state).resolveInner(from + 1).name, 'TaskMarker');
  for (const checked of [false, true]) {
    const marker = decorations().find(r => r.from === from && r.to === from + 3);
    assert.ok(marker?.value.point && marker.value.spec.widget);
    const checkbox = mount(marker.value.spec.widget, view);
    assert.equal(checkbox.tagName, 'INPUT');
    assert.equal(checkbox.type, 'checkbox');
    assert.equal(checkbox.className, 'yard-md-task-checkbox');
    assert.equal(checkbox.checked, checked);
    checkbox.click();
    assert.deepEqual(edits.splice(0), [[from + 1, from + 2, checked ? ' ' : 'x']]);
    assert.equal(view.state.doc.toString(), checked ? doc : doc.replace('[ ]', '[x]'));
  }
});
