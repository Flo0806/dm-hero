import { getDb } from '../../../utils/db'
import { createApiError, ErrorCodes } from '../../../utils/errors'

/** Moves a map into a map folder of its campaign, or out of its folder (folder_id null). */
export default defineEventHandler(async (event): Promise<{ id: number, folder_id: number | null }> => {
  const id = Number(getRouterParam(event, 'id'))
  if (!Number.isFinite(id)) {
    throw createApiError({ statusCode: 400, code: ErrorCodes.VALIDATION_FAILED, message: 'invalid id' })
  }
  const body = await readBody<{ folder_id: number | null }>(event)
  // null is a valid value (out of the folder), a missing key is a client bug
  if (!body || !Object.hasOwn(body, 'folder_id')) {
    throw createApiError({ statusCode: 400, code: ErrorCodes.VALIDATION_FAILED, message: 'folder_id required' })
  }
  const folderId = body.folder_id ?? null

  const db = getDb()
  const map = db.prepare('SELECT campaign_id FROM campaign_maps WHERE id = ? AND deleted_at IS NULL').get(id) as { campaign_id: number } | undefined
  if (!map) {
    throw createApiError({ statusCode: 404, code: ErrorCodes.NOT_FOUND, message: 'map not found' })
  }
  if (folderId !== null) {
    const folder = db.prepare(
      'SELECT 1 FROM entity_folders WHERE id = ? AND campaign_id = ? AND entity_type = \'map\' AND deleted_at IS NULL',
    ).get(folderId, map.campaign_id)
    if (!folder) {
      throw createApiError({ statusCode: 400, code: ErrorCodes.VALIDATION_FAILED, message: 'invalid folder_id' })
    }
  }

  db.prepare('UPDATE campaign_maps SET folder_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(folderId, id)
  return { id, folder_id: folderId }
})
