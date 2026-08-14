import { isAbsolute, join, resolve } from 'node:path'
import { Service, type Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { credentialRef } from '@deepseek-ai/dsh-credentials'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'
import { assertUsableApiKey, attributionHeaders } from '@deepseek-ai/dsh-llm'
import { installSettingsSection, settingsNamespace } from '@deepseek-ai/dsh-settings'

export const name = 'lifekernel-imagegen-provider'
export const IMAGEGEN_SETTINGS_NAMESPACE = settingsNamespace('lifekernel-imagegen')

const DEFAULT_PROVIDER = 'openai'
const DEFAULT_MODEL = 'gpt-image-2'
const DEFAULT_TIMEOUT_MS = 300_000
const DEFAULT_MAX_RESPONSE_BYTES = 12 * 1024 * 1024
const ERROR_BODY_BYTES = 64 * 1024

export interface ImageGenConfig {
  provider?: string
  model?: string
  artifactRoot?: string
  timeoutMs?: number
  maxResponseBytes?: number
}

export interface NormalizedImageGenConfig {
  readonly provider: string
  readonly model: string
  readonly artifactRoot: string
  readonly timeoutMs: number
  readonly maxResponseBytes: number
}

export interface ImageGenerationRequest {
  prompt: string
  requestId: string
  signal: AbortSignal
}

export interface GeneratedImage {
  bytes: Uint8Array
  provider: string
  model: string
  artifactRoot: string
}

interface ProviderProfile {
  baseURL: string
  apiKeyEnv: string
  headers: Record<string, string>
}

interface SettingsReader {
  get(namespace: string): unknown
}

interface CredentialsReader {
  resolve(ref: ReturnType<typeof credentialRef>): Promise<{ value: string } | undefined>
}

export interface ImageGenHostContext {
  settings: SettingsReader
  credentials: CredentialsReader
}

export const Config: z<ImageGenConfig> = z.object({
  provider: z.string().default(DEFAULT_PROVIDER),
  model: z.string().default(DEFAULT_MODEL),
  artifactRoot: z.string().default(''),
  timeoutMs: z.number().step(1).min(1).default(DEFAULT_TIMEOUT_MS),
  maxResponseBytes: z.number().step(1).min(1024).default(DEFAULT_MAX_RESPONSE_BYTES),
})

function record(value: unknown): Record<string, unknown> | undefined {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined
}

export function nonEmptyString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`image_gen: ${label} must be a non-empty string`)
  return value.trim()
}

function positiveInteger(value: unknown, fallback: number, label: string): number {
  const candidate = value === undefined ? fallback : value
  if (typeof candidate !== 'number' || !Number.isSafeInteger(candidate) || candidate <= 0) {
    throw new Error(`image_gen: ${label} must be a positive integer`)
  }
  return candidate
}

export function normalizeConfig(config: ImageGenConfig = {}): NormalizedImageGenConfig {
  const configuredRoot = typeof config.artifactRoot === 'string' ? config.artifactRoot.trim() : ''
  const artifactRoot = configuredRoot === '' ? join(resolveDshHome(), 'generated_images') : resolve(configuredRoot)
  if (!isAbsolute(artifactRoot)) throw new Error('image_gen: artifactRoot must resolve to an absolute path')
  return Object.freeze({
    provider: nonEmptyString(config.provider ?? DEFAULT_PROVIDER, 'provider'),
    model: nonEmptyString(config.model ?? DEFAULT_MODEL, 'model'),
    artifactRoot,
    timeoutMs: positiveInteger(config.timeoutMs, DEFAULT_TIMEOUT_MS, 'timeoutMs'),
    maxResponseBytes: positiveInteger(config.maxResponseBytes, DEFAULT_MAX_RESPONSE_BYTES, 'maxResponseBytes'),
  })
}

export function generationEndpoint(baseURL: unknown): URL {
  const base = `${nonEmptyString(baseURL, 'provider baseURL').replace(/\/+$/, '')}/`
  const url = new URL('images/generations', base)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('image_gen: provider baseURL must use http or https')
  return url
}

export function generationBody(prompt: unknown, model: unknown = DEFAULT_MODEL): Record<string, string> {
  return {
    prompt: nonEmptyString(prompt, 'prompt'),
    background: 'auto',
    model: nonEmptyString(model, 'model'),
    quality: 'auto',
    size: 'auto',
  }
}

function providerProfile(ctx: ImageGenHostContext, provider: string): ProviderProfile {
  const section = record(ctx.settings.get('llm-pi-ai'))
  const providers = record(section?.providers)
  const profile = record(providers?.[provider])
  if (profile === undefined) throw new Error(`image_gen: llm-pi-ai provider route "${provider}" is not configured`)
  const baseURL = nonEmptyString(profile.baseURL, `provider "${provider}" baseURL`)
  const apiKeyEnv = nonEmptyString(profile.apiKeyEnv, `provider "${provider}" apiKeyEnv`)
  const rawHeaders = profile.headers === undefined ? {} : record(profile.headers)
  if (rawHeaders === undefined) throw new Error(`image_gen: provider "${provider}" headers must be an object`)
  const headers: Record<string, string> = {}
  for (const [key, value] of Object.entries(rawHeaders)) {
    if (typeof value !== 'string') throw new Error(`image_gen: provider header "${key}" must be a string`)
    headers[key] = value
  }
  return { baseURL, apiKeyEnv, headers }
}

async function readResponseBytes(response: Response, limit: number): Promise<Uint8Array> {
  const length = response.headers.get('content-length')
  if (length !== null) {
    const parsed = Number(length)
    if (Number.isFinite(parsed) && parsed > limit) throw new Error(`image_gen: provider response exceeds ${limit} bytes`)
  }
  if (response.body === null) return new Uint8Array()
  const chunks: Uint8Array[] = []
  let total = 0
  const reader = response.body.getReader()
  while (true) {
    const result = await reader.read()
    if (result.done) break
    const bytes = result.value
    total += bytes.byteLength
    if (total > limit) throw new Error(`image_gen: provider response exceeds ${limit} bytes`)
    chunks.push(bytes)
  }
  const combined = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    combined.set(chunk, offset)
    offset += chunk.byteLength
  }
  return combined
}

function responseError(response: Response, raw: Uint8Array): Error {
  let detail = ''
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(raw))
    const body = record(parsed)
    const nested = record(body?.error)
    const message = nested?.message ?? body?.message
    if (typeof message === 'string' && message.trim() !== '') detail = `: ${message.trim().slice(0, 1000)}`
  } catch {}
  return new Error(`image_gen: provider returned HTTP ${response.status}${detail}`)
}

export function decodeGenerationResponse(raw: Uint8Array): Uint8Array {
  let parsed: unknown
  try {
    parsed = JSON.parse(new TextDecoder().decode(raw))
  } catch (error) {
    throw new Error('image_gen: provider returned invalid JSON', { cause: error })
  }
  const body = record(parsed)
  const data = body?.data
  if (!Array.isArray(data) || data.length === 0) throw new Error('image_gen: provider returned no image data')
  const encoded = record(data[0])?.b64_json
  if (typeof encoded !== 'string' || encoded.trim() === '') throw new Error('image_gen: provider returned an empty b64_json image')
  const compact = encoded.replace(/[\r\n\t ]/g, '')
  if (compact.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(compact)) throw new Error('image_gen: provider returned malformed base64 image data')
  const bytes = Buffer.from(compact, 'base64')
  if (bytes.byteLength === 0) throw new Error('image_gen: provider returned an empty decoded image')
  if (compact.replace(/=+$/, '') !== bytes.toString('base64').replace(/=+$/, '')) {
    throw new Error('image_gen: provider returned non-canonical base64 image data')
  }
  return new Uint8Array(bytes)
}

async function resolveCredential(ctx: ImageGenHostContext, refName: string): Promise<string> {
  const resolved = await ctx.credentials.resolve(credentialRef(refName))
  if (resolved === undefined) throw new Error(`image_gen: credential "${refName}" is not configured`)
  return assertUsableApiKey(resolved.value, '@lifekernel/dsh-imagegen', refName)
}

export async function requestGeneratedImage(
  ctx: ImageGenHostContext,
  prompt: unknown,
  request: Pick<ImageGenerationRequest, 'requestId' | 'signal'>,
  rawConfig: ImageGenConfig,
  fetchImpl: typeof fetch = globalThis.fetch,
): Promise<GeneratedImage> {
  if (typeof fetchImpl !== 'function') throw new Error('image_gen: fetch is unavailable')
  const config = normalizeConfig(rawConfig)
  const profile = providerProfile(ctx, config.provider)
  const apiKey = await resolveCredential(ctx, profile.apiKeyEnv)
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(config.timeoutMs)])
  const response = await fetchImpl(generationEndpoint(profile.baseURL), {
    method: 'POST',
    headers: {
      ...attributionHeaders(),
      ...profile.headers,
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json',
      'x-codex-image-turn-id': request.requestId,
    },
    body: JSON.stringify(generationBody(prompt, config.model)),
    signal,
  })
  const raw = await readResponseBytes(response, response.ok ? config.maxResponseBytes : Math.min(config.maxResponseBytes, ERROR_BODY_BYTES))
  if (!response.ok) throw responseError(response, raw)
  return { bytes: decodeGenerationResponse(raw), provider: config.provider, model: config.model, artifactRoot: config.artifactRoot }
}

export class ImageGenRuntime extends Service {
  static inject = ['settings', 'credentials']
  static Config = Config
  private readonly source: () => NormalizedImageGenConfig

  constructor(ctx: Context, config: ImageGenConfig = {}) {
    super(ctx, 'imageGen')
    let source: () => ImageGenConfig = () => config
    installSettingsSection(ctx, IMAGEGEN_SETTINGS_NAMESPACE, Config, config, {
      exposeToWeb: true,
      setSource(next) { source = next },
      onChange() {},
    })
    this.source = () => normalizeConfig(source())
  }

  currentConfig(): NormalizedImageGenConfig {
    return this.source()
  }

  async generate(request: ImageGenerationRequest): Promise<GeneratedImage> {
    const prompt = nonEmptyString(request?.prompt, 'prompt')
    if (!(request?.signal instanceof AbortSignal)) throw new Error('image_gen: request signal is required')
    return requestGeneratedImage(this.ctx as Context & ImageGenHostContext, prompt, request, this.source())
  }
}

export default ImageGenRuntime
