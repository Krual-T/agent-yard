// Codex StreamingMarkdown's Xod/Odd/Hod/Uod, adapted to sanitized DOM.
let wordSegmenter;
try { wordSegmenter = new Intl.Segmenter(undefined, { granularity: 'word' }); }
catch { wordSegmenter = null; }

export function splitText(text, segmenter = wordSegmenter) {
  if (/^[\x00-\x7f]*$/.test(text)) {
    const parts = [];
    let index = 0;
    const wordAt = index => /[0-9A-Za-z]/.test(text[index] || '');
    while (index < text.length) {
      if (wordAt(index)) {
        const start = index;
        while (wordAt(index)) index++;
        parts.push(text.slice(start, index));
      } else {
        const previous = Math.max(parts.length - 1, 0);
        parts[previous] ??= ''; parts[previous] += text[index++];
      }
    }
    return parts;
  }
  if (segmenter == null) {
    const parts = Array.from(text.match(/\s*\S+(?:\s+|$)/g) || []);
    return parts.length || !text.length ? parts : [text];
  }
  const parts = [];
  for (const { segment, isWordLike } of segmenter.segment(text)) {
    if (/^\s*$/.test(segment) || !isWordLike) {
      const previous = Math.max(parts.length - 1, 0);
      parts[previous] ??= ''; parts[previous] += segment;
    } else parts.push(segment);
  }
  return parts;
}

export function assignSegmentKeys(contents, state) {
  const remaining = new Set(state.previousSegments.keys()), byContent = new Map();
  for (let index = state.previousSegments.length - 1; index >= 0; index--) {
    const previous = state.previousSegments[index];
    if (!previous) continue;
    const matches = byContent.get(previous.content) || [];
    matches.push(index); byContent.set(previous.content, matches);
  }
  const keys = contents.map((content, index) => {
    const previous = state.previousSegments[index];
    if (previous && remaining.has(index) && (previous.content === content || previous.content.length && content.startsWith(previous.content))) {
      remaining.delete(index); return previous.key;
    }
    const matches = byContent.get(content);
    let match = matches?.pop();
    while (match != null && !remaining.has(match)) match = matches?.pop();
    if (match != null && state.previousSegments[match]) {
      remaining.delete(match); return state.previousSegments[match].key;
    }
    return `fade-segment-${state.nextSegmentId++}`;
  });
  state.previousSegments = keys.map((key, index) => ({ key, content: contents[index] ?? '' }));
  return keys;
}

export function createFadeTimeline() {
  return { delayMsByKey: new Map(), startAtMsByKey: new Map(), segmentKeyByElement: new WeakMap(), nextSegmentStartAtMs: 0, settledKeys: new Set() };
}

export function bindFadeSegment(element, key, timeline, { delay = 0, maxDelay, now = performance.now() } = {}) {
  if (timeline.segmentKeyByElement.get(element) === key) return;
  const previous = timeline.startAtMsByKey.get(key);
  const start = previous ?? Math.min(Math.max(timeline.nextSegmentStartAtMs, now), maxDelay == null ? Infinity : now + maxDelay);
  const offset = Math.round(start - now);
  if (previous == null) {
    timeline.startAtMsByKey.set(key, start); timeline.delayMsByKey.set(key, offset);
    timeline.nextSegmentStartAtMs = start + delay;
  }
  timeline.segmentKeyByElement.set(element, key);
  element.style.setProperty('--fade-delay', `${offset}ms`);
}

export function createTextFade(root, { document = globalThis.document, now = () => performance.now(), segmenter = wordSegmenter } = {}) {
  const state = { nextSegmentId: 0, previousSegments: [] }, timeline = createFadeTimeline();
  const keys = new WeakMap(), segments = new WeakSet();
  const end = event => {
    if (segments.has(event.target)) timeline.settledKeys.add(keys.get(event.target));
  };
  root.addEventListener('animationend', end);
  return {
    keyFor: node => keys.get(node),
    adopt(source, target) {
      const key = keys.get(source);
      if (key) keys.set(target, key);
      if (segments.has(source)) segments.add(target);
    },
    decorate(fragment, attribute, { animate }) {
      const entries = [...fragment.querySelectorAll(`span[${attribute}]`)].map(element => ({ element, parts: splitText(element.textContent, segmenter) }));
      const assigned = assignSegmentKeys(entries.flatMap(entry => entry.parts), state);
      let index = 0;
      for (const { element, parts } of entries) {
        const nodes = parts.map(text => {
          const span = document.createElement('span'), key = assigned[index++];
          span.textContent = text; keys.set(span, key); segments.add(span);
          if (!animate) timeline.settledKeys.add(key);
          const fading = animate && !timeline.settledKeys.has(key);
          span.className = 'message-text-segment' + (fading ? ' is-fading' : '');
          if (fading) span.style.setProperty('--fade-delay', `${timeline.delayMsByKey.get(key) ?? 0}ms`);
          return span;
        });
        element.replaceWith(...nodes);
        for (const span of nodes) {
          for (let parent = span.parentNode; parent && parent !== fragment; parent = parent.parentNode) {
            if (!keys.has(parent)) keys.set(parent, `${parent.nodeName}:${keys.get(span)}`);
          }
        }
      }
    },
    bind({ animate, adaptive }) {
      root.classList.toggle('has-text-animation', animate);
      root.classList.toggle('has-adaptive-text', adaptive);
      if (!animate) return;
      for (const span of root.querySelectorAll('.message-text-segment.is-fading')) {
        if (segments.has(span)) bindFadeSegment(span, keys.get(span), timeline, { now: now() });
      }
    },
    dispose() {
      root.removeEventListener('animationend', end);
      root.classList.remove('has-text-animation', 'has-adaptive-text');
      timeline.delayMsByKey.clear(); timeline.startAtMsByKey.clear(); timeline.settledKeys.clear();
      state.previousSegments = [];
    },
  };
}
