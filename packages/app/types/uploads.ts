/**
 * Smaller versions of uploaded images, served as `/uploads/<file>?size=<key>`.
 * Short side in px, at about twice the size they are shown at.
 */
export const THUMB_SIZES = {
  /** Avatars in cards and lists (shown up to ~80 px) */
  avatar: 160,
  /** Cover images of cards (shown up to ~400 px wide) */
  card: 800,
} as const

export type ThumbSize = keyof typeof THUMB_SIZES

export const isThumbSize = (value: unknown): value is ThumbSize =>
  typeof value === 'string' && Object.hasOwn(THUMB_SIZES, value)
