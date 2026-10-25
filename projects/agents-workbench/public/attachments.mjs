import { parseFileReferenceMessage } from './file-references.mjs';

const MAX_IMAGES = 8;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_TOTAL_BYTES = 10 * 1024 * 1024;
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp']);

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

export function dataImage(value) {
  if (typeof value !== 'string') return null;
  const match = /^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(value);
  return match && match[2].length % 4 !== 1 ? { type: match[1].toLowerCase(), url: value } : null;
}

function imageName(type, index) {
  return `图片 ${index + 1}.${type === 'image/jpeg' ? 'jpg' : type.split('/')[1]}`;
}

function createImageDraftStorage() {
  const key = 'agents:image-draft-session';
  let session = sessionStorage.getItem(key);
  if (!session) { session = crypto.randomUUID(); sessionStorage.setItem(key, session); }
  const opened = new Promise((resolve, reject) => {
    const request = indexedDB.open('agents-image-drafts', 1);
    let blocked = false;
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onerror = () => reject(request.error);
    request.onblocked = () => { blocked = true; reject(new Error('Image draft storage is blocked')); };
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) { db.close(); return; }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
  async function transact(mode, operation) {
    const db = await opened;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('drafts', mode);
      const request = operation(transaction.objectStore('drafts'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = transaction.onerror = () => reject(transaction.error || request.error);
    });
  }
  return {
    load: () => transact('readonly', store => store.get(session)),
    save: drafts => transact('readwrite', store => drafts.length ? store.put(drafts, session) : store.delete(session)),
  };
}

export function createAttachments({ $, context, onChange, showNotice, openLocal, openPastedText, openSelectedTexts, draftStorage }) {
  const drafts = new Map();
  const touchedWhileRestoring = new Set(), clearedWhileRestoring = new Set();
  let restoring = true, saving = false, revision = 0, savedRevision = 0, storageWarned = false;
  let storage;
  try { storage = draftStorage || createImageDraftStorage(); } catch {}
  let scope, cwd, pickerScope, previewId, dragDepth = 0;
  const currentKey = () => String(context().key || '');
  const itemsFor = key => drafts.get(key) || [];
  const editable = () => !restoring && !context().loading && context().supported !== false;

  function storageFailed() {
    if (storageWarned) return;
    storageWarned = true;
    showNotice?.('图片草稿暂时无法保存在此浏览器中，刷新前请先发送或下载图片。');
  }

  function persist() {
    if (restoring || saving) return;
    const version = revision;
    const saved = [...drafts.keys()].map(key => snapshot(key)).filter(draft => draft.items.length);
    saving = true;
    Promise.resolve().then(() => {
      if (!storage) throw new Error('Image draft storage is unavailable');
      return storage.save(saved);
    }).then(() => { savedRevision = version; storageWarned = false; }, storageFailed).finally(() => {
      saving = false;
      if (revision !== version) persist();
    });
  }

  function rowsFor(key) {
    let bytes = 0;
    return itemsFor(key).map((item, index) => {
      let error = item.error;
      if (!IMAGE_TYPES.has(item.type)) error = '仅支持 PNG、JPEG、GIF、WebP 图片';
      else if (item.size > MAX_IMAGE_BYTES) error = '图片超过 5 MiB，请移除后重新选择';
      else if (index >= MAX_IMAGES) error = '最多附带 8 张图片，请移除多余图片';
      else if (bytes + item.size > MAX_TOTAL_BYTES) error = '图片合计超过 10 MiB，请移除部分图片';
      else bytes += item.size;
      return { item, error };
    });
  }

  function resetPreview() {
    previewId = null;
    $('attachment-preview-image').removeAttribute('src');
    $('attachment-download').removeAttribute('href');
    $('attachment-download').removeAttribute('download');
  }

  function closePreview() {
    if ($('attachment-preview').open) $('attachment-preview').close();
    resetPreview();
  }

  function openPreview(source, name, id) {
    previewId = id;
    $('attachment-preview-title').textContent = name;
    $('attachment-preview-image').alt = name;
    $('attachment-preview-image').src = source;
    $('attachment-download').href = source;
    $('attachment-download').download = name;
    $('attachment-download').textContent = '下载图片';
    if (!$('attachment-preview').open) $('attachment-preview').showModal();
  }

  function syncControls() {
    $('attach-images').disabled = !editable();
    $('attach-images').title = restoring ? '正在恢复图片草稿…' : context().supported === false ? '更新工作台服务后可添加图片' : '添加图片，也可粘贴或拖入';
    $('image-input').disabled = !editable();
    for (const button of $('composer-attachments').querySelectorAll('.attachment-remove')) button.disabled = !editable();
  }

  function render() {
    const rows = rowsFor(currentKey());
    $('composer-attachments').hidden = !rows.length;
    $('composer-attachments').replaceChildren(...rows.map(({ item, error }) => {
      const entry = node('div', 'composer-attachment');
      entry.setAttribute('role', 'listitem');
      entry.dataset.attachmentId = item.id;
      entry.dataset.attachmentName = item.name;
      entry.dataset.attachmentState = error ? 'error' : item.status;
      const preview = node('button', 'attachment-image-button');
      preview.type = 'button'; preview.title = error || item.name;
      preview.setAttribute('aria-label', `查看图片 ${item.name}`);
      preview.disabled = Boolean(error) || item.status !== 'ready';
      if (!error && item.previewUrl) {
        const image = node('img', 'attachment-thumbnail');
        image.src = item.previewUrl; image.alt = item.name; image.decoding = 'async';
        preview.append(image);
      }
      if (error || item.status !== 'ready') {
        const status = node('span', 'attachment-status', error || '正在读取…');
        status.setAttribute('role', 'status'); preview.append(status);
      }
      preview.addEventListener('click', () => openPreview(item.previewUrl, item.name, item.id));
      const remove = node('button', 'attachment-remove', '×');
      remove.type = 'button'; remove.disabled = !editable();
      remove.title = `移除图片 ${item.name}`; remove.setAttribute('aria-label', remove.title);
      const targetKey = currentKey();
      remove.addEventListener('click', () => removeItem(targetKey, item));
      const caption = node('span', 'attachment-name', item.name); caption.title = item.name;
      entry.append(preview, remove, caption); return entry;
    }));
    syncControls();
  }

  function changed() { revision++; persist(); render(); onChange?.(); }

  function revoke(item) {
    if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    item.previewUrl = null;
  }

  function disposeUnused(item) {
    if ([...drafts.values()].some(items => items.some(candidate => candidate.id === item.id))) return;
    item.disposed = true;
    item.reader?.abort();
    if (item.image) { item.image.onload = null; item.image.onerror = null; item.image.removeAttribute('src'); }
    item.reader = null; item.image = null; item.file = null; item.dataUrl = null;
    revoke(item);
    if (previewId === item.id) closePreview();
  }

  function read(item) {
    if (item.status !== 'new') return;
    item.status = 'loading';
    let readDone = false, imageDone = false;
    const failed = () => {
      if (item.disposed || item.status !== 'loading') return;
      item.status = 'error'; item.error = '图片无法读取，请移除后重新选择';
      item.dataUrl = null; item.reader?.abort(); revoke(item); changed();
    };
    const finish = () => {
      if (item.disposed || item.status !== 'loading' || !readDone || !imageDone) return;
      item.status = 'ready'; item.reader = null; item.image = null; changed();
    };
    try {
      item.previewUrl = URL.createObjectURL(item.file);
      const image = new Image(); item.image = image;
      image.onload = () => {
        if (!image.naturalWidth || !image.naturalHeight) { failed(); return; }
        imageDone = true; finish();
      };
      image.onerror = failed;
      const reader = new FileReader(); item.reader = reader;
      reader.onload = () => {
        if (item.disposed || item.status !== 'loading') return;
        if (!dataImage(reader.result)) { failed(); return; }
        item.dataUrl = reader.result; readDone = true; finish();
      };
      reader.onerror = failed; reader.onabort = failed;
      image.src = item.previewUrl;
      reader.readAsDataURL(item.file);
    } catch { failed(); }
  }

  function startEligible(key) {
    for (const { item, error } of rowsFor(key)) if (!error) read(item);
  }

  function removeItem(key, item) {
    if (!editable() || key !== currentKey()) return;
    if (restoring) touchedWhileRestoring.add(key);
    const remaining = itemsFor(key).filter(candidate => candidate.id !== item.id);
    if (remaining.length) drafts.set(key, remaining); else drafts.delete(key);
    disposeUnused(item); startEligible(key); changed();
  }

  function addFiles(files, key) {
    const entries = [...files].map(file => ({
      id: crypto.randomUUID(), file, name: file.name || '粘贴的图片', type: file.type.toLowerCase(), size: file.size,
      status: 'new', dataUrl: null, previewUrl: null, error: '', disposed: false,
    }));
    if (!entries.length) return;
    if (restoring) touchedWhileRestoring.add(key);
    drafts.set(key, [...itemsFor(key), ...entries]);
    startEligible(key); changed();
    if (currentKey() === key) $('prompt').focus();
  }

  function syncContext() {
    const current = context(), key = currentKey();
    const changed = scope !== key;
    if (changed || cwd !== current.cwd) {
      closePreview(); dragDepth = 0; $('composer').classList.remove('is-dragging-images');
    }
    scope = key; cwd = current.cwd;
    if (changed) render(); else syncControls();
  }

  function snapshot(key = currentKey()) {
    return { scope: key, items: rowsFor(key).filter(({ item, error }) => !error && item.status === 'ready').map(({ item }) => ({
      id: item.id, dataUrl: item.dataUrl, name: item.name, type: item.type, size: item.size,
    })) };
  }

  function restore(saved) {
    const key = saved.scope, previous = itemsFor(key);
    if (restoring) touchedWhileRestoring.add(key);
    const items = (saved.items || []).map(value => previous.find(item => item.id === value.id && item.dataUrl === value.dataUrl) || {
      ...value, status: 'ready', previewUrl: value.dataUrl, error: '', disposed: false,
    });
    if (items.length) drafts.set(key, items); else drafts.delete(key);
    for (const item of previous) if (!items.includes(item)) disposeUnused(item);
    changed();
  }

  function carry(sourceKey, targetKey, { move = false } = {}) {
    if (sourceKey === targetKey || !itemsFor(sourceKey).length) return;
    if (restoring) { touchedWhileRestoring.add(sourceKey); touchedWhileRestoring.add(targetKey); }
    drafts.set(targetKey, [...new Map([...itemsFor(targetKey), ...itemsFor(sourceKey)].map(item => [item.id, item])).values()]);
    if (move) drafts.delete(sourceKey);
    startEligible(targetKey); changed();
  }

  function clear(sent) {
    const ids = new Set((sent?.items || []).map(item => item.id));
    if (restoring) for (const id of ids) clearedWhileRestoring.add(id);
    const removed = new Set();
    for (const [key, items] of drafts) {
      const remaining = items.filter(item => { if (!ids.has(item.id)) return true; removed.add(item); return false; });
      if (remaining.length) drafts.set(key, remaining); else drafts.delete(key);
    }
    for (const item of removed) disposeUnused(item);
    for (const key of drafts.keys()) startEligible(key);
    if (removed.size || restoring && ids.size) changed();
  }

  function renderMessage(element, item, renderText = text => node('div', 'message-user-text', text)) {
    const content = item.content || [];
    const originalText = content.filter(part => part.type === 'text').map(part => part.text).join('\n');
    const fileContext = parseFileReferenceMessage(originalText);
    const text = fileContext?.text ?? originalText;
    const images = content.filter(part => part.type === 'image' || part.type === 'localImage');
    element.replaceChildren();
    if (fileContext?.files.length) {
      const references = node('div', 'message-file-references'); references.setAttribute('role', 'list'); references.setAttribute('aria-label', '引用文件');
      for (const file of fileContext.files) {
        const entry = node('span'); entry.setAttribute('role', 'listitem'); entry.style.minWidth = '0'; entry.style.maxWidth = '100%';
        const button = node('button', 'message-file-reference', file.name); button.type = 'button'; button.title = file.path;
        button.setAttribute('aria-label', `打开引用文件 ${file.name}`);
        button.addEventListener('click', () => openLocal?.(file.path)); entry.append(button); references.append(entry);
      }
      element.append(references);
    }
    if (fileContext?.pastedTexts?.length) {
      const references = node('div', 'message-pasted-texts'); references.setAttribute('role', 'list'); references.setAttribute('aria-label', '粘贴文本');
      for (const file of fileContext.pastedTexts) {
        const entry = node('span'); entry.setAttribute('role', 'listitem'); entry.style.minWidth = '0'; entry.style.maxWidth = '100%';
        const button = node('button', 'message-pasted-text'); button.type = 'button'; button.title = file.preview || '粘贴文本';
        button.setAttribute('aria-label', `查看粘贴文本 ${file.preview || ''}`);
        button.append(node('span', 'pasted-text-title', file.preview || '粘贴文本'), node('span', 'pasted-text-footer', '粘贴文本'));
        button.addEventListener('click', () => openPastedText?.(file)); entry.append(button); references.append(entry);
      }
      element.append(references);
    }
    if (fileContext?.selectedTexts?.length) {
      const values = fileContext.selectedTexts, button = node('button', 'message-file-reference', `${values.length} 处选中文字`);
      button.type = 'button'; button.setAttribute('aria-label', `查看 ${values.length} 处选中文字`);
      button.title = values.map(value => value.text.slice(0, 160)).join('\n\n');
      button.addEventListener('click', () => openSelectedTexts?.(values)); element.append(button);
    }
    if (images.length) {
      const gallery = node('div', 'message-images');
      images.forEach((part, index) => {
        const source = part.type === 'image' ? dataImage(part.url) : null;
        if (source) {
          const name = imageName(source.type, index);
          const button = node('button', 'message-image-button'); button.type = 'button'; button.title = '预览图片';
          button.setAttribute('aria-label', `查看图片 ${name}`);
          const image = node('img', 'message-attachment-image'); image.src = source.url; image.alt = name; image.loading = 'lazy'; image.decoding = 'async';
          image.addEventListener('error', () => { button.classList.add('message-image-error'); button.replaceChildren(node('span', '', '图片无法显示')); });
          button.append(image); button.addEventListener('click', () => openPreview(source.url, name, `message:${item.id}:${index}`));
          gallery.append(button);
        } else if (part.type === 'localImage' && typeof part.path === 'string' && part.path) {
          const button = node('button', 'message-image-reference', `图片：${part.path.split('/').at(-1) || part.path}`);
          button.type = 'button'; button.title = part.path;
          button.addEventListener('click', () => openLocal?.(part.path)); gallery.append(button);
        } else gallery.append(node('span', 'message-image-reference', '图片附件'));
      });
      element.append(gallery);
    }
    if (text || !images.length && !fileContext) element.append(renderText(text));
  }

  $('attach-images').addEventListener('click', () => {
    if (!editable()) return;
    pickerScope = currentKey(); $('image-input').click();
  });
  $('image-input').addEventListener('change', () => {
    const target = pickerScope ?? currentKey(); pickerScope = undefined;
    const files = [...($('image-input').files || [])]; $('image-input').value = '';
    if (context().supported === false) { showNotice?.('更新工作台服务后可添加图片。'); return; }
    addFiles(files, target);
  });
  $('prompt').addEventListener('paste', event => {
    const files = [...(event.clipboardData?.files || [])].filter(file => file.type.startsWith('image/'));
    if (!files.length) return;
    event.preventDefault();
    const text = event.clipboardData.getData('text/plain');
    if (text) {
      const prompt = $('prompt'); prompt.setRangeText(text, prompt.selectionStart, prompt.selectionEnd, 'end');
      prompt.dispatchEvent(new Event('input', { bubbles: true }));
    }
    if (!editable()) { showNotice?.(context().supported === false ? '更新工作台服务后可添加图片。' : '正在同步对话，请稍后添加图片。'); return; }
    addFiles(files, currentKey());
  });
  const draggingFiles = event => [...(event.dataTransfer?.types || [])].includes('Files');
  $('composer').addEventListener('dragenter', event => {
    if (!draggingFiles(event)) return;
    event.preventDefault(); dragDepth++;
    if (editable()) $('composer').classList.add('is-dragging-images');
  });
  $('composer').addEventListener('dragover', event => {
    if (!draggingFiles(event)) return;
    event.preventDefault(); event.dataTransfer.dropEffect = editable() ? 'copy' : 'none';
  });
  $('composer').addEventListener('dragleave', event => {
    if (!draggingFiles(event)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) $('composer').classList.remove('is-dragging-images');
  });
  $('composer').addEventListener('drop', event => {
    const files = [...(event.dataTransfer?.files || [])];
    if (!files.length) return;
    event.preventDefault(); dragDepth = 0; $('composer').classList.remove('is-dragging-images');
    if (!editable()) { showNotice?.(context().supported === false ? '更新工作台服务后可添加图片。' : '正在同步对话，请稍后添加图片。'); return; }
    addFiles(files, currentKey());
  });
  $('attachment-preview-close').addEventListener('click', closePreview);
  $('attachment-preview').addEventListener('close', resetPreview);
  $('attachment-preview-image').addEventListener('error', () => {
    if ($('attachment-preview').open && $('attachment-preview-image').getAttribute('src')) $('attachment-preview-title').textContent = '图片无法显示，可下载后查看';
  });
  window.addEventListener('beforeunload', event => {
    const unread = [...drafts.keys()].some(key => rowsFor(key).some(({ item, error }) => error || item.status !== 'ready'));
    if (!unread && revision === savedRevision) return;
    event.preventDefault(); event.returnValue = '';
  });

  const whenRestored = Promise.resolve().then(() => {
    if (!storage) throw new Error('Image draft storage is unavailable');
    return storage.load();
  }).then(saved => {
    for (const draft of Array.isArray(saved) ? saved : []) {
      if (typeof draft?.scope !== 'string' || touchedWhileRestoring.has(draft.scope) || !Array.isArray(draft.items)) continue;
      const items = draft.items.filter(item => typeof item?.id === 'string' && !clearedWhileRestoring.has(item.id) && dataImage(item.dataUrl)).map(item => ({
        ...item, status: 'ready', previewUrl: item.dataUrl, error: '', disposed: false,
      }));
      if (items.length) drafts.set(draft.scope, items);
    }
  }, storageFailed).finally(() => {
    restoring = false; touchedWhileRestoring.clear(); clearedWhileRestoring.clear();
    if (revision) persist();
    render(); onChange?.();
  });

  return {
    syncContext, snapshot, restore, carry, clear, renderMessage, openPreview, whenRestored,
    pending: () => restoring || rowsFor(currentKey()).some(({ item, error }) => Boolean(error) || item.status !== 'ready'),
    hasImages: () => itemsFor(currentKey()).length > 0,
  };
}
