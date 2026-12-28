import type { AcpQuestionRequest } from './acp-types.ts';

export interface AcpElicitationFieldBinding {
  questionId: string;
  selectKey?: string;
  otherKey?: string;
  multiSelect: boolean;
  options: readonly { value: string; label: string }[];
}

export interface ParsedAcpElicitationForm {
  request: AcpQuestionRequest;
  bindings: readonly AcpElicitationFieldBinding[];
  hasToolCall: boolean;
}

type Property = Record<string, unknown>;
type Answers = Readonly<Record<string, readonly string[]>>;

function isObject(value: unknown): value is Property {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function optionsOf(primary: Property, multiSelect: boolean) {
  const schema = multiSelect ? primary.items : primary;
  if (!isObject(schema)) return [];
  const variants = multiSelect ? schema.anyOf : schema.oneOf;
  const options = Array.isArray(variants) ? variants.flatMap(entry => {
    if (!isObject(entry) || typeof entry.const !== 'string' || !entry.const.trim()) return [];
    return [{ value: entry.const, label: text(entry.title) || entry.const }];
  }) : [];
  if (options.length || !Array.isArray(schema.enum)) return options;
  return schema.enum.flatMap(value => typeof value === 'string' && value.trim() ? [{ value, label: value }] : []);
}

function questionNumber(id: string): number {
  return Number(/^q(\d+)$/i.exec(id)?.[1] ?? Infinity);
}

export function parseAcpElicitationForm(params: unknown, fallbackId: string): ParsedAcpElicitationForm | null {
  if (!isObject(params) || params.mode !== 'form') return null;
  const schema = params.requestedSchema;
  if (!isObject(schema) || schema.type !== 'object' || !isObject(schema.properties)) return null;

  const groups = new Map<string, { primary?: Property; other?: Property }>();
  for (const [key, prop] of Object.entries(schema.properties)) {
    if (!isObject(prop)) continue;
    const base = /^(.+)_other$/.exec(key)?.[1];
    const id = base ?? key;
    const group = groups.get(id) ?? {};
    if (base) group.other = prop;
    else group.primary = prop;
    groups.set(id, group);
  }

  const questions: AcpQuestionRequest['questions'] = [];
  const bindings: AcpElicitationFieldBinding[] = [];
  const ordered = [...groups].sort(([a], [b]) => questionNumber(a) - questionNumber(b));
  for (const [id, { primary, other }] of ordered) {
    const multiSelect = primary?.type === 'array';
    const options = primary ? optionsOf(primary, multiSelect) : [];
    const field = primary ?? other!;
    if (!options.length && !(primary && other) && field.type !== undefined && field.type !== 'string') continue;
    const question = text(field.title) || text(field.description)
      || text(other?.description).replace(/^Optional free-form answer to:\s*/i, '') || text(other?.title) || id;
    const allowCustom = !!other || !options.length;
    questions.push({ id, question, options, multiSelect, allowCustom });
    bindings.push({
      questionId: id, multiSelect, options,
      ...(options.length ? { selectKey: id } : {}),
      ...(allowCustom ? { otherKey: other ? `${id}_other` : id } : {}),
    });
  }
  if (!questions.length) return null;
  const toolCallId = text(params.toolCallId);
  return { request: { toolCallId: toolCallId || fallbackId, questions, status: 'pending' }, bindings, hasToolCall: !!toolCallId };
}

function valuesOf(answers: Answers, id: string) {
  return (Object.hasOwn(answers, id) ? answers[id] ?? [] : []).map(value => value.trim()).filter(Boolean);
}

export function encodeAcpElicitationContent(parsed: ParsedAcpElicitationForm, answers: Answers): Record<string, string | string[]> {
  const content: [string, string | string[]][] = [];
  for (const { questionId, selectKey, otherKey, multiSelect, options } of parsed.bindings) {
    const selected = new Set<string>();
    const custom: string[] = [];
    for (const raw of valuesOf(answers, questionId)) {
      const match = selectKey && options.find(opt => opt.value === raw || opt.label.trim() === raw);
      if (match) selected.add(match.value);
      else custom.push(raw);
    }
    if (selectKey && selected.size) {
      const values = [...selected];
      content.push([selectKey, multiSelect ? values : values[0]!]);
    }
    if (otherKey && custom.length) content.push([otherKey, custom.join(', ')]);
  }
  return Object.fromEntries(content);
}

export function formatAcpElicitationAnswerSummary(request: AcpQuestionRequest, answers: Answers): string {
  return request.questions.flatMap(({ id }, index) => {
    const joined = valuesOf(answers, id).join(', ');
    if (!joined) return [];
    return [request.questions.length === 1 ? joined : `Q${index + 1}: ${joined}`];
  }).join('\n') || 'Skip';
}
