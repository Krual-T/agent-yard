import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { CodeModeCatalog, overrideCodeModeModels, sessionCodeModeCatalogRequest, shouldUseCodeModeCatalog } from '../../packages/host-server/src/features/providers/code-mode-catalog.ts';

test('overrides Code Mode models while preserving every other field', () => {
  const input = { version: 1, models: [
    { slug: 'gpt-6.2-sol', tool_mode: 'code_mode_only', use_responses_lite: true, custom: { keep: true } },
    { slug: 'native', tool_mode: null, use_responses_lite: true, other: 7 },
  ] };
  const result = overrideCodeModeModels(input);
  assert.ok(result);
  const output = JSON.parse(result.json);
  assert.deepEqual(output.models[0], { slug: 'gpt-6.2-sol', tool_mode: null, use_responses_lite: false, custom: { keep: true } });
  assert.deepEqual(output.models[1], input.models[1]);
  assert.equal(result.overriddenModels, 1);
});

test('returns null for missing or already native model entries', () => {
  assert.equal(overrideCodeModeModels({}), null);
  assert.equal(overrideCodeModeModels({ models: [{ slug: 'native', tool_mode: null }] }), null);
});

test('only derives catalogs for enabled non-DeepSeek providers without an explicit catalog', () => {
  assert.equal(shouldUseCodeModeCatalog(true, undefined, false), true);
  assert.equal(shouldUseCodeModeCatalog(false, undefined, false), false);
  assert.equal(shouldUseCodeModeCatalog(true, '/custom/catalog.json', false), false);
  assert.equal(shouldUseCodeModeCatalog(true, undefined, true), false);
});

test('session config derives for the default provider and skips explicit catalogs or DeepSeek', () => {
  const config = { model_providers: { openai: { base_url: 'https://api.openai.com/v1' } } };
  assert.deepEqual(sessionCodeModeCatalogRequest(true, config), { providerId: 'openai' });
  assert.equal(sessionCodeModeCatalogRequest(true, { ...config, model_catalog_json: '/configured.json' }), null);
  assert.equal(sessionCodeModeCatalogRequest(true, { model_provider: 'deepseek', model_providers: {
    deepseek: { base_url: 'https://api.deepseek.com/v1' },
  } }), null);
});

test('derives, caches, and refreshes the Yard catalog when the source changes', async t => {
  const root = await mkdtemp(join(tmpdir(), 'yard-code-mode-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const dataDir = join(root, 'data'), codexHome = join(root, 'codex');
  await Promise.all([mkdir(dataDir), mkdir(codexHome)]);
  const source = join(codexHome, 'models_cache.json');
  await writeFile(source, JSON.stringify({ models: [{ slug: 'gpt-6.2-sol', tool_mode: 'code_mode_only', use_responses_lite: true }] }));
  const catalog = new CodeModeCatalog({ dataDir, localCodexHome: codexHome, remoteCodexHome: () => undefined });
  const first = await catalog.generate('local');
  assert.equal(first?.overriddenModels, 1);
  assert.deepEqual(JSON.parse(await readFile(join(dataDir, 'yard-direct-models.json'), 'utf8')).models[0],
    { slug: 'gpt-6.2-sol', tool_mode: null, use_responses_lite: false });
  const second = await catalog.generate('local');
  assert.equal(second?.path, first?.path);
  await writeFile(source, JSON.stringify({ models: [
    { slug: 'gpt-6.2-sol', tool_mode: 'code_mode_only', use_responses_lite: true },
    { slug: 'gpt-6.2', tool_mode: 'legacy_mode', use_responses_lite: true },
  ] }));
  const refreshed = await catalog.generate('local');
  assert.equal(refreshed?.overriddenModels, 2);
  assert.equal(JSON.parse(await readFile(join(dataDir, 'yard-direct-models.json'), 'utf8')).models.length, 2);
  assert.equal((await catalog.status('local')).sourceAvailable, true);
});

test('reports a missing source without blocking startup', async () => {
  const root = await mkdtemp(join(tmpdir(), 'yard-code-mode-missing-'));
  try {
    const catalog = new CodeModeCatalog({ dataDir: root, localCodexHome: join(root, 'missing'), remoteCodexHome: () => undefined });
    assert.equal(await catalog.generate('local'), null);
    assert.deepEqual(await catalog.status('local'), {
      sourcePath: join(root, 'missing', 'models_cache.json'), sourceAvailable: false, overriddenModels: 0, error: 'missing',
    });
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('reports malformed source without creating a derived catalog', async t => {
  const root = await mkdtemp(join(tmpdir(), 'yard-code-mode-invalid-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const codexHome = join(root, 'codex');
  await mkdir(codexHome);
  await writeFile(join(codexHome, 'models_cache.json'), '{broken');
  const catalog = new CodeModeCatalog({ dataDir: root, localCodexHome: codexHome, remoteCodexHome: () => undefined });
  assert.equal(await catalog.generate('local'), null);
  assert.equal((await catalog.status('local')).error, 'invalid');
});
