import { commandActions, commandActivityLabel } from './turn-presentation.mjs';
import { createMessageActions } from './message-actions.mjs';
import { isRunning, itemOutput, outputTruncated, OUTPUT_LIMIT } from './state.mjs';
import { updateShellOutput } from './shell-output.mjs';

// Native shell block tn: unwrap the shell invocation for display and copying.
export function shellCommand(value) {
  const unquote = value => {
    let text = value.trim(), changed = true;
    while (changed) {
      changed = false;
      if (text.startsWith("$'") && text.endsWith("'")) {
        text = text.slice(2, -1).replace(/\\'/g, "'"); changed = true; continue;
      }
      if (text.startsWith("'") && text.endsWith("'") || text.startsWith('"') && text.endsWith('"')) {
        const double = text.startsWith('"');
        text = text.slice(1, -1).replace(/'"'"'/g, "'");
        if (double) text = text.replace(/\\"/g, '"');
        changed = true;
      }
    }
    return text;
  };
  const clean = value => {
    let text = value.trim().replace(/^\$\s+/, '');
    if (text.startsWith("'") && text.endsWith("'\"'\"")) text += "''";
    text = text.replace(/'"'"'/g, "'");
    while (text.startsWith("'") && text.endsWith("'") || text.startsWith('"') && text.endsWith('"')) text = text.slice(1, -1).trim();
    return text.trim();
  };
  const text = unquote(clean(value));
  const shell = text.match(/^(?:\/bin\/zsh|\/bin\/bash|zsh|bash)\s+-lc\s+([\s\S]+)$/)
    || value.match(/(?:\/bin\/zsh|\/bin\/bash|zsh|bash)\s+-lc\s+([\s\S]+)$/);
  return clean(shell ? unquote(shell[1].trim()) : text);
}

export function commandExecutionState(item, turnStatus) {
  const finished = ['completed', 'succeeded', 'failed', 'declined', 'interrupted'].includes(item.status)
    || item.status == null && (item._complete || item.completedAtMs != null);
  const stopped = item.status === 'interrupted' || !finished && turnStatus === 'interrupted';
  const pending = !finished && !stopped;
  return { pending, stopped, declined: item.status === 'declined', background: pending && !isRunning(turnStatus),
    backgroundFinished: !pending && !isRunning(turnStatus) && item.processId != null };
}

function elapsedLabel(duration) {
  if (!(duration > 0)) return '';
  const seconds = Math.floor(duration / 1000);
  return seconds >= 60 ? `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒` : `${seconds} 秒`;
}

function node(tag, className, text) {
  const element = document.createElement(tag); element.className = className;
  if (text != null) element.textContent = text;
  return element;
}

function createShell({ showNotice, fullOutput, holdViewport }) {
  const element = node('details', 'command-call');
  const summary = node('summary', 'command-summary');
  const icon = node('span', 'command-icon'); icon.setAttribute('aria-hidden', 'true');
  const status = node('span', 'command-label reasoning-label'), label = node('span', '');
  const shimmer = node('span', 'reasoning-shimmer'), highlight = node('span', 'reasoning-highlight');
  shimmer.setAttribute('aria-hidden', 'true'); shimmer.append(highlight); status.append(label, shimmer); summary.append(icon, status);
  const body = node('div', 'command-body'), card = node('div', 'command-card');
  const heading = node('div', 'command-card-heading', 'Shell');
  const commandRow = node('div', 'command-line');
  const command = node('button', 'command-text'); command.type = 'button'; command.setAttribute('aria-expanded', 'false');
  const copyCommand = createMessageActions({ role: 'code', label: '复制命令', showNotice });
  commandRow.append(command, copyCommand.element);
  const outputRow = node('div', 'command-output-row'), viewport = node('div', 'command-output');
  viewport.tabIndex = 0; viewport.setAttribute('role', 'region'); viewport.setAttribute('aria-label', '命令输出');
  const output = node('pre', 'command-output-text');
  viewport.append(output);
  const copyOutput = createMessageActions({ role: 'code', label: '复制输出', showNotice });
  outputRow.append(viewport, copyOutput.element);
  const truncated = node('div', 'command-truncated');
  truncated.append(node('span', '', '仅显示末尾 20,000 字符'));
  const full = node('button', 'text-button', '查看完整输出'); full.type = 'button';
  full.addEventListener('click', fullOutput); truncated.append(full);
  const footer = node('div', 'command-result-footer');
  card.append(heading, commandRow, outputRow, truncated, footer); body.append(card); element.append(summary, body);
  let current, execution, startedAt = null, shown = '', readingTop = 0, readingLeft = 0, readingHeight = 0;

  function updateLabel(now = Date.now()) {
    if (!current) return;
    const elapsed = elapsedLabel(execution.pending && !execution.background && startedAt != null ? Math.max(0, now - startedAt) : current.durationMs);
    const raw = (current.command || '').trim();
    let value;
    if (execution.declined) value = `已拒绝执行${!element.open && raw ? ` ${raw}` : '命令'}`;
    else if (execution.background) value = `已启动后台终端${raw ? `，执行 ${raw}` : ''}`;
    else if (execution.pending) value = `正在执行命令${elapsed ? `，已运行 ${elapsed}` : ''}`;
    else if (execution.backgroundFinished) value = execution.stopped ? `后台终端已停止${raw ? `：${raw}` : ''}` : `已执行${raw ? ` ${raw}` : '命令'}`;
    else value = `${execution.stopped ? '已停止' : '已执行'}${!element.open && raw ? ` ${raw}` : '命令'}${elapsed ? `，${execution.stopped ? '运行了' : '用时'} ${elapsed}` : ''}`;
    if (label.textContent !== value) { label.textContent = value; highlight.textContent = value; }
    summary.title = value; summary.setAttribute('aria-label', value);
  }
  function restoreViewport() {
    if (!viewport.clientHeight) return;
    const height = viewport.scrollHeight || 0;
    if (readingTop < -1 && readingHeight) readingTop -= height - readingHeight;
    viewport.scrollTop = readingTop; viewport.scrollLeft = readingLeft;
    readingHeight = height;
  }
  viewport.addEventListener('scroll', () => {
    if (viewport.clientHeight) { readingTop = viewport.scrollTop; readingLeft = viewport.scrollLeft; readingHeight = viewport.scrollHeight; }
  }, { passive: true });
  summary.addEventListener('click', holdViewport);
  element.addEventListener('toggle', () => { updateLabel(); restoreViewport(); });
  command.addEventListener('click', () => {
    holdViewport(); command.classList.toggle('is-expanded', true); command.setAttribute('aria-expanded', 'true');
  });
  return { element, restoreViewport, tick() { if (execution?.pending && !execution.background) updateLabel(); },
    update(item, turnStatus) {
      execution = commandExecutionState(item, turnStatus);
      if (startedAt == null && execution.pending) startedAt = item.startedAtMs ?? Date.now();
      current = item;
      const displayCommand = shellCommand(item.command || '');
      if (command.textContent !== `$ ${displayCommand}`) {
        command.textContent = `$ ${displayCommand}`; command.classList.toggle('is-expanded', false); command.setAttribute('aria-expanded', 'false');
      }
      commandRow.hidden = !displayCommand;
      heading.title = item.cwd ? `工作目录：${item.cwd}` : '';
      const raw = itemOutput(item), next = raw.trim() ? raw.slice(-OUTPUT_LIMIT) : execution.pending ? '' : '无输出';
      // Keep the text node and disclosure while appending streamed output.
      // flex-column-reverse follows the tail and lets a reader scroll upward.
      if (next !== shown) {
        updateShellOutput(output, next);
        shown = next;
      }
      copyCommand.update(displayCommand || null); copyOutput.update(raw || null);
      truncated.hidden = !outputTruncated(item) && raw.length <= OUTPUT_LIMIT;
      footer.textContent = execution.pending ? '' : execution.stopped ? '已停止' : execution.declined ? '已拒绝'
        : item.exitCode === 0 ? '✓ 成功' : `退出码 ${item.exitCode ?? '未知'}`;
      element.classList.toggle('is-running', execution.pending && !execution.background);
      element.classList.toggle('is-background', execution.background);
      updateLabel();
    },
  };
}

// Native xC splits parsed read/search/list actions from ordinary shell blocks.
export function createCommandActivity({ openFile, showNotice, fullOutput, holdViewport }) {
  const element = node('div', 'command-activity');
  let rows = [];
  return { element,
    tick() { for (const row of rows) row.shell?.tick(); },
    restoreViewport() { for (const row of rows) row.shell?.restoreViewport(); },
    update(item, turnStatus) {
      const actions = commandActions(item), state = commandExecutionState(item, turnStatus);
      actions.forEach((action, index) => {
        let row = rows[index];
        if (!row || row.type !== action.type) {
          row?.element.remove();
          if (action.type === 'unknown') {
            const shell = createShell({ showNotice, fullOutput, holdViewport });
            row = { type: action.type, element: shell.element, shell };
          } else {
            const root = node('div', 'command-exploration'), icon = node('span', `command-exploration-icon command-${action.type}-icon`);
            icon.setAttribute('aria-hidden', 'true');
            const label = node('span', 'command-exploration-label'), path = node('button', 'command-read-path'); path.type = 'button';
            root.append(icon, label, path);
            row = { type: action.type, element: root, label, path };
            path.addEventListener('click', () => { if (row.file) openFile(row.file); });
          }
          rows[index] = row;
        }
        if (row.shell) row.shell.update({ ...item, command: action.command || item.command }, turnStatus);
        else {
          const title = commandActivityLabel({ ...item, commandActions: [action] }, state.pending);
          row.element.hidden = action.type === 'read' && state.pending;
          row.element.title = title; row.element.setAttribute('aria-label', title);
          row.label.textContent = action.type === 'read' ? `${state.stopped ? '已停止' : '已'}读取` : title;
          row.path.hidden = action.type !== 'read';
          row.path.textContent = action.name || action.path?.split('/').at(-1) || '文件';
          row.file = action.path || action.name;
          if (row.file && !row.file.startsWith('/') && item.cwd) row.file = `${item.cwd}/${row.file}`;
        }
        if (element.children[index] !== row.element) element.insertBefore(row.element, element.children[index] || null);
      });
      for (const row of rows.slice(actions.length)) row.element.remove();
      rows.length = actions.length;
    },
  };
}
