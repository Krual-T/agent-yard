import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ImageAttachmentRef } from '@deepseek-ai/dsh-attachment'
import type { ToolRunContext } from '@deepseek-ai/dsh-tools'
import { describe, expect, it, vi } from 'vitest'
import {
  decodeGenerationResponse,
  generationBody,
  generationEndpoint,
  normalizeConfig,
  requestGeneratedImage,
  type ImageGenHostContext,
} from '../src/index.ts'
import { artifactPathFor, createImageGenTool } from '../src/tool.ts'

const PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const PNG_BYTES = Buffer.from(PNG_BASE64, 'base64')

function providerContext(): ImageGenHostContext {
  return {
    settings: {
      get(namespace) {
        expect(namespace).toBe('llm-pi-ai')
        return {
          providers: {
            openai: {
              baseURL: 'https://images.example.test/api/codex',
              apiKeyEnv: 'OPENAI_API_KEY',
              headers: { 'x-openai-actor-authorization': 'local-image-extension' },
            },
          },
        }
      },
    },
    credentials: {
      async resolve(ref) {
        expect(String(ref)).toBe('OPENAI_API_KEY')
        return { value: 'test-secret' }
      },
    },
  }
}

interface ToolFixtureOptions {
  artifactRoot: string
  imageInput?: boolean
}

function toolContext({ artifactRoot, imageInput = false }: ToolFixtureOptions) {
  const attachment: ImageAttachmentRef = {
    attachmentId: 'sha256:test-image',
    mediaType: 'image/png',
    bytes: PNG_BYTES.byteLength,
    width: 1,
    height: 1,
    name: 'generated-image.png',
  }
  return {
    imageGen: {
      async generate(request: { prompt: string; requestId: string; signal: AbortSignal }) {
        expect(request.prompt).not.toHaveLength(0)
        expect(request.requestId).toBe('root-call')
        expect(request.signal).toBeInstanceOf(AbortSignal)
        return {
          bytes: new Uint8Array(PNG_BYTES), provider: 'openai', model: 'gpt-image-2', artifactRoot,
        }
      },
    },
    attachments: {
      async saveImage(input: { data: Uint8Array; mediaType: 'image/png'; name: string }) {
        expect(input.mediaType).toBe('image/png')
        expect(Buffer.from(input.data)).toEqual(PNG_BYTES)
        return { ...attachment, name: input.name }
      },
    },
    llm: {
      async resolveModelInfo(provider: string, model: string, signal: AbortSignal) {
        expect(provider).toBe('deepseek')
        expect(model).toBe('deepseek-chat')
        expect(signal).toBeInstanceOf(AbortSignal)
        return { inputModalities: imageInput ? ['text', 'image'] : ['text'] }
      },
    },
    tools: { register() {} },
  }
}

function execution(): ToolRunContext {
  return {
    callId: 'call/one',
    rootCallId: 'root-call',
    name: 'image_gen',
    arguments: { prompt: 'test' },
    signal: new AbortController().signal,
    token: Symbol('token'),
    agent: {
      options: { provider: 'deepseek', model: 'deepseek-chat' },
      session: { id: 'session/one' },
    },
    deferContext() {},
    concludeTurn() {},
  } as ToolRunContext
}

function generationRequest() {
  return { requestId: 'root-call', signal: new AbortController().signal }
}

const requestConfig = {
  provider: 'openai',
  model: 'gpt-image-2',
  artifactRoot: '/tmp/images',
  timeoutMs: 5_000,
  maxResponseBytes: 1024 * 1024,
}

describe('ImageGen Host provider behavior', () => {
  it('builds the configured endpoint, body, and normalized config', () => {
    expect(generationEndpoint('https://example.test/api/codex').href)
      .toBe('https://example.test/api/codex/images/generations')
    expect(generationBody('paint a whale', 'gpt-image-2')).toEqual({
      prompt: 'paint a whale', background: 'auto', model: 'gpt-image-2', quality: 'auto', size: 'auto',
    })
    expect(normalizeConfig(requestConfig)).toEqual(requestConfig)
  })

  it('rejects malformed base64 image data', () => {
    const raw = new TextEncoder().encode(JSON.stringify({ data: [{ b64_json: '%%%=' }] }))
    expect(() => decodeGenerationResponse(raw)).toThrow(/malformed base64/)
  })

  it('uses the named provider route and static headers without a caller endpoint', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      expect(input).toBeInstanceOf(URL)
      expect((input as URL).href).toBe('https://images.example.test/api/codex/images/generations')
      const headers = init?.headers as Record<string, string>
      expect(headers.authorization).toBe('Bearer test-secret')
      expect(headers['x-openai-actor-authorization']).toBe('local-image-extension')
      expect(headers['x-codex-image-turn-id']).toBe('root-call')
      expect(JSON.parse(String(init?.body))).toEqual(generationBody('paint a blue whale', 'gpt-image-2'))
      return new Response(JSON.stringify({ data: [{ b64_json: PNG_BASE64 }] }), {
        status: 200, headers: { 'content-type': 'application/json' },
      })
    })

    const result = await requestGeneratedImage(
      providerContext(), 'paint a blue whale', generationRequest(), requestConfig, fetchMock,
    )

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(Buffer.from(result.bytes)).toEqual(PNG_BYTES)
    expect(result).toMatchObject({ provider: 'openai', model: 'gpt-image-2', artifactRoot: '/tmp/images' })
  })

  it('surfaces provider status and message without retrying', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(
      JSON.stringify({ error: { message: 'mock quota exhausted' } }),
      { status: 429, headers: { 'content-type': 'application/json' } },
    ))

    await expect(requestGeneratedImage(
      providerContext(), 'paint a whale', generationRequest(), requestConfig, fetchMock,
    )).rejects.toThrow('image_gen: provider returned HTTP 429: mock quota exhausted')
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('rejects responses before buffering beyond the configured limit', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response('x'.repeat(2048), {
      status: 200, headers: { 'content-length': '2048' },
    }))

    await expect(requestGeneratedImage(
      providerContext(), 'paint a whale', generationRequest(),
      { ...requestConfig, maxResponseBytes: 1024 }, fetchMock,
    )).rejects.toThrow('image_gen: provider response exceeds 1024 bytes')
  })
})

describe('ImageGen tool behavior', () => {
  it('withholds image blocks from text-only models while retaining durable attachment metadata', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-imagegen-text-'))
    try {
      const tool = createImageGenTool(toolContext({ artifactRoot: root }))
      const value = await tool.execute({ prompt: 'paint a blue whale' }, execution())
      expect(value.modelCanSeeImage).toBe(false)
      expect(value.warnings).toEqual([])
      expect(Buffer.from(await readFile(value.artifactPath as string))).toEqual(PNG_BYTES)

      const content = tool.output.render({ prompt: value.prompt }, value)
      expect(content.map(block => block.type)).toEqual(['text'])
      const meta = tool.output.presentationMeta({ prompt: value.prompt }, value)
      expect(meta).toMatchObject({
        kind: 'image-gen', attachment: { attachmentId: 'sha256:test-image' }, artifactPath: value.artifactPath,
      })
      const durableProjection = JSON.stringify({ value, content, meta })
      expect(durableProjection).not.toContain(PNG_BASE64)
      expect(durableProjection).not.toContain('b64_json')
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('renders the durable image block for image-capable models', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-imagegen-vision-'))
    try {
      const tool = createImageGenTool(toolContext({ artifactRoot: root, imageInput: true }))
      const value = await tool.execute({ prompt: 'paint a blue whale' }, execution())
      const content = tool.output.render({ prompt: value.prompt }, value)
      expect(content.map(block => block.type)).toEqual(['image', 'text'])
      const first = content[0]
      expect(first.type).toBe('image')
      if (first.type === 'image') expect(first.attachment.attachmentId).toBe('sha256:test-image')
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('retains attachment success when the controlled export fails', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-imagegen-export-'))
    const blockedRoot = join(root, 'not-a-directory')
    await writeFile(blockedRoot, 'blocked')
    try {
      const tool = createImageGenTool(toolContext({ artifactRoot: blockedRoot }))
      const value = await tool.execute({ prompt: 'paint a whale' }, execution())
      expect(value.attachment.attachmentId).toBe('sha256:test-image')
      expect(value.artifactPath).toBeUndefined()
      expect(value.warnings).toHaveLength(1)
      expect(value.warnings[0]).toMatch(/local export failed/)
      expect(tool.output.presentationMeta({ prompt: value.prompt }, value)).toMatchObject({
        attachment: { attachmentId: 'sha256:test-image' }, artifactPath: null,
      })
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  it('prevents session and call ids from injecting artifact path separators', () => {
    const path = artifactPathFor('/safe/root', '../../session', '../call')
    expect(path.startsWith('/safe/root/')).toBe(true)
    expect(path).not.toContain('/../')
  })
})
