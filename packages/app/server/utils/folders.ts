import type Database from 'better-sqlite3'
import { isValidEasterEgg, isValidFolderName, uniqueFolderName, type EntityFolderType } from '../../types/folder'
import type { ExportFolder } from '../../types/export'

/**
 * Helpers for entity_folders that are shared across:
 *  - POST /api/folders (create)
 *  - PATCH /api/folders/[id] (rename)
 *  - import.post.ts (folder import with conflict rename)
 *
 * Keep all "unique name within (campaign, entity_type)" logic here so the
 * three call sites stay consistent.
 */

export function getExistingFolderNames(
  db: Database.Database,
  campaignId: number,
  entityType: EntityFolderType,
  excludeFolderId?: number,
): string[] {
  const rows = excludeFolderId
    ? db.prepare(
      'SELECT name FROM entity_folders WHERE campaign_id = ? AND entity_type = ? AND id != ? AND deleted_at IS NULL',
    ).all(campaignId, entityType, excludeFolderId) as Array<{ name: string }>
    : db.prepare(
      'SELECT name FROM entity_folders WHERE campaign_id = ? AND entity_type = ? AND deleted_at IS NULL',
    ).all(campaignId, entityType) as Array<{ name: string }>
  return rows.map(r => r.name)
}

/**
 * Resolve a desired folder name to one that won't collide with active folders
 * in the same (campaign, entity_type). Appends " (1)", " (2)"… as needed.
 */
export function resolveUniqueFolderName(
  db: Database.Database,
  campaignId: number,
  entityType: EntityFolderType,
  desired: string,
  excludeFolderId?: number,
): string {
  const existing = getExistingFolderNames(db, campaignId, entityType, excludeFolderId)
  return uniqueFolderName(existing, desired)
}

/**
 * Map an entity_types.name (e.g. "NPC") to a folder entity_type key ("npc").
 * Returns null for types that don't support folders (location, player, group).
 */
const FOLDER_TYPE_MAP: Record<string, EntityFolderType> = {
  npc: 'npc',
  item: 'item',
  faction: 'faction',
  lore: 'lore',
}

export function entityTypeToFolderType(typeName: string | null | undefined): EntityFolderType | null {
  if (!typeName) return null
  return FOLDER_TYPE_MAP[typeName.toLowerCase()] ?? null
}

// ---------------------------------------------------------------------------
// Map folders in campaign export / import. Maps are not entities, so they don't
// go through the entity folder pass.
// ---------------------------------------------------------------------------

/** The folders the exported maps are sorted into, and each map's folder name. */
export function exportMapFolders(
  db: Database.Database,
  campaignId: number,
  maps: Array<{ id: number, folder_id: number | null }>,
) {
  const rows = db.prepare(`
    SELECT id, name, color, icon, easter_egg FROM entity_folders
    WHERE campaign_id = ? AND entity_type = 'map' AND deleted_at IS NULL
  `).all(campaignId) as Array<{ id: number, name: string, color: string | null, icon: string | null, easter_egg: string | null }>
  const byId = new Map(rows.map(row => [row.id, row]))

  const folderNameByMapId = new Map<number, string>()
  const used = new Set<number>()
  for (const map of maps) {
    const folder = map.folder_id != null ? byId.get(map.folder_id) : undefined
    if (!folder) continue
    folderNameByMapId.set(map.id, folder.name)
    used.add(folder.id)
  }
  const folders: ExportFolder[] = rows.filter(row => used.has(row.id))
    .map(row => ({ entity_type: 'map', name: row.name, parent_name: null, color: row.color, icon: row.icon, easter_egg: row.easter_egg }))
  return { folders, folderNameByMapId }
}

/**
 * Creates the map folders of an import and sorts the imported maps in. Same rules
 * as entity folders: never merge, a name that exists gets " (1)". Returns how many
 * folders were created.
 */
export function importMapFolders(
  db: Database.Database,
  campaignId: number,
  folders: ExportFolder[] | undefined,
  maps: Array<{ mapId: number, folder_name?: string | null }>,
): number {
  const insertFolder = db.prepare('INSERT INTO entity_folders (campaign_id, entity_type, name, color, icon, easter_egg) VALUES (?, \'map\', ?, ?, ?, ?)')
  const idByName = new Map<string, number>()
  for (const folder of folders ?? []) {
    if (folder.entity_type !== 'map' || !isValidFolderName(folder.name)) continue
    const name = resolveUniqueFolderName(db, campaignId, 'map', folder.name)
    const easterEgg = isValidEasterEgg(folder.easter_egg) ? folder.easter_egg : null
    const result = insertFolder.run(campaignId, name, folder.color ?? null, folder.icon ?? null, easterEgg)
    // Keyed by the name in the export, so a rename doesn't lose the maps
    idByName.set(folder.name, Number(result.lastInsertRowid))
  }

  const assign = db.prepare('UPDATE campaign_maps SET folder_id = ? WHERE id = ?')
  for (const map of maps) {
    const folderId = map.folder_name ? idByName.get(map.folder_name) : undefined
    if (folderId) assign.run(folderId, map.mapId)
  }
  return idByName.size
}
