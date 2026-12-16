/** Compare the numeric release prefix so local dev versions do not look older than their base release. */
export function newerVersion(latest?: string, current?: string) {
  if (!latest || !current) return false;
  const parse = (value: string) => /^(\d+)\.(\d+)\.(\d+)/.exec(value)?.slice(1).map(Number);
  const next = parse(latest), active = parse(current);
  if (!next || !active) return false;
  for (let index = 0; index < 3; index++) {
    if (next[index] !== active[index]) return next[index] > active[index];
  }
  return false;
}
