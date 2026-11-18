export const outputTypes = [
  { kind: 'document', label: 'Documents', plugin: 'documents@openai-primary-runtime' },
  { kind: 'presentation', label: 'Presentations', plugin: 'presentations@openai-primary-runtime' },
  { kind: 'spreadsheet', label: 'Spreadsheets', plugin: 'spreadsheets@openai-primary-runtime' },
  { kind: 'site', label: 'Sites', plugin: 'sites@openai-curated-remote' },
] as const;

export type OutputType = typeof outputTypes[number];
export function outputPluginPath(type: OutputType) { return 'plugin://' + type.plugin; }
export function outputPluginMarkup(type: OutputType) { return '[@' + type.label + '](' + outputPluginPath(type) + ')'; }

export function outputPluginSegments(text: string): (string | OutputType)[] {
  if (!text.includes('](plugin://')) return [text];
  const segments: (string | OutputType)[] = [];
  let end = 0;
  for (const match of text.matchAll(/\[@[^\]\n]+\]\(plugin:\/\/[^\s)]+\)/g)) {
    const type = outputTypes.find(type => outputPluginMarkup(type) === match[0]);
    if (!type) continue;
    if (end < match.index) segments.push(text.slice(end, match.index));
    segments.push(type);
    end = match.index + match[0].length;
  }
  if (end < text.length) segments.push(text.slice(end));
  return segments;
}

export type OutputFile = {
  path: string;
  name: string;
  preview: 'html' | 'text' | 'image' | null;
};

export function outputFileUrl(file: OutputFile, action: 'content' | 'download' | 'html-preview', maxBytes?: number) {
  const query = new URLSearchParams({ path: file.path, name: file.name });
  if (maxBytes) query.set('maxBytes', String(maxBytes));
  return '/api/files/' + action + '?' + query;
}
