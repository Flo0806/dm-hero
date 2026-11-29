import type { ThumbSize } from '~~/types/uploads'

/**
 * URL of an uploaded file. With a size, the server sends a small webp instead of
 * the original - for avatars and card covers, never where the full image is shown.
 */
export function uploadUrl(path: string, size?: ThumbSize): string {
  return size ? `/uploads/${path}?size=${size}` : `/uploads/${path}`
}
