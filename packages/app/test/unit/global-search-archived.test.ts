import { describe, it, expect, beforeAll, vi } from 'vitest'
import type Database from 'better-sqlite3'
import { getTestDb } from '../utils/test-db'

// The app hides archived results unless the archive toggle is on. It can only do
// that when the search says which results are archived - for every entity type.
let db: Database.Database
let campaignId: number

vi.mock('../../server/utils/db', async (importOriginal) => {
  const original = await importOriginal<typeof import('../../server/utils/db')>()
  return { ...original, getDb: () => db }
})

const TYPES = ['NPC', 'Location', 'Item', 'Faction', 'Lore', 'Player'] as const

beforeAll(() => {
  db = getTestDb()
  const g = globalThis as Record<string, unknown>
  g.defineEventHandler = (handler: unknown) => handler
  g.getQuery = () => ({ q: 'Zorbelix', campaignId: String(campaignId) })
  g.getCookie = () => undefined
  g.getHeader = () => undefined

  campaignId = Number(db.prepare('INSERT INTO campaigns (name) VALUES (?)').run('Archived search').lastInsertRowid)
  const insert = db.prepare(`
    INSERT INTO entities (type_id, campaign_id, name, archived_at)
    VALUES ((SELECT id FROM entity_types WHERE name = ?), ?, ?, ?)
  `)
  for (const type of TYPES) {
    insert.run(type, campaignId, `Zorbelix ${type} archived`, '2026-10-01 12:00:00')
    insert.run(type, campaignId, `Zorbelix ${type} active`, null)
  }
})

describe('global search', () => {
  it.each(TYPES)('marks an archived %s as archived', async (type) => {
    const search = (await import('../../server/api/search.get')).default as (e: unknown) => Promise<Array<{ name: string, type: string, archived_at?: string | null }>>
    const results = (await search({ node: { req: { headers: {} } } })).filter(r => r.type === type)

    expect(results.find(r => r.name.endsWith('archived'))?.archived_at).toBe('2026-10-01 12:00:00')
    const active = results.find(r => r.name.endsWith('active'))
    expect(active).toBeDefined()
    expect(active!.archived_at ?? null).toBeNull()
  })
})
