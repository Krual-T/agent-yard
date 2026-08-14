import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { ImageAttachmentRef, ImageMediaType } from '@deepseek-ai/dsh-attachment'
import type { ContentBlock } from '@deepseek-ai/dsh-llm'
import { defineTool, type ToolRunContext } from '@deepseek-ai/dsh-tools'
import { nonEmptyString, type GeneratedImage, type ImageGenerationRequest } from './index.js'

export const name = 'lifekernel-imagegen-tool'
export const inject = ['tools', 'imageGen', 'attachments', 'llm']

type MediaType = ImageMediaType

type SavedImageAttachment = ImageAttachmentRef

interface ImageGenResult {
  prompt: string
  provider: string
  model: string
  attachment: {
    attachmentId: string
    mediaType: MediaType
    bytes: number
    width: number
    height: number
    name?: string
  }
  artifactPath?: string
  modelCanSeeImage: boolean
  warnings: string[]
}

interface ImageGenToolContext {
  imageGen: { generate(request: ImageGenerationRequest): Promise<GeneratedImage> }
  attachments: {
    saveImage(input: { data: Uint8Array; mediaType: 'image/png'; name: string }): Promise<SavedImageAttachment>
  }
  llm: {
    resolveModelInfo(provider: string, model: string, signal: AbortSignal): Promise<{ inputModalities?: readonly string[] }>
  }
  tools: { register(tool: ReturnType<typeof createImageGenTool>): void }
}

function safeSegment(value: unknown, prefix: string): string {
  const raw = String(value)
  const readable = raw.replace(/[^A-Za-z0-9._-]/g, '_').replace(/^\.+/, '').slice(0, 80)
  const digest = createHash('sha256').update(raw).digest('hex').slice(0, 16)
  return `${readable || prefix}-${digest}`
}

export function artifactPathFor(root: string, sessionId: unknown, callId: unknown): string {
  return join(root, safeSegment(sessionId, 'session'), `${safeSegment(callId, 'call')}.png`)
}

async function exportArtifact(root: string, sessionId: unknown, callId: unknown, bytes: Uint8Array): Promise<string> {
  const path = artifactPathFor(root, sessionId, callId)
  await mkdir(resolve(path, '..'), { recursive: true, mode: 0o700 })
  await writeFile(path, bytes, { flag: 'wx', mode: 0o600 })
  return path
}

async function modelCanSeeImage(ctx: ImageGenToolContext, exec: ToolRunContext): Promise<boolean> {
  const provider = exec.agent?.options.provider
  const model = exec.agent?.options.model
  if (typeof provider !== 'string' || typeof model !== 'string') return false
  try {
    const info = await ctx.llm.resolveModelInfo(provider, model, exec.signal)
    return info.inputModalities?.includes('image') === true
  } catch {
    return false
  }
}

const attachmentSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    attachmentId: { type: 'string', required: true },
    mediaType: { type: 'string', required: true, enum: ['image/png', 'image/jpeg', 'image/webp', 'image/gif'] },
    bytes: { type: 'number', required: true },
    width: { type: 'number', required: true },
    height: { type: 'number', required: true },
    name: { type: 'string' },
  },
} as const

const outputSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    prompt: { type: 'string', required: true },
    provider: { type: 'string', required: true },
    model: { type: 'string', required: true },
    attachment: { ...attachmentSchema, required: true },
    artifactPath: { type: 'string' },
    modelCanSeeImage: { type: 'boolean', required: true },
    warnings: { type: 'array', required: true, items: { type: 'string' } },
  },
} as const

function renderResult(value: ImageGenResult): ContentBlock[] {
  const lines = [
    `Generated one image with ${value.model} through provider route ${value.provider}.`,
    value.artifactPath === undefined
      ? 'The durable image is available in the chat preview, but no export file was created.'
      : `Saved export: ${value.artifactPath}`,
  ]
  if (!value.modelCanSeeImage) lines.push('The calling model is text-only, so image bytes were withheld from its context; the user can still view the durable preview.')
  for (const warning of value.warnings) lines.push(`Warning: ${warning}`)
  const text: ContentBlock = { type: 'text', text: lines.join('\n') }
  // Tool schema decoding yields a plain string id; this constructor is the sole
  // boundary that restores the official branded attachment reference after the
  // complete metadata shape has been validated by defineTool.
  const attachment = value.attachment as unknown as ImageAttachmentRef
  return value.modelCanSeeImage ? [{ type: 'image', attachment }, text] : [text]
}

export function createImageGenTool(ctx: ImageGenToolContext) {
  return defineTool({
    name: 'image_gen',
    description: 'Generate one raster image from a prompt through the independently configured Host image provider. This works with any tool-calling chat model, including text-only DeepSeek models. The tool stores a durable chat preview and a controlled local export; it does not edit images, accept arbitrary endpoints, or accept caller-selected output paths.',
    parameters: {
      prompt: {
        type: 'string',
        required: true,
        description: 'A production-ready image specification. Include intended use, subject, scene, style, composition, lighting, exact text, and constraints when relevant.',
      },
    },
    output: {
      schema: outputSchema,
      render(_args, value) { return renderResult(value) },
      presentationMeta(_args, value) {
        return {
          kind: 'image-gen', prompt: value.prompt, provider: value.provider, model: value.model,
          attachment: value.attachment, artifactPath: value.artifactPath ?? null, warnings: value.warnings,
        }
      },
    },
    timeoutMs: 600_000,
    async execute(args, exec): Promise<ImageGenResult> {
      const prompt = nonEmptyString(args.prompt, 'prompt')
      const generated = await ctx.imageGen.generate({ prompt, requestId: exec.rootCallId, signal: exec.signal })
      const attachment = await ctx.attachments.saveImage({ data: generated.bytes, mediaType: 'image/png', name: 'generated-image.png' })
      const warnings: string[] = []
      let artifactPath: string | undefined
      try {
        artifactPath = await exportArtifact(generated.artifactRoot, exec.agent?.session.id ?? 'agentless', exec.callId, generated.bytes)
      } catch (error: unknown) {
        warnings.push(`local export failed: ${error instanceof Error ? error.message : String(error)}`)
      }
      return {
        prompt, provider: generated.provider, model: generated.model, attachment,
        ...(artifactPath === undefined ? {} : { artifactPath }),
        modelCanSeeImage: await modelCanSeeImage(ctx, exec), warnings,
      }
    },
  })
}

export function apply(ctx: Context & ImageGenToolContext): void {
  ctx.tools.register(createImageGenTool(ctx))
}
