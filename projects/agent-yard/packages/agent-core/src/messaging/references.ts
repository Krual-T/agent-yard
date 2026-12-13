export type MessageResource = { kind: 'plugin'; id: string } | { kind: 'app'; id: string } | { kind: 'mcp-resource'; server: string; uri: string };
export type MessageLinkTarget = { kind: 'thread'; id: string; hostId?: string } | { kind: 'page' | 'browser-tab' | 'external'; href: string } | { kind: 'site'; id: string }
  | MessageResource | { kind: 'skill'; path: string } | { kind: 'hidden' };
export type ComposerReference = {
  kind: 'file' | 'directory' | 'thread' | 'app' | 'resource' | 'web';
  label: string;
  path: string;
  /** Files belong to the current composer host; thread links also persist it. */
  hostId?: string;
};
export type ReferenceTextElement = { byteRange: { start: number; end: number }; placeholder: string | null };

export function createReferenceCodec({ URL, URLSearchParams, TextEncoder }: {
  URL: new (raw: string) => { href: string; protocol: string };
  URLSearchParams: new (query?: string) => { get(key: string): string | null; has(key: string): boolean };
  TextEncoder: new () => { encode(text: string): { length: number } };
}) {

  function externalMessageUrl(raw: string) {
    try { const url = new URL(raw); return /^(https?:|mailto:)$/.test(url.protocol) ? url.href : undefined; } catch { return; }
  }

  /** Protocols emitted by the pinned Codex link classifier, before ordinary file links. */
  function messageLinkTarget(href: string, label = ''): MessageLinkTarget | undefined {
    if (href.startsWith('browser-skill:')) return { kind: 'hidden' };
    try {
      const thread = /^(?:thread:\/\/|agent:\/\/|subagent:\/\/|codex:\/\/threads\/)([\w-]+)(?:\?hostId=([^?#&/]+))?$/.exec(href);
      if (thread) {
        const hostId = thread[2] && decodeURIComponent(thread[2]);
        if (hostId && !/^[\w.:-]+$/.test(hostId)) return;
        return { kind: 'thread', id: thread[1]!, ...(hostId ? { hostId } : {}) };
      }
      if (href.startsWith('chatgpt-conversation://')) {
        const id = decodeURIComponent(href.slice(23)).trim();
        if (/^[\w-]+$/.test(id)) return { kind: 'external', href: 'https://chatgpt.com/c/' + encodeURIComponent(id) };
        return;
      }
      const page = /^(page|space):\/\/([A-Za-z0-9][\w.~-]{0,199})(?:#([A-Za-z0-9][\w.~-]{0,199}))?$/.exec(href);
      if (page && (page[1] === 'page' || !page[3])) return { kind: 'page', href: 'https://chatgpt.com/space/' + page[2] + (page[3] ? '#' + page[3] : '') };
      const plugin = /^plugin:\/\/([^?\s]+)(?:\?(.*))?$/.exec(href);
      if (plugin) {
        const params = new URLSearchParams(plugin[2]);
        if (params.get('mention') === 'tab-v1') {
          const url = externalMessageUrl(params.get('url') ?? '');
          if (url && /^https?:/.test(url)) return { kind: 'browser-tab', href: url };
          return;
        }
        const site = params.get('site');
        if (site) return messageLinkTarget(site, label);
        if (/^[\w.-]+(?:@[\w.-]+)?$/.test(plugin[1]!)) return { kind: 'plugin', id: plugin[1]! };
        return;
      }
      const app = /^app:\/\/([\w-]+)$/.exec(href);
      if (app) return { kind: 'app', id: app[1]! };
      if (href.startsWith('sites-project://')) {
        const id = decodeURIComponent(href.slice(16)).trim();
        if (/^[\w-]+$/.test(id)) return { kind: 'site', id };
        return;
      }
      if (href.startsWith('mcp-resource://')) {
        const slash = href.indexOf('/', 15);
        if (slash < 0) return;
        const server = decodeURIComponent(href.slice(15, slash));
        const tail = href.slice(slash + 1), queryAt = tail.indexOf('?');
        const query = new URLSearchParams(queryAt < 0 ? '' : tail.slice(queryAt + 1));
        const uri = decodeURIComponent(query.has('connector_id') || query.has('link_id') ? tail.slice(0, queryAt) : tail);
        if (server && uri && !/[\x00-\x1f]/.test(server + uri)) return { kind: 'mcp-resource', server, uri };
        return;
      }
      if (label.trim().startsWith('$') && !/^[a-z][\w+.-]*:/i.test(href)) return { kind: 'skill', path: href };
      const url = externalMessageUrl(href);
      if (url) return { kind: 'external', href: url };
    } catch { /* A malformed encoded mention remains readable. */ }
  }



  const absolutePath = /^(?:\/|[A-Za-z]:[\\/]|\\\\)/;
  const controls = /[\x00-\x1f\x7f]/;
  const escapedLabel = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g;
  const mention = /\[@((?:\\[^\r\n]|[^\[\]\\\r\n])+)\]\(([^\s()]+)\)/g;

  function referenceFromPath(label: string, path: string): ComposerReference | undefined {
    if (!label.trim() || controls.test(label) || !path || controls.test(path)) return;
    if (absolutePath.test(path)) return { kind: path.endsWith('/') || path.endsWith('\\') ? 'directory' : 'file', label, path };
    const target = messageLinkTarget(path);
    if (target?.kind === 'thread') return { kind: 'thread', label, path, ...(target.hostId ? { hostId: target.hostId } : {}) };
    if (target?.kind === 'app') return { kind: 'app', label, path };
    if (target?.kind === 'mcp-resource') return { kind: 'resource', label, path };
    if (target?.kind === 'browser-tab' || target?.kind === 'external' && /^https?:\/\//i.test(target.href)) {
      return { kind: 'web', label, path };
    }
  }

  function referenceMarkup(reference: ComposerReference) {
    let path = reference.path;
    if (reference.kind === 'directory' && !/[\\/]$/.test(path)) path += '/';
    if (reference.kind === 'thread' && reference.hostId) {
      const target = messageLinkTarget(path);
      if (target?.kind !== 'thread' || !/^[\w.:-]+$/.test(reference.hostId)) throw new Error('Invalid conversation reference.');
      path = 'thread://' + target.id + '?hostId=' + encodeURIComponent(reference.hostId);
    }
    if (referenceFromPath(reference.label, path)?.kind !== reference.kind) throw new Error('Invalid composer reference.');
    const label = reference.label.replace(/[!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]/g, '\\$&');
    let href = path.replace(/[\s()<>"\\]/g, character => encodeURIComponent(character));
    if (reference.kind === 'file' || reference.kind === 'directory') {
      // Keep explicit line anchors while preserving literal # and ? in filenames.
      const line = /#L\d+(?:-L?\d+)?$/.exec(path)?.[0];
      href = encodeURI(line ? path.slice(0, -line.length) : path).replaceAll('(', '%28').replaceAll(')', '%29')
        .replaceAll('?', '%3F').replaceAll('#', '%23') + (line ?? '');
    }
    return '[@' + label + '](' + href + ')';
  }

  /** Only explicit @ links become editor atoms; ordinary Markdown links stay text. */
  function referenceSegments(text: string): (string | ComposerReference)[] {
    const segments: (string | ComposerReference)[] = [];
    let end = 0;
    for (const match of text.matchAll(mention)) {
      let reference: ComposerReference | undefined;
      try { reference = referenceFromMarkup(match[1]!, match[2]!); }
      catch { /* Incomplete percent escapes remain literal text. */ }
      if (!reference) continue;
      if (end < match.index) segments.push(text.slice(end, match.index));
      segments.push(reference);
      end = match.index + match[0].length;
    }
    if (end < text.length) segments.push(text.slice(end));
    return segments;
  }

  function referenceFromMarkup(label: string, href: string) {
    // URI percent escapes already describe the URI. Filesystem paths, in
    // contrast, were encoded from a literal path and must be decoded once.
    const path = /^(?:\/|[A-Za-z]:|%5c%5c)/i.test(href) ? decodeURIComponent(href) : href;
    return referenceFromPath(label.replace(escapedLabel, '$1'), path);
  }

  function composerReferences(text: string): ComposerReference[] {
    return [...new Map(referenceSegments(text).flatMap(reference => typeof reference === 'string' ? []
      : [[reference.kind + '\0' + reference.path, reference] as const])).values()];
  }


  function referenceTextElements(text: string): ReferenceTextElement[] {
    const encoder = new TextEncoder();
    const elements: ReferenceTextElement[] = [];
    for (const match of text.matchAll(mention)) {
      let reference: ComposerReference | undefined;
      try { reference = referenceFromMarkup(match[1]!, match[2]!); }
      catch { /* Invalid markup is not an annotation. */ }
      if (!reference) continue;
      const start = encoder.encode(text.slice(0, match.index)).length;
      elements.push({ byteRange: { start, end: start + encoder.encode(match[0]).length }, placeholder: '@' + reference.label });
    }
    return elements;
  }
  return { externalMessageUrl, messageLinkTarget, referenceFromPath, referenceMarkup, referenceSegments, composerReferences, referenceTextElements };
}
