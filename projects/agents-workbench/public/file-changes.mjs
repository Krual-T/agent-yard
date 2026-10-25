import { parseDiff } from './diff.mjs';
import { createMessageActions } from './message-actions.mjs';
import { isRunning } from './state.mjs';

const PREVIEW_LIMIT = 1048576;
const ROW_HEIGHT = 20;
const OVERSCAN = 8;
const basename = path => path.split('/').at(-1) || path;
const kind = change => change.kind?.type || 'update';

// Match native Opn: the last change for a path wins without moving its slot.
export function fileChanges(item) {
  return [...new Map((item.changes || []).map(change => [change.path, change])).values()];
}

// Native M1n/L1n: add/delete contain file contents; updates contain a patch.
export function savedFileDiff(change) {
  const { path, diff = '' } = change;
  const type = kind(change), moved = change.kind?.move_path;
  if (diff.length > PREVIEW_LIMIT || path.length * 4 > PREVIEW_LIMIT || (moved?.length || 0) * 2 > PREVIEW_LIMIT) return null;
  if (type === 'update') {
    const next = moved ?? path, raw = diff.trimStart();
    const body = /\n?---\s/.test(raw) ? raw : `--- a/${path}\n+++ b/${next}\n${raw}`;
    const prefix = /^diff --git /m.test(raw) ? '' : `diff --git a/${path} b/${next}\n`;
    return prefix.length + body.length > PREVIEW_LIMIT ? null : prefix + body;
  }
  const lines = diff.replace(/\r\n/g, '\n').split('\n');
  if (lines.at(-1) === '') lines.pop();
  const add = type === 'add', count = lines.length;
  const header = [`diff --git a/${path} b/${path}`, add ? 'new file mode 100644' : 'deleted file mode 100644',
    add ? '--- /dev/null' : `--- a/${path}`, add ? `+++ b/${path}` : '+++ /dev/null'].join('\n');
  if (!count) return header.length > PREVIEW_LIMIT ? null : header;
  const hunk = add ? `@@ -0,0 +1,${count} @@\n` : `@@ -1,${count} +0,0 @@\n`;
  if (header.length + 1 + hunk.length + lines.reduce((sum, line) => sum + line.length + 2, 0) > PREVIEW_LIMIT) return null;
  return `${header}\n${hunk}${lines.map(line => (add ? '+' : '-') + line).join('\n')}\n`;
}

export function fileChangeStatus(item, turnStatus, pending = false) {
  if (item.status === 'completed') return 'applied';
  if (['failed', 'declined'].includes(item.status)) return 'rejected';
  if (pending) return 'pending';
  if (item.status === 'interrupted' || turnStatus === 'interrupted') return 'stopped';
  return isRunning(turnStatus) ? 'streaming' : 'ended';
}

function node(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text != null) element.textContent = text;
  return element;
}

function patchData(change) {
  const diff = savedFileDiff(change);
  if (diff === null) return { diff, rows: [], additions: 0, deletions: 0, line: 1 };
  const parsed = parseDiff(diff);
  let { additions, deletions } = parsed;
  if (!additions && !deletions) {
    for (const line of diff.split('\n')) {
      if (line.startsWith('+') && !line.startsWith('+++')) additions++;
      if (line.startsWith('-') && !line.startsWith('---')) deletions++;
    }
  }
  const line = parsed.rows.find(row => row.type === 'add')?.newLine
    ?? parsed.rows.find(row => row.type === 'delete')?.oldLine ?? 1;
  const rows = parsed.rows.some(row => ['hunk', 'add', 'delete', 'context'].includes(row.type))
    ? parsed.rows.filter(row => row.type !== 'meta') : [];
  return { diff, rows, additions, deletions, line };
}

function diffWindow(viewport) {
  const content = node('div', 'patch-diff-lines');
  const top = node('div', 'patch-diff-spacer'), bottom = node('div', 'patch-diff-spacer');
  top.setAttribute('aria-hidden', 'true'); bottom.setAttribute('aria-hidden', 'true');
  viewport.append(top, content, bottom);
  let rows = [], start = -1, end = -1, readingTop = 0, readingLeft = 0;
  function render() {
    const scrollTop = viewport.clientHeight ? viewport.scrollTop : readingTop;
    const first = rows.length <= 100 ? 0 : Math.min(Math.max(0, rows.length - 1), Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN));
    const last = rows.length <= 100 ? rows.length
      : Math.min(rows.length, first + Math.ceil((viewport.clientHeight || 240) / ROW_HEIGHT) + OVERSCAN * 2);
    if (first === start && last === end) return;
    start = first; end = last;
    const elements = rows.slice(first, last).map(row => {
      const element = node('div', `patch-diff-row patch-diff-${row.type}`);
      const old = node('span', 'patch-line-number', row.oldLine ?? '');
      const next = node('span', 'patch-line-number', row.newLine ?? '');
      old.setAttribute('aria-hidden', 'true'); next.setAttribute('aria-hidden', 'true');
      element.append(old, next, node('span', 'patch-line-text', row.text));
      return element;
    });
    top.style.height = `${first * ROW_HEIGHT}px`;
    bottom.style.height = `${(rows.length - last) * ROW_HEIGHT}px`;
    content.replaceChildren(...elements);
  }
  viewport.addEventListener('scroll', () => {
    // Browsers can zero scrolling when an ancestor disclosure is hidden.
    if (!viewport.clientHeight) return;
    readingTop = viewport.scrollTop; readingLeft = viewport.scrollLeft;
    render();
  }, { passive: true });
  return {
    render,
    restore() {
      if (viewport.clientHeight) { viewport.scrollTop = readingTop; viewport.scrollLeft = readingLeft; }
      render();
    },
    update(next) {
      rows = next; start = -1; end = -1;
      const columns = rows.reduce((max, row) => Math.max(max, row.text.length), 0);
      viewport.style.setProperty('--patch-columns', columns);
      render();
    },
  };
}

function createFileChange({ openFile, showNotice, holdViewport }) {
  const element = node('details', 'patch-file');
  const summary = node('summary', 'patch-file-summary');
  const status = node('span', 'patch-file-status reasoning-label');
  const label = node('span', ''), shimmer = node('span', 'reasoning-shimmer'), highlight = node('span', 'reasoning-highlight');
  shimmer.setAttribute('aria-hidden', 'true'); shimmer.append(highlight); status.append(label, shimmer);
  const path = node('button', 'patch-file-path'), stats = node('span', 'patch-file-stats');
  const added = node('span', 'patch-added'), removed = node('span', 'patch-removed');
  path.type = 'button'; stats.append(added, removed);
  summary.append(status, path, stats);
  const preview = node('div', 'patch-preview');
  const header = node('div', 'patch-preview-header'), previewPath = node('button', 'patch-file-path');
  previewPath.type = 'button';
  const copy = createMessageActions({ role: 'code', label: '复制文件补丁', showNotice });
  const previewStats = node('span', 'patch-file-stats');
  header.append(previewPath, previewStats, copy.element);
  const viewport = node('div', 'patch-diff');
  viewport.tabIndex = 0; viewport.setAttribute('role', 'region');
  const message = node('p', 'patch-preview-note');
  preview.append(header, viewport, message);
  element.append(summary, preview);
  const window = diffWindow(viewport);
  let current, data, state, renderedDiff;

  function title() {
    const verb = { add: '创建', delete: '删除', update: '编辑' }[kind(current)] || '编辑';
    const expanded = element.open && state === 'applied';
    const text = state === 'pending' ? '' : state === 'rejected' ? '已拒绝'
      : state === 'streaming' ? `正在${verb}` : state === 'stopped' ? `已停止${verb}`
      : state === 'applied' ? `已${verb}${expanded ? '文件' : ''}` : `${verb}已结束`;
    label.textContent = text; highlight.textContent = text;
    status.hidden = !text; path.hidden = expanded; stats.hidden = expanded || data.diff === null;
    summary.setAttribute('aria-label', `${text}${text ? ' ' : ''}${basename(current.path)}`);
  }

  function renderPreview() {
    if (!element.open || renderedDiff === data.diff) return;
    renderedDiff = data.diff;
    const { diff, rows } = data;
    const fallback = diff !== null && !rows.length && Boolean(current.diff?.trim());
    header.hidden = diff === null;
    viewport.hidden = !rows.length;
    viewport.classList.toggle('is-fallback', fallback);
    message.hidden = Boolean(rows.length);
    message.textContent = diff === null ? '差异过大，无法预览' : !data.additions && !data.deletions
      ? kind(current) === 'delete' ? '文件内容已删除' : '没有内容变化' : '';
    if (fallback) {
      // Keep unparsed patch text available instead of inventing source lines.
      window.update(current.diff.split('\n').map(text => ({ type: 'meta', text })));
      viewport.hidden = false; message.hidden = true;
    } else window.update(rows);
  }

  summary.addEventListener('click', () => holdViewport?.());
  element.addEventListener('toggle', () => { title(); renderPreview(); window.restore(); });
  const open = event => {
    event.preventDefault(); event.stopPropagation();
    if (kind(current) !== 'delete') openFile(current.kind?.move_path ?? current.path, { line: data.line });
  };
  path.addEventListener('click', open); previewPath.addEventListener('click', open);
  return {
    element,
    restoreViewport: window.restore,
    update(change, nextState) {
      const changed = !current || current.diff !== change.diff || current.path !== change.path
        || kind(current) !== kind(change) || current.kind?.move_path !== change.kind?.move_path;
      current = change; state = nextState;
      if (changed) {
        data = patchData(change); renderedDiff = undefined;
        const name = basename(change.path);
        path.textContent = name; previewPath.textContent = name;
        for (const button of [path, previewPath]) {
          button.title = change.kind?.move_path ? `${change.path} → ${change.kind.move_path}` : change.path;
          button.disabled = kind(change) === 'delete';
          button.setAttribute('aria-label', kind(change) === 'delete' ? `删除操作的文件 ${name}` : `打开文件 ${name}`);
        }
        added.textContent = `+${data.additions}`; removed.textContent = `−${data.deletions}`;
        previewStats.replaceChildren(node('span', 'patch-added', `+${data.additions}`), node('span', 'patch-removed', `−${data.deletions}`));
        viewport.setAttribute('aria-label', `${name} 的当次修改`);
        copy.update(data.diff);
      }
      element.dataset.state = state;
      element.classList.toggle('is-running', state === 'streaming');
      title(); renderPreview(); window.render();
    },
  };
}

export function createFileChanges(options) {
  const element = node('div', 'patch-activity');
  const files = new Map();
  return {
    element,
    restoreViewport() { for (const view of files.values()) view.restoreViewport(); },
    update(item, turnStatus, pending = false) {
      const changes = fileChanges(item), visible = new Set(changes.map(change => change.path));
      for (const [path, view] of files) {
        if (!visible.has(path)) { view.element.remove(); files.delete(path); }
      }
      for (const [index, change] of changes.entries()) {
        let view = files.get(change.path);
        if (!view) { view = createFileChange(options); files.set(change.path, view); }
        view.update(change, fileChangeStatus(item, turnStatus, pending));
        if (element.children[index] !== view.element) element.insertBefore(view.element, element.children[index] || null);
      }
      element.hidden = !changes.length;
    },
  };
}
