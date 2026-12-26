import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { modelSelection } from '@agent-yard/agent-core';
import { record, type ObjectValue } from '@agent-yard/protocol';
import type { CodexConnection } from '../../packages/host-server/src/codex/codex.ts';
import {
  DEFAULT_RESPONSES_REASONING_EFFORTS,
  defaultUpstreamReasoningEfforts,
  ModelProviders,
  resolveProviderModelsUrl,
  shouldUseNativeProviderModels,
} from '../../packages/host-server/src/features/providers/model-providers.ts';

// Plan 5.5 is the contract; only Codex RPC and external HTTP are substituted.
const STANDARD_EFFORTS = ['low', 'medium', 'high', 'xhigh'];
const dashscope: ObjectValue = { name: 'DashScope', base_url: 'https://dashscope.test/v1', wire_api: 'responses' };
const official: ObjectValue = { name: 'OpenAI', requires_openai_auth: true };
const relay: ObjectValue = {
  name: 'OpenAI relay', base_url: 'https://relay.test/v1',
  model_catalog_url: 'https://catalog.test/relay/models?version=1', wire_api: 'responses',
};

function nativeModel(id: string): ObjectValue {
  return {
    id, model: id, displayName: id, description: 'fixture metadata', hidden: false, isDefault: false,
    supportedReasoningEfforts: [{ reasoningEffort: 'high', description: 'fixture high' }, { reasoningEffort: 'xhigh', description: 'fixture xhigh' }],
    defaultReasoningEffort: 'high', inputModalities: ['text', 'image'], supportsPersonality: true,
  };
}
const native = [nativeModel('gpt-native'), nativeModel('gpt-shared')];

function effortIds(value: unknown) {
  assert.ok(Array.isArray(value));
  return value.map(entry => record(entry).reasoningEffort);
}

const nativeCases: Array<{ name: string; definition: ObjectValue; providerId?: string; activeProviderId?: string; owner?: unknown; expected: boolean }> = [
  { name: 'active custom base without catalog', definition: dashscope, expected: false },
  { name: 'inactive custom base without catalog', definition: dashscope, activeProviderId: 'Other', expected: false },
  { name: 'official auth with custom base', definition: { ...dashscope, requires_openai_auth: true }, expected: true },
  { name: 'a truthy non-boolean auth flag is not official auth', definition: { ...dashscope, requires_openai_auth: 'true' }, expected: false },
  { name: 'no custom base', definition: {}, expected: true },
  { name: 'non-string base', definition: { base_url: null }, expected: true },
  { name: 'active catalog URL with no owner', definition: relay, expected: true },
  { name: 'active catalog URL owned by itself', definition: relay, owner: 'Fixture', expected: true },
  { name: 'active catalog URL with null owner', definition: relay, owner: null, expected: true },
  { name: 'active catalog URL owned elsewhere', definition: relay, owner: 'Other', expected: false },
  { name: 'inactive catalog URL', definition: relay, activeProviderId: 'Other', expected: false },
  { name: 'empty catalog URL', definition: { ...dashscope, model_catalog_url: '' }, expected: false },
  { name: 'whitespace catalog URL', definition: { ...dashscope, model_catalog_url: ' \t ' }, expected: false },
  { name: 'non-string catalog URL', definition: { ...dashscope, model_catalog_url: 42 }, expected: false },
  { name: 'DeepSeek with catalog URL', definition: { base_url: 'https://api.deepseek.com/v1', model_catalog_url: 'https://catalog.test/deepseek' }, expected: false },
  { name: 'DeepSeek wins over OpenAI auth flag', definition: { base_url: 'https://api.deepseek.com/v1', requires_openai_auth: true }, expected: false },
];

for (const { name, definition, providerId = 'Fixture', activeProviderId = 'Fixture', owner, expected } of nativeCases) {
  test(`PROVIDER-NATIVE: ${name}`, () => {
    assert.equal(shouldUseNativeProviderModels({
      providerId, activeProviderId, definition, yardCatalogProvider: owner,
    }), expected);
  });
}

test('PROVIDER-URL: explicit catalog URL wins over base and base paths gain exactly one models suffix', () => {
  for (const base_url of ['https://provider.test/v1', 'https://provider.test/v1/']) {
    assert.equal(resolveProviderModelsUrl({ base_url })?.href, 'https://provider.test/v1/models');
  }
  assert.equal(resolveProviderModelsUrl({ base_url: 'http://127.0.0.1:1234/api/' })?.href, 'http://127.0.0.1:1234/api/models');
  assert.equal(resolveProviderModelsUrl(relay)?.href, relay.model_catalog_url);
  assert.equal(resolveProviderModelsUrl({ model_catalog_url: 'https://catalog.test/models?version=2' })?.href, 'https://catalog.test/models?version=2');
  assert.equal(resolveProviderModelsUrl({ ...dashscope, model_catalog_url: '  ' })?.href, 'https://dashscope.test/v1/models');
  assert.equal(resolveProviderModelsUrl({ ...relay, requires_openai_auth: true }), null);
});

test('PROVIDER-URL: unsafe protocols are rejected for both URL sources', () => {
  for (const invalid of ['file:///tmp/catalog.json', 'ftp://catalog.test/models', 'data:application/json,{}', 'javascript:void(0)']) {
    assert.throws(() => resolveProviderModelsUrl({ base_url: invalid }), Error);
    assert.throws(() => resolveProviderModelsUrl({ ...dashscope, model_catalog_url: invalid }), Error);
  }
});

test('PROVIDER-EFFORT: Responses defaults expose four efforts in fresh arrays and chat remains empty', () => {
  assert.deepEqual(effortIds(DEFAULT_RESPONSES_REASONING_EFFORTS), STANDARD_EFFORTS);
  for (const definition of [{}, { wire_api: 'responses' }]) {
    const first = defaultUpstreamReasoningEfforts(definition);
    const second = defaultUpstreamReasoningEfforts(definition);
    assert.deepEqual(effortIds(first), STANDARD_EFFORTS);
    assert.notEqual(first, DEFAULT_RESPONSES_REASONING_EFFORTS);
    assert.notEqual(first, second);
    first.pop();
    assert.deepEqual(effortIds(second), STANDARD_EFFORTS);
    assert.deepEqual(effortIds(DEFAULT_RESPONSES_REASONING_EFFORTS), STANDARD_EFFORTS);
  }
  assert.deepEqual(defaultUpstreamReasoningEfforts({ wire_api: 'chat' }), []);
});

type HttpRoute = { data?: unknown; status?: number; reject?: boolean };
function providerFixture(config: ObjectValue, options: {
  routes?: Map<string, HttpRoute>;
  nativePages?: ObjectValue[][];
  globals?: ObjectValue;
} = {}) {
  const requests: Array<{ method: string; params: ObjectValue }> = [];
  const httpRequests: Array<{ url: string; headers: Headers }> = [];
  const routes = options.routes ?? new Map<string, HttpRoute>();
  const nativePages = options.nativePages ?? [native];
  const connection = {
    async request(method: string, params: ObjectValue = {}): Promise<unknown> {
      requests.push({ method, params });
      if (method === 'config/read') return { config: structuredClone(config) };
      if (method === 'model/list') {
        const index = params.cursor == null ? 0 : Number(params.cursor);
        assert.ok(Number.isInteger(index) && index >= 0 && index < nativePages.length);
        return { data: nativePages[index], nextCursor: index + 1 < nativePages.length ? String(index + 1) : null };
      }
      if (method === 'fs/readFile') {
        assert.equal(typeof params.path, 'string');
        return { dataBase64: (await readFile(params.path as string)).toString('base64') };
      }
      throw new Error(`unexpected external RPC: ${method}`);
    },
  } as unknown as CodexConnection;
  const fetchBoundary: typeof fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    httpRequests.push({ url, headers: new Headers(init?.headers) });
    const route = routes.get(url);
    assert.ok(route, `unexpected external URL: ${url}`);
    if (route.reject) throw new TypeError('fixture network failure');
    return Response.json(route.data ?? {}, { status: route.status ?? 200 });
  };
  const providers = new ModelProviders({ globals: options.globals ?? {}, persist: async () => {}, fetch: fetchBoundary });
  return { providers, connection, routes, requests, httpRequests };
}

async function allModels(fixture: ReturnType<typeof providerFixture>) {
  const models: ObjectValue[] = [];
  const cursors = new Set<string>();
  let cursor: string | null = null;
  do {
    const page = await fixture.providers.models('local', fixture.connection, { includeHidden: true, limit: 100, cursor });
    assert.ok(Array.isArray(page.data));
    models.push(...page.data.map(record));
    assert.ok(page.nextCursor === null || typeof page.nextCursor === 'string');
    cursor = page.nextCursor;
    if (cursor !== null) {
      assert.equal(cursors.has(cursor), false, 'provider pagination must make progress');
      cursors.add(cursor);
    }
  } while (cursor !== null);
  return models;
}

function identities(models: readonly ObjectValue[]) {
  return models.map(model => {
    assert.equal(model.id, model.model);
    const selection = modelSelection(model.model);
    assert.ok(selection);
    return selection;
  });
}

function modelsFor(models: readonly ObjectValue[], provider: string) {
  return models.filter(model => modelSelection(model.model)?.provider === provider);
}

test('PROVIDER-ROUTING: active DashScope uses its own upstream, never Codex OpenAI models', async () => {
  const fixture = providerFixture({
    model_provider: 'DashScope', model: 'qwen-fixture',
    model_providers: { openai: official, DashScope: dashscope },
  }, {
    routes: new Map([['https://dashscope.test/v1/models', { data: { data: [{ id: 'qwen-fixture' }] } }]]),
  });
  const models = await allModels(fixture);
  // Mutation: restoring "active provider => native" fails the identities and URL assertions.
  assert.deepEqual(identities(models), [
    { provider: 'DashScope', model: 'qwen-fixture' },
    { provider: 'openai', model: 'gpt-native' },
    { provider: 'openai', model: 'gpt-shared' },
  ]);
  assert.deepEqual(fixture.httpRequests.map(request => request.url), ['https://dashscope.test/v1/models']);
  assert.equal(models[0]!.isDefault, true);
  assert.deepEqual(effortIds(models[0]!.supportedReasoningEfforts), STANDARD_EFFORTS);
  assert.equal(models[0]!.defaultReasoningEffort, null);
  assert.equal(modelsFor(models, 'DashScope').some(model => modelSelection(model.model)?.model === 'gpt-native'), false);
});

for (const wire_api of ['responses', undefined, 'chat']) {
  test(`PROVIDER-EFFORT: real upstream mapping preserves known metadata and handles wire_api=${wire_api ?? 'unset'}`, async () => {
    const definition = { ...dashscope };
    if (wire_api === undefined) delete definition.wire_api;
    else definition.wire_api = wire_api;
    const fixture = providerFixture({
      model_provider: 'Other', model_providers: { Other: official, DashScope: definition },
    }, {
      routes: new Map([['https://dashscope.test/v1/models', { data: { data: [
        { id: 'qwen-new' }, { id: 'gpt-shared' }, {}, { id: '' }, { id: 7 }, null,
      ] } }]]),
    });
    const models = modelsFor(await allModels(fixture), 'DashScope');
    assert.deepEqual(identities(models), [
      { provider: 'DashScope', model: 'qwen-new' }, { provider: 'DashScope', model: 'gpt-shared' },
    ]);
    assert.deepEqual(effortIds(models[0]!.supportedReasoningEfforts), wire_api === 'chat' ? [] : STANDARD_EFFORTS);
    assert.equal(models[0]!.defaultReasoningEffort, null);
    assert.deepEqual(models[1]!.supportedReasoningEfforts, native[1]!.supportedReasoningEfforts);
    assert.equal(models[1]!.defaultReasoningEffort, 'high');
    assert.deepEqual(models[1]!.inputModalities, ['text', 'image']);
    assert.equal(models[1]!.supportsPersonality, true);
  });
}

test('PROVIDER-CATALOG: an active relay with a catalog URL reuses the Codex-native catalog', async () => {
  const fixture = providerFixture({
    model_provider: 'Relay', model: 'gpt-shared', model_providers: { Relay: relay },
  });
  const models = await allModels(fixture);
  assert.deepEqual(identities(models), [{ provider: 'Relay', model: 'gpt-native' }, { provider: 'Relay', model: 'gpt-shared' }]);
  assert.deepEqual(models[1]!.supportedReasoningEfforts, native[1]!.supportedReasoningEfforts);
  assert.equal(models[1]!.defaultReasoningEffort, 'high');
  assert.equal(models[1]!.isDefault, true);
  assert.deepEqual(fixture.httpRequests, []);
  assert.equal((await fixture.providers.snapshot('local', fixture.connection)).providers[0]!.error, undefined);
});

test('PROVIDER-CATALOG: an inactive relay fetches its explicit catalog URL and inherits metadata from later native pages', async () => {
  const known = nativeModel('gpt-second-page');
  const fixture = providerFixture({
    model_provider: 'DashScope',
    model_providers: { Relay: relay, DashScope: dashscope },
  }, {
    nativePages: [[native[0]!], [known]],
    routes: new Map([
      ['https://dashscope.test/v1/models', { data: { data: [{ id: 'qwen-fixture' }] } }],
      ['https://catalog.test/relay/models?version=1', { data: { data: [{ id: 'gpt-second-page' }] } }],
    ]),
  });
  const models = await allModels(fixture);
  const relayModels = modelsFor(models, 'Relay');
  assert.deepEqual(identities(relayModels), [{ provider: 'Relay', model: 'gpt-second-page' }]);
  assert.deepEqual(relayModels[0]!.supportedReasoningEfforts, known.supportedReasoningEfforts);
  assert.equal(relayModels[0]!.defaultReasoningEffort, known.defaultReasoningEffort);
  assert.deepEqual(fixture.httpRequests.map(request => request.url).sort(), [
    'https://catalog.test/relay/models?version=1', 'https://dashscope.test/v1/models',
  ]);
  assert.deepEqual(fixture.requests.filter(request => request.method === 'model/list').map(request => request.params.cursor), [null, '1']);
});

test('PROVIDER-CATALOG: explicit model_catalog_json keeps its declared effort and excludes native-only models', async t => {
  const root = await mkdtemp(join(tmpdir(), 'yard-provider-catalog-contract-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const path = join(root, 'models.json');
  await writeFile(path, JSON.stringify({ models: [{
    slug: 'declared-model', display_name: 'Declared fixture', default_reasoning_level: 'max',
    supported_reasoning_levels: [{ effort: 'low', description: 'fixture low' }, { effort: 'max', description: 'fixture max' }],
    input_modalities: ['text'], visibility: 'list',
  }] }));
  const fixture = providerFixture({
    model_provider: 'Explicit', model: 'declared-model', model_catalog_json: path,
    model_providers: { Explicit: dashscope },
  });
  const models = await allModels(fixture);
  assert.deepEqual(identities(models), [{ provider: 'Explicit', model: 'declared-model' }]);
  assert.deepEqual(effortIds(models[0]!.supportedReasoningEfforts), ['low', 'max']);
  assert.equal(models[0]!.defaultReasoningEffort, 'max');
  assert.deepEqual(fixture.httpRequests, []);
  assert.equal(fixture.requests.some(request => request.method === 'fs/readFile' && request.params.path === path), true);
});

test('PROVIDER-CATALOG: a Yard catalog owned elsewhere cannot be relabeled as the active relay native catalog', async t => {
  const root = await mkdtemp(join(tmpdir(), 'yard-provider-owner-contract-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const path = join(root, 'owner-models.json');
  await writeFile(path, JSON.stringify({ models: [{ slug: 'owner-only', supported_reasoning_levels: [] }] }));
  const fixture = providerFixture({
    model_provider: 'Relay', model_catalog_json: path,
    model_providers: { Owner: { ...dashscope }, Relay: relay },
  }, {
    globals: { 'model-catalog-provider-by-host-id': { local: { [path]: 'Owner' } } },
    nativePages: [[nativeModel('owner-only')]],
    routes: new Map([['https://catalog.test/relay/models?version=1', { data: { data: [{ id: 'relay-only' }] } }]]),
  });
  const models = await allModels(fixture);
  assert.deepEqual(identities(models), [{ provider: 'Relay', model: 'relay-only' }, { provider: 'Owner', model: 'owner-only' }]);
  assert.deepEqual(fixture.httpRequests.map(request => request.url), ['https://catalog.test/relay/models?version=1']);
});

test('PROVIDER-DEEPSEEK: active DeepSeek retains low/high/max and its own default', async () => {
  const fixture = providerFixture({
    model_provider: 'DeepSeek', model: 'deepseek-v4-pro',
    model_providers: { openai: official, DeepSeek: { base_url: 'https://api.deepseek.com/v1', wire_api: 'responses' } },
  });
  const models = await allModels(fixture);
  const deepseek = modelsFor(models, 'DeepSeek');
  assert.deepEqual(identities(deepseek), [
    { provider: 'DeepSeek', model: 'deepseek-flash' }, { provider: 'DeepSeek', model: 'deepseek-v4-pro' },
  ]);
  for (const model of deepseek) {
    assert.deepEqual(effortIds(model.supportedReasoningEfforts), ['low', 'high', 'max']);
    assert.equal(model.defaultReasoningEffort, 'high');
  }
  assert.equal(identities(models)[0]!.provider, 'DeepSeek');
  assert.deepEqual(fixture.httpRequests, []);
});

test('PROVIDER-PAGING: active provider leads page one ahead of a 197-model catalog and remaining order is stable', async () => {
  const large = Array.from({ length: 197 }, (_, index) => ({ id: `large-${index}` }));
  const fixture = providerFixture({
    model_provider: 'Active', model: 'active-model',
    model_providers: {
      Large: { base_url: 'https://large.test/v1' },
      Tail: { base_url: 'https://tail.test/v1' },
      Active: { base_url: 'https://active.test/v1' },
    },
  }, {
    routes: new Map([
      ['https://large.test/v1/models', { data: { data: large } }],
      ['https://tail.test/v1/models', { data: { data: [{ id: 'tail-model' }] } }],
      ['https://active.test/v1/models', { data: { data: [{ id: 'active-model' }] } }],
    ]),
  });
  const first = await fixture.providers.models('local', fixture.connection, { limit: 100 });
  assert.ok(Array.isArray(first.data));
  assert.equal(first.data.length, 100);
  assert.deepEqual(identities(first.data.map(record))[0], { provider: 'Active', model: 'active-model' });
  assert.equal(typeof first.nextCursor, 'string');
  const models = await allModels(fixture);
  assert.equal(models.length, 199);
  assert.deepEqual(identities(models), [
    { provider: 'Active', model: 'active-model' },
    ...large.map(model => ({ provider: 'Large', model: model.id })),
    { provider: 'Tail', model: 'tail-model' },
  ]);
  assert.equal(models.filter(model => model.isDefault).length, 1);
});

for (const [name, failure] of [
  ['network', { reject: true }],
  ['HTTP 503', { status: 503 }],
  ['malformed payload', { data: { models: [] } }],
] satisfies Array<[string, HttpRoute]>) {
  test(`PROVIDER-FAILURE: ${name} isolates a failing active provider and recovery clears its error`, async () => {
    const routes = new Map<string, HttpRoute>([
      ['https://bad.test/v1/models', failure],
      ['https://good.test/v1/models', { data: { data: [{ id: 'good-model' }] } }],
    ]);
    const fixture = providerFixture({
      model_provider: 'Bad',
      model_providers: {
        openai: official, Bad: { base_url: 'https://bad.test/v1' }, Good: { base_url: 'https://good.test/v1' },
      },
    }, { routes });
    const models = await allModels(fixture);
    assert.equal(modelsFor(models, 'Bad').length, 0);
    assert.deepEqual(identities(modelsFor(models, 'Good')), [{ provider: 'Good', model: 'good-model' }]);
    assert.deepEqual(identities(modelsFor(models, 'openai')), [
      { provider: 'openai', model: 'gpt-native' }, { provider: 'openai', model: 'gpt-shared' },
    ]);
    const status = await fixture.providers.snapshot('local', fixture.connection);
    assert.equal(typeof status.providers.find(provider => provider.id === 'Bad')?.error, 'string');
    assert.equal(status.providers.find(provider => provider.id === 'Good')?.error, undefined);
    routes.set('https://bad.test/v1/models', { data: { data: [{ id: 'recovered-model' }] } });
    fixture.providers.invalidate('local');
    const recovered = await allModels(fixture);
    assert.deepEqual(identities(recovered)[0], { provider: 'Bad', model: 'recovered-model' });
    assert.equal((await fixture.providers.snapshot('local', fixture.connection)).providers.find(provider => provider.id === 'Bad')?.error, undefined);
  });
}

test('PROVIDER-EMPTY: an empty upstream is not silently replaced with native models', async () => {
  const fixture = providerFixture({
    model_provider: 'DashScope', model_providers: { DashScope: dashscope },
  }, {
    routes: new Map([['https://dashscope.test/v1/models', { data: { data: [] } }]]),
  });
  assert.deepEqual(await allModels(fixture), []);
  assert.equal((await fixture.providers.snapshot('local', fixture.connection)).providers[0]!.error, undefined);
});
