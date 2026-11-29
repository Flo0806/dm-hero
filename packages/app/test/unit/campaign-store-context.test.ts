import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { ref, computed, watch, reactive, readonly } from 'vue'

// After an `await`, Nuxt composables like useCookie lose their app context on
// the server (NUXT_E1001). The store must reach cookies inside that context.
let inContext = false
const cookies = new Map<string, ReturnType<typeof ref>>()
const g = globalThis as Record<string, unknown>
Object.assign(g, { ref, computed, watch, reactive, readonly })
g.useNuxtApp = () => ({
  runWithContext: <T>(fn: () => T) => {
    inContext = true
    try {
      return fn()
    }
    finally {
      inContext = false
    }
  },
})
g.useCookie = (name: string) => {
  if (!inContext) throw new Error('NUXT_E1001')
  if (!cookies.has(name)) cookies.set(name, ref('1'))
  return cookies.get(name)
}

// Caches the store clears when the campaign changes - not under test here
for (const name of ['useNpcCounts', 'usePlayerCounts', 'useItemCounts', 'useLoreCounts', 'useFactionCounts']) {
  g[name] = () => ({ clearCountsCache: () => {} })
}
g.useStatTemplatesStore = () => ({ templates: [] })

let useCampaignStore: typeof import('../../app/stores/campaign').useCampaignStore

beforeAll(async () => {
  useCampaignStore = (await import('../../app/stores/campaign')).useCampaignStore
})

beforeEach(() => {
  setActivePinia(createPinia())
  cookies.clear()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('campaign store after an await', () => {
  it('clears the cookies of a campaign that no longer exists', async () => {
    g.$fetch = vi.fn().mockRejectedValue(Object.assign(new Error('Not found'), { statusCode: 404 }))
    const store = useCampaignStore()
    store.activeCampaignId = '2'

    await expect(store.loadCurrentCampaign()).resolves.toBeUndefined()
    expect(store.activeCampaignId).toBeNull()
    expect(cookies.get('activeCampaignId')?.value).toBeNull()
  })

  it('stores the campaign name after loading it', async () => {
    g.$fetch = vi.fn().mockResolvedValue({ id: 3, name: 'Gareth' })
    const store = useCampaignStore()
    inContext = true
    const pending = store.setActiveCampaign(3)
    inContext = false

    await pending
    expect(cookies.get('activeCampaignName')?.value).toBe('Gareth')
  })
})
