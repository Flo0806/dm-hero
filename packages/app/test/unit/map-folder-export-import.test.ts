import { describe, it, expect, beforeEach } from 'vitest'
import type Database from 'better-sqlite3'
import { getTestDb } from '../utils/test-db'
import { exportMapFolders, importMapFolders } from '../../server/utils/folders'

// A campaign export carries the folders its maps are sorted into; the import
// builds them again in the target campaign.
let db: Database.Database
let source: number
let target: number

const addCampaign = (name: string) => Number(db.prepare('INSERT INTO campaigns (name) VALUES (?)').run(name).lastInsertRowid)
const addFolder = (campaignId: number, name: string, type = 'map', color: string | null = null) =>
  Number(db.prepare('INSERT INTO entity_folders (campaign_id, entity_type, name, color) VALUES (?, ?, ?, ?)').run(campaignId, type, name, color).lastInsertRowid)
const addMap = (campaignId: number, name: string, folderId: number | null = null) =>
  Number(db.prepare('INSERT INTO campaign_maps (campaign_id, name, image_url, folder_id) VALUES (?, ?, ?, ?)').run(campaignId, name, `${name}.png`, folderId).lastInsertRowid)
const folderNameOf = (mapId: number) =>
  (db.prepare('SELECT f.name FROM campaign_maps m LEFT JOIN entity_folders f ON f.id = m.folder_id WHERE m.id = ?').get(mapId) as { name: string | null }).name

beforeEach(() => {
  db = getTestDb()
  source = addCampaign('Source')
  target = addCampaign('Target')
})

describe('map folders in export and import', () => {
  it('exports only folders that hold an exported map, with their look', () => {
    const cities = addFolder(source, 'Cities', 'map', '#aa3300')
    addFolder(source, 'Empty')
    const gareth = addMap(source, 'gareth', cities)
    const world = addMap(source, 'world')

    const exported = exportMapFolders(db, source, [{ id: gareth, folder_id: cities }, { id: world, folder_id: null }])
    expect(exported.folders).toEqual([{ entity_type: 'map', name: 'Cities', parent_name: null, color: '#aa3300', icon: null, easter_egg: null }])
    expect(exported.folderNameByMapId.get(gareth)).toBe('Cities')
    expect(exported.folderNameByMapId.has(world)).toBe(false)
  })

  it('builds the folders in the target campaign and sorts the maps in', () => {
    const gareth = addMap(target, 'gareth')
    const world = addMap(target, 'world')

    const created = importMapFolders(db, target,
      [{ entity_type: 'map', name: 'Cities', color: '#aa3300' }, { entity_type: 'npc', name: 'Villains' }],
      [{ mapId: gareth, folder_name: 'Cities' }, { mapId: world }],
    )
    expect(created).toBe(1)
    expect(folderNameOf(gareth)).toBe('Cities')
    expect(folderNameOf(world)).toBeNull()
    // The NPC folder is not this function's business
    expect(db.prepare('SELECT COUNT(*) AS n FROM entity_folders WHERE campaign_id = ? AND entity_type = ?').get(target, 'npc')).toEqual({ n: 0 })
  })

  it('never merges into an existing folder of the same name', () => {
    const existing = addFolder(target, 'Cities')
    const old = addMap(target, 'old', existing)
    const gareth = addMap(target, 'gareth')

    importMapFolders(db, target, [{ entity_type: 'map', name: 'Cities' }], [{ mapId: gareth, folder_name: 'Cities' }])
    expect(folderNameOf(gareth)).toBe('Cities (1)')
    expect(folderNameOf(old)).toBe('Cities')
  })

  it('leaves a map without folder when the export names a folder it does not carry', () => {
    const gareth = addMap(target, 'gareth')
    expect(importMapFolders(db, target, undefined, [{ mapId: gareth, folder_name: 'Cities' }])).toBe(0)
    expect(folderNameOf(gareth)).toBeNull()
  })
})
