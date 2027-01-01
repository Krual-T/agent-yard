import { spawn, execFile } from 'node:child_process';
import { createInterface } from 'node:readline';
import { promisify } from 'node:util';
import type {
  SuperAgentEventEnvelope as Event,
  SuperAgentProfileConfig as Profile,
  SuperAgentProfileSnapshot,
} from '@agent-yard/protocol';
import { nextOccurrence } from '../automations/automation-recurrence.ts';
import { Store, hash } from './store.ts';
export function startSources(
  store: Store,
  p: Profile,
  emit: (event: Event) => void,
  rotate: () => void,
  changed: () => void,
) {
  const states: SuperAgentProfileSnapshot['sourceStates'] = Object.create(null);
  const controller = new AbortController(),
    { signal } = controller;
  const timers = new Set<NodeJS.Timeout>();
  function later(fn: () => void, ms: number) {
    if (signal.aborted) return;
    const timer = setTimeout(
      () => {
        timers.delete(timer);
        fn();
      },
      Math.min(ms, 2147483647),
    );
    timers.add(timer);
    timer.unref();
  }
  function schedule(
    rrule: string,
    timeZone: string,
    anchor: number,
    fire: (due: number) => void,
    error: (e: unknown) => void,
    after = anchor,
  ) {
    async function next(after: number) {
      try {
        const due = await nextOccurrence({ rrule, timeZone, anchor }, after);
        if (!due || signal.aborted) return;
        function check() {
          if (!due || signal.aborted) return;
          if (Date.now() < due) return later(check, due - Date.now());
          try {
            fire(due);
            void next(Math.max(Date.now(), due));
          } catch (e) {
            error(e);
          }
        }
        check();
      } catch (e) {
        error(e);
      }
    }
    void next(after);
  }
  if (p.router.rotateRrule)
    schedule(p.router.rotateRrule, p.router.rotateTimeZone ?? 'Asia/Shanghai', Date.now(), rotate, console.warn);
  for (const s of p.sources) {
    const state = (states[s.id] = { status: 'stopped' } as (typeof states)[string]);
    if (s.enabled === false) continue;
    state.status = 'running';
    const send = (e: Event) => {
      if (signal.aborted) return;
      emit({ ...e, sourceId: s.id });
      state.lastEventAt = Date.now();
      state.status = 'running';
      state.lastError = null;
      changed();
    };
    const error = (e: unknown) => {
      if (signal.aborted) return;
      state.status = 'error';
      state.lastError = String(e);
      console.warn('superagent source', p.id, s.id, String(e));
      changed();
    };
    const cursor = () =>
      store.one<{ cursorValue: string }>(
        'SELECT cursor_value FROM source_cursors WHERE profile_id=? AND source_id=?',
        p.id,
        s.id,
      )?.cursorValue;
    const save = (value: string) =>
      store.run('INSERT OR REPLACE INTO source_cursors VALUES(?,?,?,?)', p.id, s.id, value, Date.now());
    if (s.kind === 'schedule') {
      // Retain DTSTART across restarts: shifting it changes COUNT and interval phase.
      const [anchor, last] = (cursor() ?? String(Date.now())).split(':').map(Number);
      save(`${anchor}:${last ?? anchor}`);
      schedule(
        s.rrule,
        s.timeZone,
        anchor,
        (due) => {
          send({
            sourceId: s.id,
            nativeEventId: String(due),
            eventType: s.eventType,
            summary: s.summary,
            payload: s.payload,
            occurredAt: due,
          });
          save(`${anchor}:${due}`);
        },
        error,
        last ?? anchor,
      );
      continue;
    }
    if (s.kind === 'webhook') continue;
    const options = { cwd: s.cwd ?? p.workspaceCwd, env: { ...process.env, ...s.env }, signal };
    if (s.kind === 'poll-command') {
      const poll = async () => {
        try {
          const { stdout } = await promisify(execFile)(s.command, s.args ?? [], {
            ...options,
            timeout: 60000,
            killSignal: 'SIGKILL',
          });
          if (signal.aborted || !stdout.trim()) return;
          const digest = hash(stdout);
          if (cursor() === digest) return;
          const lines = stdout.trim().split(/\r?\n/).filter(Boolean);
          const items = pollItems(stdout, lines);
          const defaults = { sourceId: s.id, eventType: s.eventType };
          if (items) {
            items.forEach((item, idx) => send({
              ...defaults,
              nativeEventId: items.length === 1 ? digest.slice(0, 16) : `${digest.slice(0, 14)}:${idx}`,
              ...item,
            }));
          } else {
            send({ ...defaults, nativeEventId: digest.slice(0, 16), summary: lines[0] ?? '', payload: stdout });
          }
          save(digest);
        } catch (e) {
          error(e);
        } finally {
          later(poll, s.intervalMs);
        }
      };
      void poll();
      continue;
    }
    const base = s.restartBackoffMs ?? 1000;
    let delay = base;
    const stream = () => {
      try {
        const child = spawn(s.command, s.args ?? [], {
          ...options,
          killSignal: 'SIGKILL',
          stdio: ['ignore', 'pipe', 'ignore'],
        });
        const startedAt = Date.now();
        child.on('error', error);
        createInterface({ input: child.stdout }).on('line', (line) => {
          try {
            send(JSON.parse(line));
          } catch (e) {
            error(e);
          }
        });
        child.on('close', (code) => {
          error(`Stream exited: ${code}`);
          if (Date.now() - startedAt > 30000) delay = base;
          later(stream, delay);
          delay = Math.min(30000, delay * 2);
        });
      } catch (e) {
        error(e);
        later(stream, delay);
      }
    };
    stream();
  }
  return {
    states,
    close() {
      controller.abort();
      for (const timer of timers) clearTimeout(timer);
    },
  };
}

function pollItems(stdout: string, lines: string[]) {
  const parse = (text: string): unknown => {
    try { return JSON.parse(text); } catch { return null; }
  };
  const valid = (item: unknown): item is { summary: string } =>
    !!item && typeof item === 'object' && 'summary' in item && typeof item.summary === 'string';
  const value = parse(stdout);
  if (valid(value)) return [value];
  if (Array.isArray(value) && value.length && value.every(valid)) return value;
  const rows = lines.map(parse);
  return rows.length && rows.every(valid) ? rows : null;
}
