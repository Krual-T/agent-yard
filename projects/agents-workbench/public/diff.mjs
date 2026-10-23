function hunkRange(text) {
  const match = text.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(?: .*)?$/);
  if (!match) return null;
  const oldLine = Number(match[1]), oldCount = Number(match[2] ?? 1);
  const newLine = Number(match[3]), newCount = Number(match[4] ?? 1);
  const valid = (start, count) => Number.isSafeInteger(start) && Number.isSafeInteger(count)
    && (count === 0 || start > 0 && count - 1 <= Number.MAX_SAFE_INTEGER - start);
  return valid(oldLine, oldCount) && valid(newLine, newCount)
    ? { oldLine, newLine, oldCount, newCount } : null;
}

/** Parse unified patch lines without assigning source coordinates to patch metadata. */
export function parseDiff(text) {
  const source = String(text ?? '');
  const input = source ? source.split(/\r?\n/) : [];
  if (input.at(-1) === '') input.pop();
  const rows = [];
  let range = null, additions = 0, deletions = 0;

  for (const text of input) {
    const row = { type: 'meta', text, oldLine: null, newLine: null };
    if (text.startsWith('@@')) {
      row.type = 'hunk';
      range = hunkRange(text);
    } else if (text.startsWith('\\ ')) {
      row.type = 'note';
    } else if (range) {
      const prefix = text[0];
      if (prefix === ' ' && range.oldCount > 0 && range.newCount > 0) {
        row.type = 'context';
        row.oldLine = range.oldLine++; row.newLine = range.newLine++;
        range.oldCount--; range.newCount--;
      } else if (prefix === '-' && range.oldCount > 0) {
        row.type = 'delete'; row.oldLine = range.oldLine++;
        range.oldCount--; deletions++;
      } else if (prefix === '+' && range.newCount > 0) {
        row.type = 'add'; row.newLine = range.newLine++;
        range.newCount--; additions++;
      } else {
        // A broken or exhausted hunk cannot establish coordinates for later lines.
        range = null;
      }
      if (range && !range.oldCount && !range.newCount) range = null;
    }
    rows.push(row);
  }
  return { rows, additions, deletions };
}

/** Pair the complete patch before paginating; context and separators end a change block. */
export function splitDiffRows(rows) {
  const result = [];
  let left = [], right = [];
  const flush = () => {
    for (let index = 0; index < Math.max(left.length, right.length); index++) {
      result.push({ type: 'change', left: left[index] ?? null, right: right[index] ?? null });
    }
    left = []; right = [];
  };

  for (const row of rows) {
    if (row.type === 'delete') left.push(row);
    else if (row.type === 'add') right.push(row);
    else {
      flush();
      if (row.type === 'context') result.push({ type: 'context', left: row, right: row });
      else result.push({ type: row.type, text: row.text });
    }
  }
  flush();
  return result;
}
