import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PersistedStateStartup } from '../src/native/persisted-state-startup.ts';
import type { HydrationOptions } from '../src/native/persisted-state-startup.ts';

for (const early of [false, true]) test(`original hydration transfers one subscription (completed early: ${early})`, () => {
  const startup = new PersistedStateStartup();
  let current: HydrationOptions | undefined, starts = 0, stops = 0;
  const permissions: boolean[] = [], updates: boolean[] = [];
  startup.prepare(options => { starts++; current = options; return () => { stops++; }; }, value => permissions.push(value));
  if (early) current!.onHydrated(true);
  assert.equal(startup.isHydrated(), early);
  assert.equal(startup.isHydrated(['excluded']), false);
  assert.equal(startup.get(['excluded']), undefined);
  const hydrate = startup.get()!;
  assert.equal(startup.get(), hydrate, 'render replay reads the same function without transferring ownership');
  const stop = hydrate({ onHydrated: value => updates.push(value) });
  assert.equal(startup.get(), undefined);
  assert.equal(starts, 1);
  assert.deepEqual(updates, early ? [true] : []);
  current!.onHydrated(false);
  assert.deepEqual(updates, early ? [true, false] : [false]);
  assert.deepEqual(permissions, early ? [true, false] : [false]);
  startup.dispose();
  assert.equal(stops, 0, 'provider owns the adopted subscription');
  stop();
  assert.equal(stops, 1);
  const replayStop = hydrate({ onHydrated: value => updates.push(value) });
  assert.equal(starts, 2, 'effect replay reuses the original hydrator');
  current!.onHydrated(true);
  assert.equal(updates.at(-1), true);
  replayStop();
  assert.equal(stops, 2);
});

test('closing before adoption cleans up the original restoration', () => {
  const startup = new PersistedStateStartup();
  let stopped = false;
  startup.prepare(() => () => { stopped = true; }, () => {});
  startup.get(); // A render which never commits must leave page cleanup intact.
  startup.dispose();
  assert.equal(stopped, true);
  assert.equal(startup.get(), undefined);
});

test('a failed setup leaves the original provider path available', () => {
  const startup = new PersistedStateStartup();
  assert.throws(() => startup.prepare(() => { throw new Error('hydrate failed'); }, () => {}), /hydrate failed/);
  assert.equal(startup.get(), undefined);
  assert.equal(startup.isHydrated(), false);
});
