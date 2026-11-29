import { randomBytes } from 'node:crypto'
import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { THUMB_SIZES, type ThumbSize } from '~~/types/uploads'

/**
 * Whether an upload gets a preview: images sharp can shrink (gif stays original,
 * it may be animated), never a preview itself - that would nest without end.
 */
export const canThumbnail = (filename: string) =>
  /\.(png|jpe?g|webp)$/i.test(filename) && !/^\.thumbs[\\/]/i.test(filename)

/**
 * Path of a smaller webp of an upload, created on first use under
 * `<uploads>/.thumbs/<size>/` and again when the original is newer.
 * The short side gets the preview size, so a square avatar or card crops
 * it without upscaling.
 */
export async function ensureThumbnail(uploadsDir: string, filename: string, size: ThumbSize): Promise<string> {
  const source = join(uploadsDir, filename)
  const target = join(uploadsDir, '.thumbs', size, `${filename}.webp`)

  const [sourceStat, targetStat] = await Promise.all([stat(source), stat(target).catch(() => null)])
  if (targetStat && targetStat.mtimeMs >= sourceStat.mtimeMs) return target

  // Loaded here, not at the top: this runs in the uploads middleware, which
  // every request passes - a missing sharp binary must not stop the server
  const { default: sharp } = await import('sharp')
  await mkdir(dirname(target), { recursive: true })
  // Written aside and renamed: two requests at once never serve half a file
  const temp = `${target}.${randomBytes(4).toString('hex')}.tmp`
  try {
    await sharp(source).rotate()
      .resize({ width: THUMB_SIZES[size], height: THUMB_SIZES[size], fit: 'outside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(temp)
    await rename(temp, target)
  }
  catch (error) {
    await rm(temp, { force: true })
    throw error
  }
  return target
}
