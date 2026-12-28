import type {
  SuperAgentMandateMode as Mode,
  SuperAgentEventEnvelope as Event,
  SuperAgentProfileConfig as Profile,
} from '@agent-yard/protocol';
const modes: Mode[] = ['observe', 'confirm', 'auto'];
export function restrict(...values: Mode[]) {
  if (!values.length || values.some((m) => !modes.includes(m))) throw Error('Invalid mandateMode');
  return modes[Math.min(...values.map((m) => modes.indexOf(m)))];
}
export function required(...values: unknown[]) {
  if (values.some((v) => typeof v !== 'string' || !v.trim())) throw Error('Missing required string');
}
export function validate(p: Profile) {
  required(p.id, p.name, p.workspaceCwd);
  if (
    !/^[\w-][\w.-]*$/.test(p.id) ||
    typeof p.enabled !== 'boolean' ||
    !p.router ||
    !p.worker ||
    !Array.isArray(p.sources) ||
    [p.router.engine, p.worker.engine].some((e) => e !== undefined && e !== 'codex')
  )
    throw Error('Invalid profile');
  restrict(p.defaultMode);
  for (const value of [
    p.router.inlineCharLimit,
    p.router.maxBatchSize,
    p.router.maxBatchesBeforeRotate,
    p.worker.maxConcurrent,
  ])
    if (value !== undefined && (!Number.isSafeInteger(value) || value < 1)) throw Error('Invalid limit');
  if (p.router.debounceMs !== undefined && (!Number.isSafeInteger(p.router.debounceMs) || p.router.debounceMs < 0))
    throw Error('Invalid debounce');
  for (const group of [p.sources, p.sinks ?? []])
    if (!Array.isArray(group) || new Set(group.map((s) => s.id)).size !== group.length)
      throw Error('Invalid or duplicate adapter');
  for (const s of [...p.sources, ...(p.sinks ?? [])]) {
    required(s.id);
    if (s.enabled !== undefined && typeof s.enabled !== 'boolean') throw Error('Invalid enabled flag');
    if (s.kind === 'stream-command' || s.kind === 'poll-command' || s.kind === 'command-sink') {
      required(s.command);
      if (s.args !== undefined && (!Array.isArray(s.args) || s.args.some((a) => typeof a !== 'string')))
        throw Error('Invalid command arguments');
      if (s.cwd !== undefined) required(s.cwd);
      if (
        s.env !== undefined &&
        (!s.env ||
          typeof s.env !== 'object' ||
          Array.isArray(s.env) ||
          Object.values(s.env).some((v) => typeof v !== 'string'))
      )
        throw Error('Invalid command environment');
      const delay =
        s.kind === 'command-sink' ? s.timeoutMs : s.kind === 'stream-command' ? s.restartBackoffMs : undefined;
      if (delay !== undefined && (!Number.isSafeInteger(delay) || delay < 1)) throw Error('Invalid command delay');
    }
    if ('defaultMode' in s && s.defaultMode !== undefined) restrict(s.defaultMode);
    if (s.kind === 'schedule') required(s.rrule, s.timeZone, s.eventType, s.summary);
    if (s.kind === 'poll-command') {
      required(s.eventType);
      if (!Number.isSafeInteger(s.intervalMs) || s.intervalMs < 1) throw Error('Invalid interval');
    }
  }
  if (
    p.sources.some((s) => !['webhook', 'stream-command', 'poll-command', 'schedule'].includes(s.kind)) ||
    p.sinks?.some((s) => !['command-sink', 'yard-notification'].includes(s.kind))
  )
    throw Error('Invalid adapter');
  for (const rule of p.policyRules ?? []) {
    if (rule.summaryPattern) new RegExp(rule.summaryPattern);
    if (rule.action !== 'ignore') restrict(rule.action);
    for (const list of [rule.allowedActors, rule.sourceIds, rule.eventTypes])
      if (list !== undefined && !Array.isArray(list)) throw Error('Invalid rule');
  }
  if (p.trustedHumanActors !== undefined && !Array.isArray(p.trustedHumanActors))
    throw Error('Invalid trustedHumanActors');
}
export function evaluate(p: Profile, e: Event) {
  required(e.nativeEventId, e.sourceId, e.summary, e.eventType);
  if (e.occurredAt !== undefined && !Number.isSafeInteger(e.occurredAt)) throw Error('Invalid occurredAt');
  for (const field of [e.threadKey, e.actorId, e.actorName])
    if (field != null && typeof field !== 'string') throw Error('Invalid event metadata');
  const source = p.sources.find((s) => s.id === e.sourceId && s.enabled !== false);
  if (!source) throw Error('Unknown or disabled source');
  const direct = !!(e.actorId && p.trustedHumanActors?.includes(e.actorId) && e.isHumanDirect === true);
  let mode = restrict(p.defaultMode, source.defaultMode ?? p.defaultMode),
    ignore = false;
  for (const rule of p.policyRules ?? []) {
    if (
      (rule.sourceIds && !rule.sourceIds.includes(e.sourceId)) ||
      (rule.eventTypes && !rule.eventTypes.includes(e.eventType)) ||
      (rule.summaryPattern && !new RegExp(rule.summaryPattern).test(e.summary))
    )
      continue;
    if (rule.allowedActors && !rule.allowedActors.includes(e.actorId ?? '')) {
      if (rule.action !== 'ignore') ignore = true;
      continue;
    }
    if (rule.action === 'ignore') ignore = true;
    else mode = restrict(mode, rule.action);
  }
  return { mode, ignore, direct, urgent: direct && e.urgent === true };
}
export function evaluateOutbound(p: Profile, mode: Mode, sinkId: string) {
  if (!p.sinks?.some((s) => s.id === sinkId && s.enabled !== false)) throw Error('Unknown or disabled sink');
  return restrict(p.defaultMode, mode);
}
