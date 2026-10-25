// Native ansi-block c/g: apply backspaces and carriage-return overwrites before
// interpreting SGR. Output is always assigned through DOM text nodes.
export function shellOutputText(value) {
  let text = value, previous;
  do { previous = text; text = text.replace(/[^\n]\x08/gm, ''); } while (text.length < previous.length);
  text = text.replace(/\r+\n/gm, '\n');
  const escape = /\x1b\[[\d;]*[A-Za-z]/g, styles = /\x1b\[[\d;]*m/g, clear = /\x1b\[(?:0|2)?K/;
  while (/\r./.test(text)) text = text.replace(/^([^\r\n]*)\r+([^\r\n]+)/gm, (_, before, after) => {
    const length = after.replace(escape, '').length, prefix = before.match(styles)?.join('') || '';
    let column = 0;
    const suffix = clear.test(after) ? '' : before.replace(/\x1b\[[\d;]*[A-Za-z]|./g, token => token.startsWith('\x1b') || column++ >= length ? token : '');
    return prefix + after + (suffix && after.match(styles) ? '\x1b[0m' : '') + suffix;
  });
  return text;
}

const colors = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];
const decoration = { 1: 'bold', 2: 'dim', 3: 'italic', 4: 'underline', 5: 'blink', 7: 'reverse', 8: 'hidden', 9: 'strikethrough' };
const removeDecoration = { 21: ['bold'], 22: ['bold', 'dim'], 23: ['italic'], 24: ['underline'], 25: ['blink'], 27: ['reverse'], 28: ['hidden'], 29: ['strikethrough'] };

export function shellOutputSegments(value) {
  const [first, ...chunks] = shellOutputText(value).split('\x1b[');
  let fg = null, bg = null, decorations = [];
  const result = first ? [{ content: first, fg, bg, decoration: null }] : [];
  for (const chunk of chunks) {
    const match = chunk.match(/^([!\x3c-\x3f]*)([\d;]*)([\x20-\x2c]*[\x40-\x7e])([\s\S]*)/m);
    if (!match) { if (chunk) result.push({ content: chunk, fg: null, bg: null, decoration: null }); continue; }
    if (match[1] || match[3] !== 'm') { if (match[4]) result.push({ content: match[4], fg: null, bg: null, decoration: null }); continue; }
    const values = match[2].split(';');
    while (values.length) {
      const code = Number.parseInt(values.shift());
      if (!code) { fg = bg = null; decorations = []; }
      else if (decoration[code]) decorations.push(decoration[code]);
      else if (removeDecoration[code]) {
        for (const name of removeDecoration[code]) { const index = decorations.indexOf(name); if (index >= 0) decorations.splice(index, 1); }
      } else if (code === 39) fg = null;
      else if (code === 49) bg = null;
      else if (code >= 30 && code < 38) fg = `ansi-${colors[code - 30]}`;
      else if (code >= 40 && code < 48) bg = `ansi-${colors[code - 40]}`;
      else if (code >= 90 && code < 98) fg = `ansi-bright-${colors[code - 90]}`;
      else if (code >= 100 && code < 108) bg = `ansi-bright-${colors[code - 100]}`;
      else if (code === 38 || code === 48) {
        const mode = values.shift(); let color;
        if (mode === '5' && values.length) {
          const number = Number.parseInt(values.shift());
          if (number >= 0 && number <= 255) color = number < 16 ? `ansi-${number > 7 ? 'bright-' : ''}${colors[number % 8]}` : `ansi-palette-${number}`;
        } else if (mode === '2' && values.length >= 3) {
          const rgb = values.splice(0, 3).map(value => Number.parseInt(value));
          if (rgb.every(value => value >= 0 && value <= 255)) color = `rgb(${rgb.join(', ')})`;
        }
        if (color) { if (code === 38) fg = color; else bg = color; }
      }
    }
    let front = fg, back = bg;
    if (decorations.includes('reverse')) [front, back] = [bg || 'ansi-black', fg || 'ansi-white'];
    const last = decorations.at(-1) || null;
    if (match[4]) result.push({ content: match[4], fg: front, bg: back, decoration: last });
  }
  return result;
}

const palette = ['0,0,0', '187,0,0', '0,187,0', '187,187,0', '0,0,187', '187,0,187', '0,187,187', '255,255,255',
  '85,85,85', '255,85,85', '0,255,0', '255,255,85', '85,85,255', '255,85,255', '85,255,255', '255,255,255'];
function colorValue(color) {
  if (!color) return '';
  if (color.startsWith('rgb(')) return color;
  const normal = /^ansi-(bright-)?(black|red|green|yellow|blue|magenta|cyan|white)$/.exec(color);
  if (normal) return `rgb(${palette[colors.indexOf(normal[2]) + (normal[1] ? 8 : 0)]})`;
  const number = Number(color.slice('ansi-palette-'.length));
  if (number >= 232) return `rgb(${Array(3).fill(8 + (number - 232) * 10).join(',')})`;
  const index = number - 16, cube = [0, 95, 135, 175, 215, 255];
  return `rgb(${[cube[Math.floor(index / 36)], cube[Math.floor(index / 6) % 6], cube[index % 6]].join(',')})`;
}

export function updateShellOutput(element, value) {
  const segments = shellOutputSegments(value);
  segments.forEach((segment, index) => {
    let span = element.children[index];
    if (!span) { span = document.createElement('span'); span.append(document.createTextNode('')); element.append(span); }
    const text = span.firstChild || span.children[0], previous = text.data;
    if (segment.content !== previous) {
      if (segment.content.startsWith(previous)) text.appendData(segment.content.slice(previous.length));
      else text.data = segment.content;
    }
    span.style.color = colorValue(segment.fg); span.style.backgroundColor = colorValue(segment.bg);
    span.style.fontWeight = segment.decoration === 'bold' ? 'bold' : '';
    span.style.opacity = segment.decoration === 'dim' ? '0.5' : '';
    span.style.fontStyle = segment.decoration === 'italic' ? 'italic' : '';
    span.style.visibility = segment.decoration === 'hidden' ? 'hidden' : '';
    span.style.textDecorationLine = segment.decoration === 'underline' ? 'underline' : segment.decoration === 'strikethrough' ? 'line-through' : '';
  });
  for (const child of [...element.children].slice(segments.length)) child.remove();
}
