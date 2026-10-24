import { parseFileReferenceMessage } from './file-references.mjs';

// Keep native context that the Web composer cannot display or edit intact.
export function queuedDraft(input) {
  const original = (input || []).filter(item => item.type === 'text').map(item => item.text).join('\n');
  const references = parseFileReferenceMessage(original);
  const images = [], retained = [];
  for (const item of input || []) {
    if (item.type === 'text') continue;
    const match = item.type === 'image' && typeof item.url === 'string'
      && /^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/]+={0,2})$/i.exec(item.url);
    if (match) images.push({ dataUrl: item.url, type: match[1].toLowerCase(),
      size: Math.floor(match[2].length * 3 / 4) - (match[2].endsWith('==') ? 2 : match[2].endsWith('=') ? 1 : 0),
      name: `图片 ${images.length + 1}.${match[1].toLowerCase() === 'image/jpeg' ? 'jpg' : match[1].split('/')[1]}` });
    else retained.push(item);
  }
  return { text: references?.text ?? original, files: references?.files || [], images, retained,
    ...(references?.pastedTexts ? { pastedTexts: references.pastedTexts } : {}),
    ...(references?.selectedTexts ? { selectedTexts: references.selectedTexts } : {}) };
}
