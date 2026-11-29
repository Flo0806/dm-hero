import { randomBytes } from 'node:crypto'
import { mkdir, rename, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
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
 */
export async function ensureThumbnail(uploadsDir: string, filename: string, size: ThumbSize): Promise<string> {
  const source = join(uploadsDir, filename)
  const target = join(uploadsDir, '.thumbs', size, `${filename}.webp`)

  const [sourceStat, targetStat] = await Promise.all([stat(source), stat(target).catch(() => null)])
  if (targetStat && targetStat.mtimeMs >= sourceStat.mtimeMs) return target

  await mkdir(dirname(target), { recursive: true })
  // Written aside and renamed: two requests at once never serve half a file
  const temp = `${target}.${randomBytes(4).toString('hex')}.tmp`
  await sharp(source).rotate()
    .resize({ width: THUMB_SIZES[size], height: THUMB_SIZES[size] * 2, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(temp)
  await rename(temp, target)
  return target
}
