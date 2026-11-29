import { defineStore } from 'pinia'
import type { NPC, NpcCounts } from '../../types/npc'
import type { Item } from '../../types/item'
import type { Lore } from '../../types/lore'
import type { Player } from '../../types/player'
import type { Faction } from '../../types/faction'
import type { EntityGroup, GroupInfo } from '../../types/group'
import type { EntityFolderType, EntityFolderWithCount } from '../../types/folder'
import { useNpcCounts } from '../composables/useNpcCounts'
import { useFactionCounts } from '../composables/useFactionCounts'
import { useItemCounts } from '../composables/useItemCounts'
import { useLoreCounts } from '../composables/useLoreCounts'
import { usePlayerCounts } from '../composables/usePlayerCounts'

interface Location {
  id: number
  name: string
  description: string | null
  image_url?: string | null
  parent_entity_id?: number | null
  metadata: {
    type?: string
    region?: string
    notes?: string
  } | null
  created_at: string
  updated_at: string
  archived_at?: string | null
}

/**
 * A list as the archive toggle wants it: without archived entities unless they are
 * shown. `keepId` is the entity a field already holds - it stays, or the field
 * would show its bare id.
 */
function visible<T extends { id?: number, archived_at?: string | null }>(state: { showArchived: boolean }, list: T[], keepId?: number | null): T[] {
  return state.showArchived ? list : list.filter(e => !e.archived_at || (keepId != null && e.id === keepId))
}

export const useEntitiesStore = defineStore('entities', {
  state: () => ({
    // NPCs
    npcs: [] as NPC[],
    npcsLoaded: false,
    npcsLoading: false,

    // Factions
    factions: [] as Faction[],
    factionsLoaded: false,
    factionsLoading: false,

    // Locations
    locations: [] as Location[],
    locationsLoaded: false,
    locationsLoading: false,

    // Items
    items: [] as Item[],
    itemsLoaded: false,
    itemsLoading: false,

    // Lore
    lore: [] as Lore[],
    loreLoaded: false,
    loreLoading: false,

    // Players
    players: [] as Player[],
    playersLoaded: false,
    playersLoading: false,

    // Groups
    groups: [] as EntityGroup[],
    groupsLoaded: false,
    groupsLoading: false,

    // Image versions - incremented when images change for an entity
    // Components can watch this to know when to reload images
    entityImageVersions: {} as Record<number, number>,

    // Archive toggle - when true, archived entities are included in lists
    showArchived: false,
  }),

  getters: {
    // Filtered lists (respecting archive toggle)
    activeNpcs: state => visible(state, state.npcs),
    activeFactions: state => visible(state, state.factions),
    activeLocations: state => visible(state, state.locations),
    activeItems: state => visible(state, state.items),
    activeLore: state => visible(state, state.lore),
    activePlayers: state => visible(state, state.players),

    // Apply the archive toggle to any list (e.g. search results from the API)
    withoutArchived: state => <T extends { id?: number, archived_at?: string | null }>(list: T[], keepId?: number | null): T[] => visible(state, list, keepId),

    // Folder count respecting the archive toggle. Falls back to the server count
    // (which includes archived entities) while the entity list isn't loaded yet,
    // and for map folders: maps are not in this store and can't be archived.
    visibleFolderCount: state => (folder: EntityFolderWithCount): number => {
      const lists: Partial<Record<EntityFolderType, Array<{ folder_id?: number | null, archived_at?: string | null }>>>
        = { npc: state.npcs, item: state.items, faction: state.factions, lore: state.lore }
      const collection = lists[folder.entity_type]
      if (!collection?.length) return folder.entity_count
      return collection.filter(e => e.folder_id === folder.id && (state.showArchived || !e.archived_at)).length
    },

    // Archived only lists (for archive page)
    archivedNpcs: state => state.npcs.filter(n => n.archived_at),
    archivedFactions: state => state.factions.filter(f => f.archived_at),
    archivedLocations: state => state.locations.filter(l => l.archived_at),
    archivedItems: state => state.items.filter(i => i.archived_at),
    archivedLore: state => state.lore.filter(l => l.archived_at),
    archivedPlayers: state => state.players.filter(p => p.archived_at),

    // NPCs
    getNpcById: state => (id: number) => state.npcs.find(npc => npc.id === id),
    npcsForSelect: state => visible(state, state.npcs).map(npc => ({ id: npc.id, name: npc.name })),

    // Factions
    getFactionById: state => (id: number) => state.factions.find(f => f.id === id),
    factionsForSelect: state => visible(state, state.factions).map(f => ({ id: f.id, name: f.name })),

    // Locations
    getLocationById: state => (id: number) => state.locations.find(l => l.id === id),
    locationsForSelect: state => visible(state, state.locations).map(l => ({ id: l.id, name: l.name })),

    // Items
    getItemById: state => (id: number) => state.items.find(i => i.id === id),
    itemsForSelect: state => visible(state, state.items).map(i => ({ id: i.id, name: i.name })),

    // Lore
    getLoreById: state => (id: number) => state.lore.find(l => l.id === id),
    loreForSelect: state => visible(state, state.lore).map(l => ({ id: l.id, name: l.name })),

    // Players
    getPlayerById: state => (id: number) => state.players.find(p => p.id === id),
    playersForSelect: state => visible(state, state.players).map(p => ({ id: p.id, name: p.name })),

    // Groups
    getGroupById: state => (id: number) => state.groups.find(g => g.id === id),
    groupsForSelect: state => state.groups.map(g => ({ id: g.id, name: g.name })),
  },

  actions: {
    // ==================== NPCs ====================

    async fetchNPCs(campaignId: string | number, force = false) {
      // Skip if already loaded and not forcing
      if (this.npcsLoaded && !force) return

      this.npcsLoading = true
      try {
        const npcs = await $fetch<NPC[]>('/api/npcs', {
          query: { campaignId },
        })
        this.npcs = npcs
        this.npcsLoaded = true
      }
      catch (error) {
        console.error('Failed to fetch NPCs:', error)
        this.npcs = []
      }
      finally {
        this.npcsLoading = false
      }
    },

    async createNPC(campaignId: string | number, data: Partial<NPC>) {
      const npc = await $fetch<NPC>('/api/npcs', {
        method: 'POST',
        body: {
          ...data,
          campaignId,
        },
      })
      this.npcs.push(npc)
      // Load counts for new NPC
      await this.loadNpcCounts(npc.id)
      return this.npcs.find(n => n.id === npc.id) || npc
    },

    async updateNPC(id: number, data: Partial<NPC>) {
      const npc = await $fetch<NPC>(`/api/npcs/${id}`, {
        method: 'PATCH',
        body: data,
      })
      const index = this.npcs.findIndex(n => n.id === id)
      if (index !== -1) {
        // Preserve _counts from old NPC and merge with new data
        const oldNpc = this.npcs[index]
        this.npcs[index] = { ...oldNpc, ...npc }
        // Reload counts after update
        await this.loadNpcCounts(id)
      }
      return this.npcs[index] || npc
    },

    /**
     * Reactive in-place update of an entity's folder_id. The server PATCH
     * happens via the folders store; this just keeps the cached entity in
     * sync so cards re-render without a refetch.
     *
     * Generic for entity_types that support folders (NPC, Item, Faction, Lore).
     */
    setFolderForEntity(
      collection: 'npcs' | 'items' | 'factions' | 'lore',
      id: number,
      folderId: number | null,
    ) {
      const list = this[collection] as Array<{ id: number, folder_id?: number | null }>
      const idx = list.findIndex(e => e.id === id)
      if (idx === -1) return
      list[idx] = { ...list[idx]!, folder_id: folderId }
    },

    /**
     * Detach every entity from a folder that was just deleted. Mirrors the
     * server's behavior (DELETE /api/folders/[id] nulls entities.folder_id)
     * so the cached list stays in sync without a refetch.
     */
    clearFolderForEntities(
      collection: 'npcs' | 'items' | 'factions' | 'lore',
      folderId: number,
    ) {
      const list = this[collection] as Array<{ id: number, folder_id?: number | null }>
      for (let i = 0; i < list.length; i++) {
        if (list[i]?.folder_id === folderId) {
          list[i] = { ...list[i]!, folder_id: null }
        }
      }
    },

    async deleteNPC(id: number) {
      const result = await $fetch<{ success: boolean, affectedNpcIds: number[] }>(
        `/api/npcs/${id}`,
        {
          method: 'DELETE',
        },
      )

      // Remove the deleted NPC from the list
      this.npcs = this.npcs.filter(n => n.id !== id)

      // Decrement relation counts for affected NPCs
      if (result.affectedNpcIds && result.affectedNpcIds.length > 0) {
        for (const affectedId of result.affectedNpcIds) {
          const npc = this.npcs.find(n => n.id === affectedId)
          if (npc?._counts && npc._counts.relations > 0) {
            npc._counts.relations--
          }
        }
      }
    },

    async refreshNPC(id: number) {
      const npc = await $fetch<NPC>(`/api/npcs/${id}`)
      const index = this.npcs.findIndex(n => n.id === id)
      if (index !== -1) {
        // Preserve _counts from the old NPC (not returned by API)
        this.npcs[index] = { ...this.npcs[index], ...npc }
      }
      return npc
    },

    // Load counts for a single NPC and update it in the store
    async loadNpcCounts(id: number) {
      const index = this.npcs.findIndex(n => n.id === id)
      if (index === -1) return

      try {
        const counts = await $fetch<NpcCounts>(`/api/npcs/${id}/counts`)

        // Update NPC in store with new counts
        if (this.npcs[index]) {
          this.npcs[index] = {
            ...this.npcs[index],
            _counts: counts,
          }
        }

        // Also update the composable's countsMap for reactive UI updates
        const { setCounts } = useNpcCounts()
        setCounts(id, counts)
      }
      catch (error) {
        console.error(`Failed to load counts for NPC ${id}:`, error)
      }
    },

    // Load counts for all NPCs in the store (uses batch endpoint - 1 request instead of N)
    async loadAllNpcCounts(campaignId: string | number) {
      const { loadAllCountsForCampaign, getCounts } = useNpcCounts()
      await loadAllCountsForCampaign(campaignId)

      // Update store NPCs with counts from cache
      for (const npc of this.npcs) {
        const counts = getCounts(npc.id)
        if (counts) {
          npc._counts = counts
        }
      }
    },

    // ==================== Factions ====================

    async fetchFactions(campaignId: string | number, force = false) {
      if (this.factionsLoaded && !force) return

      this.factionsLoading = true
      try {
        const factions = await $fetch<Faction[]>('/api/factions', {
          query: { campaignId },
        })
        this.factions = factions
        this.factionsLoaded = true
      }
      catch (error) {
        console.error('Failed to fetch factions:', error)
        this.factions = []
      }
      finally {
        this.factionsLoading = false
      }
    },

    async createFaction(campaignId: string | number, data: Partial<Faction>) {
      const faction = await $fetch<Faction>('/api/factions', {
        method: 'POST',
        body: {
          ...data,
          campaignId,
        },
      })
      this.factions.push(faction)
      return faction
    },

    async updateFaction(id: number, data: Partial<Faction>) {
      const faction = await $fetch<Faction>(`/api/factions/${id}`, {
        method: 'PATCH',
        body: data,
      })
      const index = this.factions.findIndex(f => f.id === id)
      if (index !== -1) {
        this.factions[index] = faction
      }
      return faction
    },

    async deleteFaction(id: number) {
      const result = await $fetch<{ success: boolean, affectedFactionIds: number[] }>(
        `/api/factions/${id}`,
        {
          method: 'DELETE',
        },
      )

      // Remove the deleted Faction from the list
      this.factions = this.factions.filter(f => f.id !== id)

      // Decrement relation counts for affected Factions
      if (result.affectedFactionIds && result.affectedFactionIds.length > 0) {
        const { setCounts } = useFactionCounts()
        for (const affectedId of result.affectedFactionIds) {
          const faction = this.factions.find(f => f.id === affectedId)
          if (faction?._counts && faction._counts.relations > 0) {
            faction._counts.relations--
            // Also update the composable's countsMap for reactive UI updates
            setCounts(affectedId, faction._counts)
          }
        }
      }
    },

    async refreshFaction(id: number) {
      const faction = await $fetch<Faction>(`/api/factions/${id}`)
      const index = this.factions.findIndex(f => f.id === id)
      if (index !== -1) {
        // Preserve _counts from the old entity (not returned by API)
        this.factions[index] = { ...this.factions[index], ...faction }
      }
      return faction
    },

    async loadFactionCounts(id: number) {
      const index = this.factions.findIndex(f => f.id === id)
      if (index === -1) return

      try {
        const counts = await $fetch<{
          members: number
          items: number
          locations: number
          lore: number
          players: number
          documents: number
          images: number
          relations: number
          groups: GroupInfo[]
        }>(`/api/factions/${id}/counts`)

        const faction = this.factions[index]
        if (faction) {
          this.factions[index] = {
            ...faction,
            _counts: counts,
          }
        }

        // Also update the composable's countsMap for reactive UI updates
        const { setCounts } = useFactionCounts()
        setCounts(id, counts)
      }
      catch (error) {
        console.error(`Failed to load counts for faction ${id}:`, error)
      }
    },

    // ==================== Locations ====================

    async fetchLocations(campaignId: string | number, force = false) {
      if (this.locationsLoaded && !force) return

      this.locationsLoading = true
      try {
        const locations = await $fetch<Location[]>('/api/locations', {
          query: { campaignId },
        })
        this.locations = locations
        this.locationsLoaded = true
      }
      catch (error) {
        console.error('Failed to fetch locations:', error)
        this.locations = []
      }
      finally {
        this.locationsLoading = false
      }
    },

    async createLocation(campaignId: string | number, data: Partial<Location>) {
      const location = await $fetch<Location>('/api/locations', {
        method: 'POST',
        body: {
          ...data,
          campaignId,
        },
      })
      this.locations.push(location)
      return location
    },

    async updateLocation(id: number, data: Partial<Location>) {
      const location = await $fetch<Location>(`/api/locations/${id}`, {
        method: 'PATCH',
        body: data,
      })
      const index = this.locations.findIndex(l => l.id === id)
      if (index !== -1) {
        this.locations[index] = location
      }
      return location
    },

    async deleteLocation(id: number) {
      await $fetch(`/api/locations/${id}`, {
        method: 'DELETE',
      })
      this.locations = this.locations.filter(l => l.id !== id)
    },

    async refreshLocation(id: number) {
      const location = await $fetch<Location>(`/api/locations/${id}`)
      const index = this.locations.findIndex(l => l.id === id)
      if (index !== -1) {
        // Preserve _counts from the old entity (not returned by API)
        this.locations[index] = { ...this.locations[index], ...location }
      }
      return location
    },

    // ==================== Items ====================

    async fetchItems(campaignId: string | number, force = false) {
      if (this.itemsLoaded && !force) return

      this.itemsLoading = true
      try {
        const items = await $fetch<Item[]>('/api/items', {
          query: { campaignId },
        })
        this.items = items
        this.itemsLoaded = true
      }
      catch (error) {
        console.error('Failed to fetch items:', error)
        this.items = []
      }
      finally {
        this.itemsLoading = false
      }
    },

    async createItem(campaignId: string | number, data: Partial<Item>) {
      const item = await $fetch<Item>('/api/items', {
        method: 'POST',
        body: {
          ...data,
          campaignId,
        },
      })
      this.items.push(item)
      return item
    },

    async updateItem(id: number, data: Partial<Item>) {
      const item = await $fetch<Item>(`/api/items/${id}`, {
        method: 'PATCH',
        body: data,
      })
      const index = this.items.findIndex(i => i.id === id)
      if (index !== -1) {
        this.items[index] = item
      }
      return item
    },

    async deleteItem(id: number) {
      await $fetch(`/api/items/${id}`, {
        method: 'DELETE',
      })
      this.items = this.items.filter(i => i.id !== id)
    },

    async refreshItem(id: number) {
      const item = await $fetch<Item>(`/api/items/${id}`)
      const index = this.items.findIndex(i => i.id === id)
      if (index !== -1) {
        // Preserve _counts from the old entity (not returned by API)
        this.items[index] = { ...this.items[index], ...item }
      }
      return item
    },

    // Load counts for a single Item and update it in the store
    async loadItemCounts(id: number) {
      const index = this.items.findIndex(i => i.id === id)
      if (index === -1) return

      try {
        const counts = await $fetch<{
          owners: number
          locations: number
          factions: number
          lore: number
          players: number
          documents: number
          images: number
          groups: GroupInfo[]
        }>(`/api/items/${id}/counts`)

        // Update Item in store with new counts
        if (this.items[index]) {
          this.items[index] = {
            ...this.items[index],
            _counts: counts,
          }
        }

        // Also update the composable's countsMap for reactive UI updates
        const { setCounts } = useItemCounts()
        setCounts(id, counts)
      }
      catch (error) {
        console.error(`Failed to load counts for Item ${id}:`, error)
      }
    },

    // Load counts for all Items in the store (uses batch endpoint - 1 request instead of N)
    async loadAllItemCounts(campaignId: string | number) {
      const { loadAllCountsForCampaign, getCounts } = useItemCounts()
      await loadAllCountsForCampaign(campaignId)

      // Update store Items with counts from cache
      for (const item of this.items) {
        const counts = getCounts(item.id)
        if (counts) {
          item._counts = counts
        }
      }
    },

    // ==================== Lore ====================

    async fetchLore(campaignId: string | number, force = false) {
      if (this.loreLoaded && !force) return

      this.loreLoading = true
      try {
        // Save existing _counts before fetching
        const existingCounts = new Map<number, Lore['_counts']>()
        this.lore.forEach((l) => {
          if (l._counts) {
            existingCounts.set(l.id, l._counts)
          }
        })

        const lore = await $fetch<Lore[]>('/api/lore', {
          query: { campaignId },
        })

        // Restore _counts from previous data
        lore.forEach((l) => {
          const savedCounts = existingCounts.get(l.id)
          if (savedCounts) {
            l._counts = savedCounts
          }
        })

        this.lore = lore
        this.loreLoaded = true
      }
      catch (error) {
        console.error('Failed to fetch lore:', error)
        this.lore = []
      }
      finally {
        this.loreLoading = false
      }
    },

    async createLore(campaignId: string | number, data: Partial<Lore>) {
      const lore = await $fetch<Lore>('/api/lore', {
        method: 'POST',
        body: {
          ...data,
          campaignId,
        },
      })
      this.lore.push(lore)
      return lore
    },

    async updateLore(id: number, data: Partial<Lore>) {
      const lore = await $fetch<Lore>(`/api/lore/${id}`, {
        method: 'PATCH',
        body: data,
      })
      const index = this.lore.findIndex(l => l.id === id)
      if (index !== -1) {
        // Preserve _counts from old Lore and merge with new data
        const oldLore = this.lore[index]
        this.lore[index] = { ...oldLore, ...lore }
        // Reload counts after update
        await this.loadLoreCounts(id)
      }
      return this.lore[index] || lore
    },

    async deleteLore(id: number) {
      await $fetch(`/api/lore/${id}`, {
        method: 'DELETE',
      })
      this.lore = this.lore.filter(l => l.id !== id)
    },

    async refreshLore(id: number) {
      const lore = await $fetch<Lore>(`/api/lore/${id}`)
      const index = this.lore.findIndex(l => l.id === id)
      if (index !== -1) {
        // Preserve _counts from the old entity (not returned by API)
        this.lore[index] = { ...this.lore[index], ...lore }
      }
      return lore
    },

    // Load counts for a single Lore and update it in the store
    async loadLoreCounts(id: number) {
      const index = this.lore.findIndex(l => l.id === id)
      if (index === -1) return

      try {
        const counts = await $fetch<{
          npcs: number
          items: number
          factions: number
          locations: number
          players: number
          documents: number
          images: number
          groups: GroupInfo[]
        }>(`/api/lore/${id}/counts`)

        // Update Lore in store with new counts
        if (this.lore[index]) {
          this.lore[index] = {
            ...this.lore[index],
            _counts: counts,
          }
        }

        // Also update the composable's countsMap for reactive UI updates
        const { setCounts } = useLoreCounts()
        setCounts(id, counts)
      }
      catch (error) {
        console.error(`Failed to load counts for Lore ${id}:`, error)
      }
    },

    // Load counts for all Lore entries in the store (uses batch endpoint - 1 request instead of N)
    async loadAllLoreCounts(campaignId: string | number) {
      const { loadAllCountsForCampaign, getCounts } = useLoreCounts()
      await loadAllCountsForCampaign(campaignId)

      // Update store Lore entries with counts from cache
      for (const loreEntry of this.lore) {
        const counts = getCounts(loreEntry.id)
        if (counts) {
          loreEntry._counts = counts
        }
      }
    },

    // Set counts directly (without fetching) - used when we already have the data
    setLoreCounts(id: number, counts: Lore['_counts']) {
      const index = this.lore.findIndex(l => l.id === id)
      if (index === -1) return

      const loreItem = this.lore[index]
      if (loreItem) {
        this.lore[index] = {
          ...loreItem,
          _counts: counts,
        }
      }
    },

    // ==================== Players ====================

    async fetchPlayers(campaignId: string | number, force = false) {
      if (this.playersLoaded && !force) return

      this.playersLoading = true
      try {
        // Save existing _counts before fetching
        const existingCounts = new Map<number, Player['_counts']>()
        this.players.forEach((p) => {
          if (p._counts) {
            existingCounts.set(p.id, p._counts)
          }
        })

        const players = await $fetch<Player[]>('/api/players', {
          query: { campaignId },
        })

        // Restore _counts from previous data
        players.forEach((p) => {
          const savedCounts = existingCounts.get(p.id)
          if (savedCounts) {
            p._counts = savedCounts
          }
        })

        this.players = players
        this.playersLoaded = true
      }
      catch (error) {
        console.error('Failed to fetch players:', error)
        this.players = []
      }
      finally {
        this.playersLoading = false
      }
    },

    async createPlayer(campaignId: string | number, data: Partial<Player>) {
      const player = await $fetch<Player>('/api/players', {
        method: 'POST',
        body: {
          ...data,
          campaignId,
        },
      })
      this.players.push(player)
      // Load counts for new Player
      await this.loadPlayerCounts(player.id)
      return this.players.find(p => p.id === player.id) || player
    },

    async updatePlayer(id: number, data: Partial<Player>) {
      const player = await $fetch<Player>(`/api/players/${id}`, {
        method: 'PATCH',
        body: data,
      })
      const index = this.players.findIndex(p => p.id === id)
      if (index !== -1) {
        // Preserve _counts from old Player and merge with new data
        const oldPlayer = this.players[index]
        this.players[index] = { ...oldPlayer, ...player }
        // Reload counts after update
        await this.loadPlayerCounts(id)
      }
      return this.players[index] || player
    },

    async deletePlayer(id: number) {
      await $fetch(`/api/players/${id}`, {
        method: 'DELETE',
      })
      this.players = this.players.filter(p => p.id !== id)
    },

    async refreshPlayer(id: number) {
      const player = await $fetch<Player>(`/api/players/${id}`)
      const index = this.players.findIndex(p => p.id === id)
      if (index !== -1) {
        // Preserve _counts from the old entity (not returned by API)
        this.players[index] = { ...this.players[index], ...player }
      }
      return player
    },

    // Load counts for a single Player and update it in the store
    async loadPlayerCounts(id: number) {
      const index = this.players.findIndex(p => p.id === id)
      if (index === -1) return

      try {
        const counts = await $fetch<{
          characters: number
          items: number
          locations: number
          factions: number
          lore: number
          sessions: number
          documents: number
          images: number
          groups: GroupInfo[]
        }>(`/api/players/${id}/counts`)

        const player = this.players[index]
        if (player) {
          this.players[index] = {
            ...player,
            _counts: counts,
          }
        }

        // Also update the composable's countsMap for reactive UI updates
        const { setCounts } = usePlayerCounts()
        setCounts(id, counts)
      }
      catch (error) {
        console.error(`Failed to load counts for Player ${id}:`, error)
      }
    },

    // Set counts directly (without fetching) - used when we already have the data
    setPlayerCounts(id: number, counts: Player['_counts']) {
      const index = this.players.findIndex(p => p.id === id)
      if (index === -1) return

      const player = this.players[index]
      if (player) {
        this.players[index] = {
          ...player,
          _counts: counts,
        }
      }
    },

    // ==================== Groups ====================

    async fetchGroups(campaignId: string | number, force = false) {
      if (this.groupsLoaded && !force) return

      this.groupsLoading = true
      try {
        const groups = await $fetch<EntityGroup[]>('/api/groups', {
          query: { campaignId },
        })
        this.groups = groups
        this.groupsLoaded = true
      }
      catch (error) {
        console.error('Failed to fetch groups:', error)
        this.groups = []
      }
      finally {
        this.groupsLoading = false
      }
    },

    async createGroup(campaignId: string | number, data: Partial<EntityGroup>) {
      const group = await $fetch<EntityGroup>('/api/groups', {
        method: 'POST',
        body: {
          ...data,
          campaignId,
        },
      })
      this.groups.push(group)
      return group
    },

    async updateGroup(id: number, data: Partial<EntityGroup>) {
      const group = await $fetch<EntityGroup>(`/api/groups/${id}`, {
        method: 'PATCH',
        body: data,
      })
      const index = this.groups.findIndex(g => g.id === id)
      if (index !== -1) {
        this.groups[index] = { ...this.groups[index], ...group }
      }
      return group
    },

    async deleteGroup(id: number) {
      await $fetch(`/api/groups/${id}`, {
        method: 'DELETE',
      })
      this.groups = this.groups.filter(g => g.id !== id)
    },

    async refreshGroup(id: number) {
      const group = await $fetch<EntityGroup>(`/api/groups/${id}`)
      const index = this.groups.findIndex(g => g.id === id)
      if (index !== -1) {
        this.groups[index] = { ...this.groups[index], ...group }
      }
      return group
    },

    // ==================== Utility ====================

    // Refresh all entities for current campaign
    async refreshAll(campaignId: string | number) {
      await Promise.all([
        this.fetchNPCs(campaignId, true),
        this.fetchFactions(campaignId, true),
        this.fetchLocations(campaignId, true),
        this.fetchItems(campaignId, true),
        this.fetchLore(campaignId, true),
        this.fetchPlayers(campaignId, true),
        this.fetchGroups(campaignId, true),
      ])
    },

    // ==================== Entity Images ====================

    // Archive/unarchive an entity
    async archiveEntity(id: number, archive: boolean) {
      const result = await $fetch<{ affectedIds: number[] }>(`/api/entities/${id}/archive`, {
        method: 'PATCH',
        body: { archive },
      })

      // Update local state for all affected entities (including children)
      const affectedIds = new Set(result.affectedIds)
      const timestamp = archive ? new Date().toISOString() : null

      const updateList = (list: Array<{ id: number, archived_at?: string | null }>) => {
        for (const entity of list) {
          if (affectedIds.has(entity.id)) {
            entity.archived_at = timestamp
          }
        }
      }

      updateList(this.npcs)
      updateList(this.factions)
      updateList(this.locations)
      updateList(this.items)
      updateList(this.lore)
      updateList(this.players)
    },

    toggleShowArchived() {
      this.showArchived = !this.showArchived
    },

    // Increment image version for an entity (triggers watchers to reload)
    incrementImageVersion(entityId: number) {
      this.entityImageVersions[entityId] = (this.entityImageVersions[entityId] || 0) + 1
    },

    // Get current image version for an entity
    getImageVersion(entityId: number): number {
      return this.entityImageVersions[entityId] || 0
    },

    /**
     * Refetch only the entity lists that are already loaded, forcing fresh data.
     * Used when the app regains focus so externally-created entities (e.g. an AI
     * bulk-import via the MCP) appear without the user having to reload — and
     * without force-loading lists the user never opened. A brief skeleton flash
     * during the refetch is acceptable; the point is a clean, authoritative reload.
     *
     * Card count chips spin until their counts arrive, so after replacing each
     * list we also reload that type's counts (npc/item/lore via store actions,
     * faction/player via their shared count composables).
     */
    async refetchLoaded(campaignId: string | number) {
      const tasks: Promise<unknown>[] = []
      if (this.npcsLoaded) tasks.push(this.fetchNPCs(campaignId, true))
      if (this.factionsLoaded) tasks.push(this.fetchFactions(campaignId, true))
      if (this.locationsLoaded) tasks.push(this.fetchLocations(campaignId, true))
      if (this.itemsLoaded) tasks.push(this.fetchItems(campaignId, true))
      if (this.loreLoaded) tasks.push(this.fetchLore(campaignId, true))
      if (this.playersLoaded) tasks.push(this.fetchPlayers(campaignId, true))
      if (this.groupsLoaded) tasks.push(this.fetchGroups(campaignId, true))
      await Promise.all(tasks)

      const countTasks: Promise<unknown>[] = []
      if (this.npcsLoaded) countTasks.push(this.loadAllNpcCounts(campaignId))
      if (this.itemsLoaded) countTasks.push(this.loadAllItemCounts(campaignId))
      if (this.loreLoaded) countTasks.push(this.loadAllLoreCounts(campaignId))
      if (this.factionsLoaded) countTasks.push(useFactionCounts().loadAllCountsForCampaign(campaignId))
      if (this.playersLoaded) countTasks.push(usePlayerCounts().loadAllCountsForCampaign(campaignId))
      // allSettled: a single failed count must not abort the whole refresh.
      const results = await Promise.allSettled(countTasks)
      for (const r of results) {
        if (r.status === 'rejected') console.error('[refetchLoaded] count refresh failed:', r.reason)
      }
    },

    // Clear all data (e.g., when switching campaigns)
    clearAll() {
      this.npcs = []
      this.npcsLoaded = false
      this.factions = []
      this.factionsLoaded = false
      this.locations = []
      this.locationsLoaded = false
      this.items = []
      this.itemsLoaded = false
      this.lore = []
      this.loreLoaded = false
      this.players = []
      this.playersLoaded = false
      this.groups = []
      this.groupsLoaded = false
      this.entityImageVersions = {}
    },
  },
})
