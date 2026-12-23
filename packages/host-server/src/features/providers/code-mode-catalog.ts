import { createHash } from 'node:crypto';
import { chmod, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { CodexConnection } from '../../codex/codex.ts';
import { record } from '@agent-yard/protocol';
import type { ObjectValue } from '@agent-yard/protocol';
import { isDeepseekProvider } from './deepseek-models.ts';

export interface CodeModeCatalogStatus {
  sourcePath: string;
  sourceAvailable: boolean;
  overriddenModels: number;
  generatedPath?: string;
  error?: 'missing' | 'invalid';
}

export interface CodeModeCatalogResult {
  path: string;
  overriddenModels: number;
  status: CodeModeCatalogStatus;
}

export interface CodeModeCatalogOptions {
  dataDir: string;
  localCodexHome: string;
  remoteCodexHome(hostId: string): string | undefined;
}

export function shouldUseCodeModeCatalog(disabled: boolean, explicitCatalog: string | undefined, deepseekProvider: boolean) {
  return disabled && explicitCatalog === undefined && !deepseekProvider;
}

export function sessionCodeModeCatalogRequest(disabled: boolean, rawConfig: unknown,
  overrides: Record<string, unknown> = {}, providerOverride?: string) {
  const config = record(rawConfig);
  const profile = typeof config.profile === 'string' ? record(record(config.profiles)[config.profile]) : {};
  const effectiveConfig: ObjectValue = { ...config, ...profile,
    model_providers: { ...record(config.model_providers), ...record(profile.model_providers) } };
  const providerId = providerOverride ?? (typeof overrides.model_provider === 'string'
    ? overrides.model_provider : typeof effectiveConfig.model_provider === 'string' ? effectiveConfig.model_provider : 'openai');
  const providerDefinition = record(record(effectiveConfig.model_providers)[providerId]);
  const explicitCatalog = typeof overrides.model_catalog_json === 'string' ? overrides.model_catalog_json
    : typeof effectiveConfig.model_catalog_json === 'string' ? effectiveConfig.model_catalog_json : undefined;
  return shouldUseCodeModeCatalog(disabled, explicitCatalog, isDeepseekProvider(providerDefinition))
    ? { providerId } : null;
}

/** Apply only the compatibility fields needed to leave Code Mode. */
export function overrideCodeModeModels(value: unknown): { json: string; overriddenModels: number } | null {
  const catalog = record(value);
  if (!Array.isArray(catalog.models)) return null;
  let overriddenModels = 0;
  const models = catalog.models.map(value => {
    const model = record(value);
    if (typeof model.tool_mode !== 'string' || !model.tool_mode) return value;
    overriddenModels++;
    return { ...model, tool_mode: null, use_responses_lite: false };
  });
  if (!overriddenModels) return null;
  return { json: JSON.stringify({ ...catalog, models }) + '\n', overriddenModels };
}

interface CacheEntry {
  sourceHash: string;
  result: CodeModeCatalogResult | null;
  status: CodeModeCatalogStatus;
}

/** Reads the upstream cache and owns Yard's derived catalog files. */
export class CodeModeCatalog {
  private cache = new Map<string, CacheEntry>();
  private readonly options: CodeModeCatalogOptions;
  constructor(options: CodeModeCatalogOptions) { this.options = options; }

  async generate(hostId: string, connection?: CodexConnection): Promise<CodeModeCatalogResult | null> {
    const source = await this.readSource(hostId, connection);
    if (!source) return null;
    const cached = this.cache.get(hostId);
    if (cached?.sourceHash === source.hash && (cached.result || cached.status.overriddenModels === 0 || cached.status.error)) return cached.result;
    let parsed: unknown;
    try { parsed = JSON.parse(source.text); }
    catch {
      const status: CodeModeCatalogStatus = { sourcePath: source.path, sourceAvailable: true, overriddenModels: 0, error: 'invalid' };
      this.cache.set(hostId, { sourceHash: source.hash, result: null, status });
      return null;
    }
    const overridden = overrideCodeModeModels(parsed);
    if (!overridden) {
      const status: CodeModeCatalogStatus = { sourcePath: source.path, sourceAvailable: true, overriddenModels: 0 };
      this.cache.set(hostId, { sourceHash: source.hash, result: null, status });
      return null;
    }
    const remoteCodexHome = hostId === 'local' ? undefined : this.options.remoteCodexHome(hostId);
    if (hostId !== 'local' && !remoteCodexHome) return null;
    const generatedPath = hostId === 'local'
      ? join(this.options.dataDir, 'yard-direct-models.json')
      : join(remoteCodexHome!, 'yard-direct-models.json');
    try {
      if (hostId === 'local') {
        await writeFile(generatedPath, overridden.json, { mode: 0o600 });
        await chmod(generatedPath, 0o600);
      } else if (connection) {
        await connection.request('fs/writeFile', { path: generatedPath, dataBase64: Buffer.from(overridden.json).toString('base64') }, { mutating: true });
      } else return null;
    } catch { return null; }
    const status: CodeModeCatalogStatus = { sourcePath: source.path, sourceAvailable: true,
      overriddenModels: overridden.overriddenModels, generatedPath };
    const result = { path: generatedPath, overriddenModels: overridden.overriddenModels, status };
    this.cache.set(hostId, { sourceHash: source.hash, result, status });
    return result;
  }

  async status(hostId: string, connection?: CodexConnection): Promise<CodeModeCatalogStatus> {
    const source = await this.readSource(hostId, connection);
    if (!source) return { sourcePath: this.sourcePath(hostId), sourceAvailable: false, overriddenModels: 0, error: 'missing' };
    const cached = this.cache.get(hostId);
    if (cached?.sourceHash === source.hash) return cached.status;
    try {
      const parsed = JSON.parse(source.text);
      const overridden = overrideCodeModeModels(parsed);
      const status: CodeModeCatalogStatus = { sourcePath: source.path, sourceAvailable: true, overriddenModels: overridden?.overriddenModels ?? 0,
        ...(cached?.result?.path ? { generatedPath: cached.result.path } : {}) };
      this.cache.set(hostId, { sourceHash: source.hash, result: cached?.sourceHash === source.hash ? cached.result : null, status });
      return status;
    } catch {
      return { sourcePath: source.path, sourceAvailable: true, overriddenModels: 0, error: 'invalid' };
    }
  }

  private sourcePath(hostId: string) {
    const codexHome = hostId === 'local' ? this.options.localCodexHome : this.options.remoteCodexHome(hostId);
    return join(codexHome ?? '', 'models_cache.json');
  }

  private async readSource(hostId: string, connection?: CodexConnection): Promise<{ path: string; text: string; hash: string } | null> {
    const path = this.sourcePath(hostId);
    try {
      const text = hostId === 'local'
        ? await readFile(path, 'utf8')
        : connection ? Buffer.from(String(record(await connection.request('fs/readFile', { path })).dataBase64), 'base64').toString('utf8') : null;
      if (text === null) return null;
      return { path, text, hash: createHash('sha256').update(text).digest('hex') };
    } catch { return null; }
  }
}
