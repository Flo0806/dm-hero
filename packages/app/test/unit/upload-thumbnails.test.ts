import { mkdtempSync, writeFileSync, existsSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Readable } from 'node:stream'
import { describe, it, expect, beforeAll } from 'vitest'
import sharp from 'sharp'

// Lists show small avatars: they get a small webp instead of the full upload
const uploadDir = mkdtempSync(join(tmpdir(), 'dm-hero-thumbs-'))
process.env.UPLOAD_PATH = uploadDir

const headers = new Map<string, unknown>()
const g = globalThis as Record<string, unknown>
let requestUrl = ''
g.defineEventHandler = (handler: unknown) => handler
g.getRequestURL = () => new URL(requestUrl)
g.setHeader = (_e: unknown, name: string, value: unknown) => headers.set(name.toLowerCase(), value)
g.sendStream = (_e: unknown, stream: Readable) => stream
g.createError = (o: { statusCode: number, message: string }) => Object.assign(new Error(o.message), { statusCode: o.statusCode })

const serve = async (path: string) => {
  headers.clear()
  requestUrl = `http://localhost${path}`
  const handler = (await import('../../server/middleware/uploads')).default as (e: unknown) => Promise<Readable | undefined>
  const stream = await handler({})
  if (!stream) return null
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks)
}

beforeAll(async () => {
  writeFileSync(join(uploadDir, 'portrait.png'), await sharp({ create: { width: 1024, height: 1536, channels: 3, background: '#884422' } }).png().toBuffer())
})

describe('upload thumbnails', () => {
  it('serves a small webp for ?size=avatar, keeping the proportions', async () => {
    const body = await serve('/uploads/portrait.png?size=avatar')
    const meta = await sharp(body!).metadata()
    expect([meta.format, meta.width, meta.height]).toEqual(['webp', 160, 240])
    expect(headers.get('content-type')).toBe('image/webp')
  })

  it('creates the thumbnail once and serves it from disk afterwards', async () => {
    await serve('/uploads/portrait.png?size=card')
    const thumb = join(uploadDir, '.thumbs', 'card', 'portrait.png.webp')
    expect(existsSync(thumb)).toBe(true)
    // An older timestamp proves the second request did not write it again
    utimesSync(thumb, new Date(Date.now() + 60_000), new Date(Date.now() + 60_000))
    const before = (await import('node:fs')).statSync(thumb).mtimeMs
    await serve('/uploads/portrait.png?size=card')
    expect((await import('node:fs')).statSync(thumb).mtimeMs).toBe(before)
  })

  it('serves the original without a size, or with a size it does not know', async () => {
    const original = await serve('/uploads/portrait.png')
    expect((await sharp(original!).metadata()).width).toBe(1024)
    expect((await sharp((await serve('/uploads/portrait.png?size=9999'))!).metadata()).width).toBe(1024)
  })

  it('never makes a preview of a preview', async () => {
    await serve('/uploads/portrait.png?size=avatar')
    const body = await serve('/uploads/.thumbs/avatar/portrait.png.webp?size=card')
    // The preview itself, unchanged - and no nested cache file
    expect((await sharp(body!).metadata()).width).toBe(160)
    expect(existsSync(join(uploadDir, '.thumbs', 'card', '.thumbs'))).toBe(false)
  })

  it('leaves files that are not images untouched', async () => {
    writeFileSync(join(uploadDir, 'handout.pdf'), '%PDF-1.4 test')
    expect((await serve('/uploads/handout.pdf?size=avatar'))!.toString()).toBe('%PDF-1.4 test')
  })
})
