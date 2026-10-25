import { isRunning } from './state.mjs';

// Native _2n preserves an explicit live completion marker. Historical records
// without it are complete; ending a turn successfully also completes the row.
export function contextCompactionStatus(item, turnStatus) {
  const completed = item.completedAtMs != null || (typeof item.completed === 'boolean' ? item.completed : true);
  return turnStatus === 'completed' || completed ? 'completed' : isRunning(turnStatus) ? 'inProgress' : 'interrupted';
}

export function createContextCompaction() {
  const element = document.createElement('div'); element.className = 'context-compaction';
  element.setAttribute('role', 'status');
  const icon = document.createElement('span'); icon.className = 'context-compaction-icon'; icon.setAttribute('aria-hidden', 'true');
  const text = document.createElement('span'); text.className = 'reasoning-label context-compaction-label';
  const label = document.createElement('span');
  const shimmer = document.createElement('span'); shimmer.className = 'reasoning-shimmer'; shimmer.setAttribute('aria-hidden', 'true');
  const highlight = document.createElement('span'); highlight.className = 'reasoning-highlight';
  shimmer.append(highlight); text.append(label, shimmer); element.append(icon, text);
  let timer;
  function dispose() { clearTimeout(timer); timer = null; }
  function update(item, turnStatus, onChange) {
    dispose();
    const status = contextCompactionStatus(item, turnStatus), running = status === 'inProgress';
    const deadline = Number.isFinite(item.startedAtMs) ? item.startedAtMs + 10_000 : null;
    const delayed = deadline != null && Date.now() >= deadline;
    const message = running ? `正在压缩上下文${delayed ? ' · 可能需要几分钟' : ''}`
      : status === 'interrupted' ? '压缩已中断' : item.source === 'manual' ? '上下文已压缩' : '上下文已自动压缩';
    label.textContent = message; highlight.textContent = message; element.title = message;
    element.classList.toggle('is-running', running);
    if (running && deadline != null && !delayed) timer = setTimeout(onChange, Math.max(0, deadline - Date.now()));
  }
  return { element, update, dispose };
}
