import { ChevronLeft, ChevronRight, Link2, X } from 'lucide-react';
import { useId, useState } from 'react';
import { record } from '../native/protocol.ts';

type Value = string | number | boolean | string[];
type Choice = { value: string; label: string };
type Field = {
  key: string; label: string; description?: string; required: boolean;
  kind: 'text' | 'number' | 'integer' | 'boolean' | 'choice' | 'multiple';
  choices: Choice[]; initial?: Value;
  format?: 'email' | 'uri' | 'date' | 'date-time'; min?: number; max?: number;
};
export type Elicitation = { serverName: string; message: string } & (
  { mode: 'form'; fields: Field[] } | { mode: 'url'; url: string } | { mode: 'unsupported' }
);
export type ElicitationReply = { action: 'accept' | 'decline' | 'cancel'; content: Record<string, Value> | null; _meta: null };

function choiceList(schema: Record<string, unknown>) {
  const titled = schema.oneOf ?? schema.anyOf;
  if (Array.isArray(titled) && titled.length) return titled.flatMap(raw => {
    const { const: value, title } = record(raw);
    return typeof value === 'string' ? [{ value, label: typeof title === 'string' ? title : value }] : [];
  });
  const labels = Array.isArray(schema.enumNames) ? schema.enumNames : [];
  return Array.isArray(schema.enum) ? schema.enum.flatMap((value, i) => typeof value === 'string'
    ? [{ value, label: typeof labels[i] === 'string' ? labels[i] : value }] : []) : [];
}

function readField(key: string, raw: unknown, required: boolean): Field | undefined {
  const value = record(raw);
  const base = { key, label: typeof value.title === 'string' && value.title ? value.title : key,
    description: typeof value.description === 'string' ? value.description : undefined, required };
  const limit = (name: string) => typeof value[name] === 'number' && Number.isFinite(value[name]) ? value[name] as number : undefined;
  if (value.type === 'string') {
    const choices = choiceList(value);
    if (choices.length || value.enum != null || value.oneOf != null) return choices.length ? { ...base, kind: 'choice', choices } : undefined;
    const { format } = value;
    if (format != null && format !== 'email' && format !== 'uri' && format !== 'date' && format !== 'date-time') return;
    return { ...base, kind: 'text', choices, format: format ?? undefined, min: limit('minLength'), max: limit('maxLength'),
      initial: typeof value.default === 'string' ? value.default : undefined };
  }
  if (value.type === 'number' || value.type === 'integer') return {
    ...base, kind: value.type, choices: [], min: limit('minimum'), max: limit('maximum'),
    initial: typeof value.default === 'number' ? String(value.default) : undefined,
  };
  if (value.type === 'boolean') return { ...base, kind: 'boolean', choices: [], initial: value.default === true };
  if (value.type !== 'array') return;
  const choices = choiceList(record(value.items));
  if (!choices.length) return;
  const initial = Array.isArray(value.default) ? value.default.filter((entry): entry is string =>
    typeof entry === 'string' && choices.some(choice => choice.value === entry)) : [];
  return { ...base, kind: 'multiple', choices, initial, min: limit('minItems'), max: limit('maxItems') };
}

export function readElicitation(params: Record<string, unknown>): Elicitation {
  const serverName = typeof params.serverName === 'string' ? params.serverName : 'MCP server';
  const message = typeof params.message === 'string' ? params.message : typeof params.description === 'string' ? params.description : '';
  if (params.mode === 'url' && typeof params.url === 'string') {
    try {
      const url = new URL(params.url);
      if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) {
        return { mode: 'url', serverName, message, url: url.href };
      }
    } catch { /* Leave the request visible with a cancel action. */ }
  }
  if (params.mode === 'form') {
    const schema = record(params.requestedSchema);
    if (schema.type === 'object' && schema.properties && typeof schema.properties === 'object' && !Array.isArray(schema.properties)) {
      const mandatory = new Set(Array.isArray(schema.required) ? schema.required : []);
      const fields: Field[] = [];
      for (const [key, value] of Object.entries(record(schema.properties))) {
        const field = readField(key, value, mandatory.has(key));
        if (!field) return { mode: 'unsupported', serverName, message };
        mandatory.delete(key);
        fields.push(field);
      }
      if (!mandatory.size) return { mode: 'form', serverName, message, fields };
    }
  }
  return { mode: 'unsupported', serverName, message };
}

function result(action: ElicitationReply['action'], content: ElicitationReply['content'] = null): ElicitationReply {
  return { action, content, _meta: null };
}

function readValue(field: Field, value?: Value): { value?: Value; invalid?: boolean } {
  if (value === undefined || value === '') return { invalid: field.required };
  if (field.kind === 'integer' || field.kind === 'number') {
    const number = Number(value);
    return Number.isFinite(number) && (field.kind !== 'integer' || Number.isInteger(number)) && within(number, field)
      ? { value: number } : { invalid: true };
  }
  if (field.kind === 'multiple' && Array.isArray(value)) return within(value.length, field) ? { value } : { invalid: true };
  if (field.kind !== 'text' || typeof value !== 'string') return { value };
  if (!within(value.length, field)) return { invalid: true };
  if (field.format === 'uri') {
    try { new URL(value); } catch { return { invalid: true }; }
  }
  if (field.format === 'email' && !/^[^\s@]+@[^\s@]+$/.test(value)) return { invalid: true };
  if ((field.format === 'date' || field.format === 'date-time') && !Number.isFinite(Date.parse(value))) return { invalid: true };
  return { value };
}

function within(value: number, field: Field) {
  return (field.min === undefined || value >= field.min) && (field.max === undefined || value <= field.max);
}

type Actions = { submitted?: boolean; error?: string; onReply(value: ElicitationReply): void };

function ElicitationForm({ request, submitted, error, onReply }: Actions & { request: Extract<Elicitation, { mode: 'form' }> }) {
  const { fields, message } = request;
  const heading = useId(), inputId = useId();
  const [index, setIndex] = useState(0);
  const [incorrect, setIncorrect] = useState(false);
  const [draft, setDraft] = useState(() => new Map(fields.map(field => [field.key, field.initial])));
  const field = fields[index], value = field && draft.get(field.key);
  const last = index >= fields.length - 1;
  const nextLabel = last ? 'Continue' : 'Next';

  function page(next: number) { setIndex(next); setIncorrect(false); }
  function change(value: Value) {
    if (field) setDraft(previous => new Map(previous).set(field.key, value));
    setIncorrect(false);
  }
  function skip() {
    if (last) onReply(result('decline'));
    else page(index + 1);
  }
  function next(choice?: string) {
    if (submitted) return;
    const updated = new Map(draft);
    if (field && choice !== undefined) {
      updated.set(field.key, choice);
      setDraft(updated);
    }
    if (field && readValue(field, updated.get(field.key)).invalid) { setIncorrect(true); return; }
    if (!last) { page(index + 1); return; }
    const content: [string, Value][] = [];
    for (const [i, entry] of fields.entries()) {
      const checked = readValue(entry, updated.get(entry.key));
      if (checked.invalid) { setIndex(i); setIncorrect(true); return; }
      if (checked.value !== undefined) content.push([entry.key, checked.value]);
    }
    onReply(result('accept', Object.fromEntries(content)));
  }

  return <section className="yard-source-approval yard-source-elicitation" aria-labelledby={heading}
    aria-busy={submitted && !error} data-source-mcp-form="" onKeyDown={event => {
      if (event.nativeEvent.isComposing || submitted) return;
      if (event.key === 'Escape') { event.preventDefault(); onReply(result('cancel')); }
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        if (field?.kind === 'choice' && value === undefined) skip();
        else next();
      }
    }}>
    <div className="yard-source-elicitation-content">
      <div className="yard-source-input-heading">
        <h3 id={heading} dir="auto">{message || request.serverName + ' requests information'}</h3>
        <div className="yard-source-input-navigation">
          {fields.length > 1 && <>
            <button type="button" title="Previous question" aria-label="Previous question" disabled={index === 0 || submitted}
              onClick={() => page(index - 1)}><ChevronLeft size={14} aria-hidden="true" /></button>
            <span role="status">{index + 1} of {fields.length}</span>
            <button type="button" title="Next question" aria-label="Next question" disabled={last || submitted}
              onClick={() => page(index + 1)}><ChevronRight size={14} aria-hidden="true" /></button>
          </>}
          <button type="button" title="Cancel" aria-label="Cancel" disabled={submitted} onClick={() => onReply(result('cancel'))}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
      {field && <fieldset key={field.key} className="yard-source-elicitation-field" data-kind={field.kind}
        disabled={submitted} aria-label={field.label}>
        {field.kind !== 'boolean' && <label htmlFor={inputId} className="yard-source-elicitation-label">{field.label}</label>}
        {field.description && <p className="yard-source-elicitation-description" id={inputId + '-description'} dir="auto">{field.description}</p>}
        {field.kind === 'boolean' ? <label className="yard-source-elicitation-option">
          <input type="checkbox" aria-label={field.label} checked={value === true} onChange={event => change(event.currentTarget.checked)} />
          <span>{field.label}</span>
        </label> : field.kind === 'choice' || field.kind === 'multiple' ? <div role="group" aria-label={field.label}
          className="yard-source-elicitation-choices">
          {field.choices.map(choice => <label key={choice.value} className="yard-source-elicitation-option">
            <input type={field.kind === 'choice' ? 'radio' : 'checkbox'} name={field.kind === 'choice' ? inputId : undefined}
              aria-label={choice.label} checked={field.kind === 'choice' ? value === choice.value : Array.isArray(value) && value.includes(choice.value)}
              onChange={event => {
                if (field.kind === 'choice') next(choice.value);
                else {
                  const previous = Array.isArray(value) ? value : [];
                  change(event.currentTarget.checked ? [...previous, choice.value] : previous.filter(entry => entry !== choice.value));
                }
              }} /><span>{choice.label}</span>
          </label>)}
        </div> : <input id={inputId} className="yard-source-elicitation-input" aria-label={field.label}
          aria-describedby={field.description ? inputId + '-description' : undefined}
          type={field.kind === 'integer' || field.kind === 'number' ? 'number' : field.format === 'email' ? 'email' : 'text'}
          min={field.kind !== 'text' ? field.min : undefined} max={field.kind !== 'text' ? field.max : undefined}
          maxLength={field.kind === 'text' ? field.max : undefined} step={field.kind === 'integer' ? 1 : 'any'}
          autoComplete="off" value={typeof value === 'string' ? value : ''}
          onChange={event => change(event.currentTarget.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && !event.ctrlKey && !event.metaKey) {
              event.preventDefault();
              next();
            }
          }} />}
      </fieldset>}
      {incorrect && <p role="alert" className="yard-source-elicitation-error">Enter a valid value for {field?.label}.</p>}
      {error && <p role="alert">{error}</p>}
    </div>
    <div className="yard-source-elicitation-actions">
      {field?.kind === 'choice' ? <button type="button" disabled={submitted} onClick={skip}>Skip</button> :
        <>
          {!last && <button type="button" disabled={submitted} onClick={skip}>Skip for now</button>}
          <button type="button" data-primary="" aria-label={nextLabel} disabled={submitted} onClick={() => next()}>
            {nextLabel} <kbd>{navigator.platform.includes('Mac') ? '⌘' : 'Ctrl+'}↵</kbd>
          </button>
        </>}
    </div>
  </section>;
}

function ElicitationLink({ request, submitted, error, onReply }: Actions & { request: Exclude<Elicitation, { mode: 'form' }> }) {
  const [opened, setOpened] = useState(false);
  return <section className="yard-source-approval yard-source-elicitation-link" aria-label={request.serverName + ' action required'}
    aria-busy={submitted && !error} data-source-mcp-link="" onKeyDown={event => {
      if (event.key === 'Escape' && !submitted) { event.preventDefault(); onReply(result('decline')); }
    }}>
    <div className="yard-source-elicitation-link-icon" aria-hidden="true"><Link2 size={20} /></div>
    <div className="yard-source-elicitation-link-copy">
      <h3>Action required</h3>
      <p dir="auto">{request.message || request.serverName + ' requests information'}</p>
      {request.mode === 'url' ? <p className="yard-source-elicitation-url"><span>URL</span><bdi>{request.url}</bdi></p> :
        <p role="status">This request is not supported in the browser.</p>}
    </div>
    {error && <p role="alert" className="yard-source-elicitation-link-error">{error}</p>}
    <div className="yard-source-approval-actions">
      <button type="button" aria-label="Not now" disabled={submitted} onClick={() => onReply(result('decline'))}>Not now <kbd>Esc</kbd></button>
      {request.mode === 'url' && <button type="button" data-primary="" aria-label={opened ? 'Continue' : 'Open link'} disabled={submitted} onClick={() => {
        if (opened) { onReply(result('accept', {})); return; }
        window.open(request.url, '_blank', 'noopener,noreferrer');
        setOpened(true);
      }}>{opened ? 'Continue' : 'Open link'} <kbd>↵</kbd></button>}
    </div>
  </section>;
}

export function ElicitationCard({ request, submitted, error, onReply }: Actions & { request: Elicitation }) {
  return request.mode === 'form' ? <ElicitationForm request={request} submitted={submitted} error={error} onReply={onReply} /> :
    <ElicitationLink request={request} submitted={submitted} error={error} onReply={onReply} />;
}
