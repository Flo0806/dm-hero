import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import type Database from 'better-sqlite3'
import { getTestDb } from '../utils/test-db'

// Maps can be sorted into folders like NPCs or items. Maps are not entities,
// so the folder routes need to know them.
let db: Database.Database
let campaignId: number
let request: { params?: Record<string, string>, query?: Record<string, unknown>, body?: unknown } = {}

vi.mock('../../server/utils/db', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../server/utils/db')>()
  return { ...original, getDb: () => db }
})

type Handler<T> = (event: unknown) => T | Promise<T>
const call = async <T>(handler: Promise<{ default: unknown }>, next: typeof request) => {
  request = next
  return (((await handler).default) as Handler<T>)({})
}

const addMap = (name: string, folderId: number | null = null) =>
  Number(db.prepare('INSERT INTO campaign_maps (campaign_id, name, image_url, folder_id) VALUES (?, ?, ?, ?)').run(campaignId, name, `${name}.png`, folderId).lastInsertRowid)
const addFolder = (name: string, type = 'map', campaign = campaignId) =>
  Number(db.prepare('INSERT INTO entity_folders (campaign_id, entity_type, name) VALUES (?, ?, ?)').run(campaign, type, name).lastInsertRowid)
const folderOf = (mapId: number) => (db.prepare('SELECT folder_id FROM campaign_maps WHERE id = ?').get(mapId) as { folder_id: number | null }).folder_id
const moveMap = (mapId: number, folderId: number | null) =>
  call(import('../../server/api/maps/[id]/folder.patch'), { params: { id: String(mapId) }, body: { folder_id: folderId } })

beforeAll(() => {
  db = getTestDb()
  const g = globalThis as Record<string, unknown>
  g.defineEventHandler = (handler: unknown) => handler
  g.getRouterParam = (_event: unknown, name: string) => request.params?.[name]
  g.getQuery = () => request.query ?? {}
  g.readBody = async () => request.body
  g.createError = (o: { statusCode: number, message?: string, statusMessage?: string }) =>
    Object.assign(new Error(o.message ?? o.statusMessage), { statusCode: o.statusCode })
})

beforeEach(() => {
  campaignId = Number(db.prepare('INSERT INTO campaigns (name) VALUES (?)').run('Map folders').lastInsertRowid)
})

describe('map folders', () => {
  it('a map folder can be created and counts its maps, deleted ones left out', async () => {
    const created = await call<{ id: number, entity_type: string }>(import('../../server/api/folders/index.post'), { body: { campaignId, entityType: 'map', name: 'Dungeons' } })
    expect(created.entity_type).toBe('map')
    addMap('crypt', created.id)
    addMap('sewers', created.id)
    db.prepare('UPDATE campaign_maps SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?').run(addMap('old', created.id))
    addMap('world')

    const folders = await call<Array<{ id: number, entity_count: number }>>(import('../../server/api/folders/index.get'), { query: { campaignId, entityType: 'map' } })
    expect(folders).toMatchObject([{ id: created.id, entity_count: 2 }])
  })

  it('the map list says which folder a map is in', async () => {
    const folderId = addFolder('Cities')
    const mapId = addMap('gareth', folderId)
    addMap('world')

    const maps = await call<Array<{ id: number, folder_id: number | null }>>(import('../../server/api/maps/index.get'), { query: { campaignId: String(campaignId) } })
    expect(maps.find(m => m.id === mapId)?.folder_id).toBe(folderId)
    expect(maps.find(m => m.id !== mapId)?.folder_id).toBeNull()
  })

  it('moves a map into a folder and out again', async () => {
    const folderId = addFolder('Cities')
    const mapId = addMap('gareth')

    await moveMap(mapId, folderId)
    expect(folderOf(mapId)).toBe(folderId)
    await moveMap(mapId, null)
    expect(folderOf(mapId)).toBeNull()
  })

  it('refuses a folder of another kind or another campaign', async () => {
    const mapId = addMap('gareth')
    const otherCampaign = Number(db.prepare('INSERT INTO campaigns (name) VALUES (?)').run('Other').lastInsertRowid)

    await expect(moveMap(mapId, addFolder('NPC folder', 'npc'))).rejects.toMatchObject({ statusCode: 400 })
    await expect(moveMap(mapId, addFolder('Foreign', 'map', otherCampaign))).rejects.toMatchObject({ statusCode: 400 })
    expect(folderOf(mapId)).toBeNull()
  })

  it('deleting a folder keeps its maps and puts them back on the page', async () => {
    const folderId = addFolder('Cities')
    const mapId = addMap('gareth', folderId)

    await call(import('../../server/api/folders/[id].delete'), { params: { id: String(folderId) } })
    expect(folderOf(mapId)).toBeNull()
    expect(db.prepare('SELECT deleted_at FROM campaign_maps WHERE id = ?').get(mapId)).toEqual({ deleted_at: null })
  })
})
