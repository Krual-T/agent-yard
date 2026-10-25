import { dataImage } from './attachments.mjs';
import { isRunning, OUTPUT_LIMIT } from './state.mjs';

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function json(value) {
  try { return JSON.stringify(value, null, 2) ?? ''; } catch { return ''; }
}

function annotations(value) {
  if (!value) return '';
  const parts = [];
  if (Array.isArray(value.audience) && value.audience.length) parts.push(`audience=${value.audience.join(', ')}`);
  if (value.priority != null) parts.push(`priority=${value.priority}`);
  if (value.lastModified != null) parts.push(`lastModified=${value.lastModified}`);
  return parts.length ? `注释：${parts.join('; ')}` : '';
}

function contentBlock(block) {
  const note = annotations(block?.annotations);
  switch (block?.type) {
    case 'text':
      if (typeof block.text === 'string') return { kind: 'text', label: 'plaintext', text: [block.text, note].filter(Boolean).join('\n') };
      break;
    case 'image': {
      const image = dataImage(`data:${block.mimeType};base64,${block.data}`);
      return image ? { kind: 'image', source: image.url, text: note }
        : { kind: 'note', text: ['图片格式暂不可预览', note].filter(Boolean).join('\n') };
    }
    case 'audio': {
      const source = /^audio\/[\w.+-]+$/i.test(block.mimeType || '') && /^[A-Za-z0-9+/]+={0,2}$/.test(block.data || '')
        ? `data:${block.mimeType};base64,${block.data}` : null;
      return source ? { kind: 'audio', source, text: note }
        : { kind: 'note', text: ['音频无法播放', note].filter(Boolean).join('\n') };
    }
    case 'resource_link':
      return { kind: 'note', text: [`读取 ${block.title ?? block.name ?? block.uri ?? '资源'}`, note].filter(Boolean).join('\n'), uri: block.uri || '' };
    case 'embedded_resource':
    case 'resource':
      if (block.resource && (block.resource.text == null || typeof block.resource.text === 'string')
        && (block.resource.blob == null || typeof block.resource.blob === 'string')) return { kind: 'resource', uri: block.resource.uri || '', mime: block.resource.mimeType || '',
        note: annotations(block.resource.annotations), text: block.resource.text ?? block.resource.blob ?? '' };
      break;
  }
  return { kind: 'json', label: 'json', text: json(block) };
}

function presentation(item, turnStatus) {
  const result = item.result;
  const content = Array.isArray(result?.content) ? result.content : [];
  if (item.error || item.status === 'failed') {
    const text = item.error?.message || content.filter(block => block?.type === 'text').map(block => block.text).join('\n')
      || (result ? json(result.structuredContent ?? result.content) : '') || '工具执行失败';
    return [{ kind: 'error', text }];
  }
  const blocks = content.map(contentBlock);
  let structured = result?.structuredContent == null ? null : json(result.structuredContent);
  // The native app promotes a single unannotated JSON text block to JSON.
  // Keep distinct structured results and annotated text alongside each other.
  if (content.length === 1 && content[0]?.type === 'text' && typeof content[0].text === 'string' && content[0].annotations == null) {
    const text = content[0].text.trim();
    if (text.startsWith('{') || text.startsWith('[')) {
      try {
        const formatted = json(JSON.parse(text));
        if (structured == null || structured === formatted) {
          blocks.length = 0;
          structured ??= formatted;
        }
      } catch { /* Preserve incomplete JSON as plaintext. */ }
    }
  }
  if (structured != null) blocks.push({ kind: 'json', label: 'json', text: structured });
  const complete = item._complete || !isRunning(item.status) || !isRunning(turnStatus);
  return blocks.length ? blocks : [{ kind: 'note', text: complete ? '工具未返回内容' : '等待结果…' }];
}

// One view per native item keeps media and reader scroll positions intact when
// its containing turn completes or an equivalent snapshot arrives.
export function createMcpResult({ openImage } = {}) {
  const element = node('div', 'mcp-result'), body = node('div', 'mcp-result-blocks');
  const raw = node('details', 'mcp-raw'), summary = node('summary', '', '查看原始工具调用');
  const rawOutput = node('pre', 'mcp-raw-output');
  rawOutput.tabIndex = 0;
  raw.append(summary);
  element.append(body, raw);
  let entries = [], item;
  function updateRaw() {
    if (!raw.open || !item) return;
    rawOutput.textContent = json({ callId: item.id, invocation: { server: item.server, tool: item.tool, arguments: item.arguments },
      durationMs: item.durationMs, result: item.result, error: item.error });
    if (rawOutput.parentElement !== raw) raw.append(rawOutput);
  }
  raw.addEventListener('toggle', () => {
    if (raw.open) updateRaw();
    else { rawOutput.remove(); rawOutput.textContent = ''; }
  });

  function makeBlock(model) {
    const block = node('div', `mcp-block mcp-${model.kind}${model.kind === 'error' ? ' error' : ''}`);
    if (model.label) block.append(node('div', 'mcp-block-label', model.label));
    if (model.uri) { block.title = model.uri; if (model.kind === 'resource') block.append(node('p', 'mcp-resource-meta', `URI：${model.uri}`)); }
    if (model.mime) block.append(node('p', 'mcp-resource-meta', `MIME：${model.mime}`));
    if (model.note) block.append(node('p', 'mcp-resource-meta', model.note));
    if (model.kind === 'image') {
      const button = node('button', 'mcp-image-button'); button.type = 'button';
      button.setAttribute('aria-label', '查看工具返回的图片');
      const image = node('img', 'mcp-image'); image.src = model.source; image.alt = '工具返回的图片'; image.loading = 'lazy'; image.decoding = 'async';
      image.addEventListener('error', () => { button.replaceChildren(node('span', '', '图片无法显示')); });
      button.append(image); button.addEventListener('click', () => openImage?.(model.source, '工具返回的图片'));
      block.append(button);
    } else if (model.kind === 'audio') {
      const audio = node('audio', 'mcp-audio'); audio.controls = true; audio.preload = 'metadata'; audio.src = model.source;
      audio.setAttribute('aria-label', '工具返回的音频');
      audio.addEventListener('error', () => audio.replaceWith(node('p', 'mcp-result-note', '音频无法播放')));
      block.append(audio);
    }
    if (model.text) {
      const text = node(['image', 'audio', 'note'].includes(model.kind) ? 'p' : 'pre', 'mcp-block-text', model.text.slice(-OUTPUT_LIMIT));
      if (model.kind === 'error') text.setAttribute('role', 'alert');
      if (text.tagName === 'PRE') text.tabIndex = 0;
      block.append(text);
      if (model.text.length > OUTPUT_LIMIT) block.append(node('p', 'output-truncated', '仅显示末尾 20,000 字符，可展开原始调用查看完整内容'));
    }
    return { model, element: block };
  }

  return { element, update(current, turnStatus = 'inProgress') {
    item = current;
    const next = presentation(item, turnStatus).map((model, index) => {
      const previous = entries[index];
      return previous && Object.keys(model).every(key => model[key] === previous.model[key])
        && Object.keys(previous.model).length === Object.keys(model).length ? previous : makeBlock(model);
    });
    for (const [index, entry] of next.entries()) {
      if (body.children[index] !== entry.element) body.insertBefore(entry.element, body.children[index] || null);
    }
    const keep = new Set(next);
    for (const entry of entries) if (!keep.has(entry)) entry.element.remove();
    entries = next;
    updateRaw();
  } };
}
