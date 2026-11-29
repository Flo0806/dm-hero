<template>
  <v-container>
    <UiPageHeader :title="$t('factions.title')" :subtitle="$t('factions.subtitle')">
      <template #actions>
        <v-btn color="primary" prepend-icon="mdi-plus" size="large" @click="openCreateDialog">
          {{ $t('factions.create') }}
        </v-btn>
      </template>
    </UiPageHeader>

    <!-- Search Bar (hidden while a folder is open) -->
    <div v-if="!openedFolder" class="d-flex align-center ga-3 mb-4">
      <v-text-field
        v-model="searchQuery"
        :placeholder="$t('common.search')"
        prepend-inner-icon="mdi-magnify"
        :loading="searching"
        variant="outlined"
        clearable
        hide-details
      />
      <v-btn
        :icon="entitiesStore.showArchived ? 'mdi-archive-check' : 'mdi-archive-off'"
        :color="entitiesStore.showArchived ? 'warning' : undefined"
        variant="text"
        @click="entitiesStore.toggleShowArchived()"
      >
        <v-icon>{{ entitiesStore.showArchived ? 'mdi-archive-check' : 'mdi-archive-off' }}</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.showArchived') }}
        </v-tooltip>
      </v-btn>
    </div>

    <!-- Folders -->
    <SharedFolderRow
      v-if="activeCampaignIdNumber && !openedFolder"
      :campaign-id="activeCampaignIdNumber"
      entity-type="faction"
      @open="onFolderOpen"
      @folder-deleted="onFolderDeleted"
    />

    <!-- Folder open view -->
    <SharedFolderOpenView
      v-if="openedFolder"
      :folder="openedFolder"
      @close="closeFolder"
    >
      <template #contents>
        <v-row v-if="factionsInOpenFolder.length > 0">
          <v-col v-for="faction in factionsInOpenFolder" :id="`faction-${faction.id}`" :key="faction.id" cols="12" md="6" lg="4">
            <!-- Rendered once it comes near the screen -->
            <v-lazy min-height="360" :options="{ rootMargin: '600px' }" transition="" class="h-100">
              <FactionCard
                :faction="faction"
                @view="viewFaction"
                @edit="editFaction"
                @download="(f: Faction) => downloadImage(`/uploads/${f.image_url}`, f.name)"
                @archive="archiveEntity"
                @delete="deleteFaction"
                @chaos="openChaosGraph"
                @open-group="openGroupPreview"
                @open-tab="openFactionTab"
                @create-group="groupCreate.open"
                @moved="onFactionMoved"
                @move-error="onFactionMoveError"
              />
            </v-lazy>
          </v-col>
        </v-row>
        <div v-else class="text-center text-medium-emphasis py-6">
          {{ $t('folders.emptyContents') }}
        </div>
      </template>
      <template #pool>
        <div v-if="factionsAvailableForFolder.length === 0" class="text-center text-medium-emphasis py-4">
          {{ $t('folders.emptyPool') }}
        </div>
        <v-row v-else>
          <v-col v-for="faction in factionsAvailableForFolder" :key="faction.id" cols="12" sm="6" md="4" lg="3">
            <div class="d-flex align-center ga-1">
              <SharedCompactEntityCard
                :entity="toCompactEntity(faction)"
                fallback-icon="mdi-shield-account-outline"
                class="flex-grow-1"
                style="min-width: 0"
                @open="viewFaction(faction)"
              />
              <v-btn
                icon="mdi-folder-arrow-left-outline"
                size="small"
                variant="text"
                color="primary"
                :title="$t('folders.moveHere')"
                @click="moveIntoOpenFolder(faction)"
              />
            </div>
          </v-col>
        </v-row>
      </template>
    </SharedFolderOpenView>

    <v-row v-if="!openedFolder && pending">
      <v-col v-for="i in 6" :key="i" cols="12" md="6" lg="4">
        <v-skeleton-loader type="card" />
      </v-col>
    </v-row>

    <!-- Faction Cards with Search Overlay -->
    <div v-else-if="!openedFolder && filteredFactions && filteredFactions.length > 0" class="position-relative">
      <!-- Search Loading Overlay -->
      <v-overlay
        :model-value="searching"
        contained
        persistent
        class="align-center justify-center"
        scrim="surface"
        opacity="0.8"
      >
        <div class="text-center">
          <v-progress-circular indeterminate size="64" color="primary" class="mb-4" />
          <div class="text-headline-small">{{ $t('common.searching') }}</div>
        </div>
      </v-overlay>

      <!-- Faction Cards -->
      <v-row>
        <TransitionGroup tag="div" name="card-move-out" class="card-grid-contents">
          <v-col v-for="faction in filteredFactions" :id="`faction-${faction.id}`" :key="faction.id" cols="12" md="6" lg="4">
            <!-- Rendered once it comes near the screen -->
            <v-lazy min-height="360" :options="{ rootMargin: '600px' }" transition="" class="h-100">
              <FactionCard
                :faction="faction"
                :is-highlighted="highlightedId === faction.id"
                @view="viewFaction"
                @edit="editFaction"
                @download="(f) => downloadImage(`/uploads/${f.image_url}`, f.name)"
                @archive="archiveEntity"
                @delete="deleteFaction"
                @chaos="openChaosGraph"
                @open-group="openGroupPreview"
                @open-tab="openFactionTab"
                @create-group="groupCreate.open"
                @moved="onFactionMoved"
                @move-error="onFactionMoveError"
              />
            </v-lazy>
          </v-col>
        </TransitionGroup>
      </v-row>
    </div>

    <ClientOnly v-else-if="!openedFolder">
      <v-empty-state icon="mdi-shield-account-outline" :title="$t('factions.empty')" :text="$t('factions.emptyText')">
        <template #actions>
          <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreateDialog">
            {{ $t('factions.create') }}
          </v-btn>
        </template>
      </v-empty-state>
      <template #fallback>
        <v-container class="text-center py-16">
          <v-icon icon="mdi-shield-account-outline" size="64" color="grey" class="mb-4" />
          <h2 class="text-headline-medium mb-2">{{ $t('factions.empty') }}</h2>
          <p class="text-body-large text-medium-emphasis mb-4">{{ $t('factions.emptyText') }}</p>
          <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreateDialog">
            {{ $t('factions.create') }}
          </v-btn>
        </v-container>
      </template>
    </ClientOnly>

    <!-- View Faction Dialog -->
    <ClientOnly>
      <FactionViewDialog
        v-model="showViewDialog"
        :faction="viewingFaction"
        @edit="editFactionAndCloseView"
        @preview-image="openImagePreview"
      />
    </ClientOnly>

    <!-- Create/Edit Dialog - Now self-contained! -->
    <ClientOnly>
      <FactionEditDialog
        :show="showEditDialog"
        :faction-id="editingFactionId"
        :initial-tab="editDialogInitialTab"
        @update:show="handleDialogClose"
        @saved="handleFactionSaved"
        @created="handleFactionCreated"
      />
    </ClientOnly>

    <!-- Image Preview Dialog -->
    <ClientOnly>
      <ImagePreviewDialog
        v-model="showImagePreview"
        :image-url="previewImageUrl"
        :title="previewImageTitle"
        :download-file-name="previewImageTitle"
      />
    </ClientOnly>

    <!-- Delete Confirmation Dialog -->
    <ClientOnly>
      <UiDeleteConfirmDialog
        v-model="showDeleteDialog"
        :title="$t('factions.deleteTitle')"
        :message="$t('factions.deleteConfirm', { name: deletingFaction?.name })"
        :loading="deleting"
        @confirm="confirmDelete"
        @cancel="showDeleteDialog = false"
      />
    </ClientOnly>

    <!-- Group Preview Dialog -->
    <ClientOnly>
      <GroupPreviewDialog
        v-model="showGroupPreview"
        :group-id="previewGroupId"
      />
    </ClientOnly>

    <!-- Group Create Dialog (from context menu) -->
    <ClientOnly>
      <GroupsGroupCreateForEntityDialog
        v-model="groupCreate.show.value"
        :entity-id="groupCreate.entityId.value"
        @done="handleGroupCreated"
      />
    </ClientOnly>

    <!-- Floating Action Button -->
    <v-btn
      color="primary"
      icon="mdi-plus"
      size="large"
      class="fab-create"
      @click="openCreateDialog"
    />
  </v-container>
</template>

<script setup lang="ts">
import type { Faction } from '~~/types/faction'
import ImagePreviewDialog from '~/components/shared/ImagePreviewDialog.vue'
import FactionCard from '~/components/factions/FactionCard.vue'
import FactionViewDialog from '~/components/factions/FactionViewDialog.vue'
import FactionEditDialog from '~/components/factions/FactionEditDialog.vue'
import GroupPreviewDialog from '~/components/groups/GroupPreviewDialog.vue'

const { locale } = useI18n()
const router = useRouter()
const route = useRoute()
const campaignStore = useCampaignStore()
const entitiesStore = useEntitiesStore()
const snackbarStore = useSnackbarStore()

const activeCampaignId = computed(() => campaignStore.activeCampaignId)
const activeCampaignIdNumber = computed(() => campaignStore.activeCampaignIdNumber)

// ============================================================================
// Search
// ============================================================================
const searchQuery = ref('')
const searchResults = ref<Faction[]>([])
const searching = ref(false)

let searchTimeout: ReturnType<typeof setTimeout> | null = null
let abortController: AbortController | null = null

async function executeSearch(query: string) {
  if (!activeCampaignId.value) return

  if (abortController) abortController.abort()
  abortController = new AbortController()

  searching.value = true
  try {
    const results = await $fetch<Faction[]>('/api/factions', {
      query: { campaignId: activeCampaignId.value, search: query.trim() },
      headers: { 'Accept-Language': locale.value },
      signal: abortController.signal,
    })
    searchResults.value = results

    if (results.length > 0) {
      loadFactionCountsBatch(results)
    }
  }
  catch (error: unknown) {
    if (error && typeof error === 'object' && 'name' in error && error.name === 'AbortError') return
    console.error('Search failed:', error)
    searchResults.value = []
  }
  finally {
    searching.value = false
    abortController = null
  }
}

watch(searchQuery, async (query) => {
  if (searchTimeout) clearTimeout(searchTimeout)
  if (abortController) {
    abortController.abort()
    abortController = null
  }

  if (!query || query.trim().length === 0) {
    searchResults.value = []
    searching.value = false
    return
  }

  searching.value = true
  searchTimeout = setTimeout(() => executeSearch(query), 300)
})

// Folder integration (mirrors NPC/Item pages).
const foldersStore = useFoldersStore()
const openedFolderId = ref<number | null>(null)

const openedFolder = computed(() => {
  if (openedFolderId.value === null || !activeCampaignIdNumber.value) return null
  return foldersStore.folders(activeCampaignIdNumber.value, 'faction')
    .find(f => f.id === openedFolderId.value) ?? null
})

const factionsInOpenFolder = computed(() => {
  if (openedFolderId.value === null) return []
  return (factions.value ?? [])
    .filter((f: Faction) => f.folder_id === openedFolderId.value)
    .sort((a: Faction, b: Faction) => a.name.localeCompare(b.name))
})

const factionsAvailableForFolder = computed(() => {
  return (factions.value ?? [])
    .filter((f: Faction) => !f.folder_id)
    .sort((a: Faction, b: Faction) => a.name.localeCompare(b.name))
})

function onFolderOpen(folder: { id: number }) {
  openedFolderId.value = folder.id
}

function closeFolder() {
  openedFolderId.value = null
}

function onFactionMoved(faction: Faction, toFolderId: number | null, folderName: string | null) {
  entitiesStore.setFolderForEntity('factions', faction.id, toFolderId)
  const msg = toFolderId === null
    ? $t('folders.movedOut', { name: faction.name })
    : $t('folders.movedInto', { name: faction.name, folder: folderName ?? '' })
  snackbarStore.success(msg)
}

function onFactionMoveError(_error: unknown) {
  snackbarStore.error($t('folders.moveError'))
}

function onFolderDeleted(folderId: number) {
  entitiesStore.clearFolderForEntities('factions', folderId)
  for (const f of searchResults.value) {
    if (f.folder_id === folderId) f.folder_id = null
  }
}

function toCompactEntity(faction: Faction) {
  const type = faction.metadata?.type
    ? $t(`factions.types.${faction.metadata.type}`, faction.metadata.type)
    : ''
  return {
    id: faction.id,
    name: faction.name,
    image_url: faction.image_url,
    subtitle: type || null,
  }
}

async function moveIntoOpenFolder(faction: Faction) {
  if (openedFolderId.value === null || !activeCampaignIdNumber.value) return
  const target = openedFolderId.value
  const folderName = openedFolder.value?.name ?? null
  try {
    await foldersStore.moveEntity(
      activeCampaignIdNumber.value,
      'faction',
      faction.id,
      faction.folder_id ?? null,
      target,
    )
    onFactionMoved(faction, target, folderName)
  }
  catch (e) {
    onFactionMoveError(e)
  }
}

const filteredFactions = computed(() => {
  // Active search transcends folders.
  if (searchQuery.value && searchQuery.value.trim().length > 0) {
    return entitiesStore.withoutArchived(searchResults.value)
  }
  // Default view hides factions in folders.
  return [...(factions.value || [])]
    .filter(f => !f.folder_id)
    .sort((a, b) => a.name.localeCompare(b.name))
})

// ============================================================================
// Highlighted faction (from global search)
// ============================================================================
const highlightedId = ref<number | null>(null)
const isFromGlobalSearch = ref(false)

function initializeFromQuery() {
  const highlightParam = route.query.highlight
  const searchParam = route.query.search

  if (highlightParam && searchParam) {
    highlightedId.value = Number(highlightParam)
    searchQuery.value = String(searchParam)
    isFromGlobalSearch.value = true

    nextTick(() => {
      setTimeout(() => {
        const element = document.getElementById(`faction-${highlightedId.value}`)
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 100)
    })
  }
}

watch(
  () => route.query,
  () => {
    highlightedId.value = null
    isFromGlobalSearch.value = false
    initializeFromQuery()
  },
  { deep: true },
)

watch(searchQuery, () => {
  if (isFromGlobalSearch.value) {
    isFromGlobalSearch.value = false
  }
  else {
    highlightedId.value = null
    if (route.query.highlight || route.query.search) {
      router.replace({ query: {} })
    }
  }
})

// ============================================================================
// Data Loading
// ============================================================================
const { loadAllCountsForCampaign, loadFactionCountsBatch } = useFactionCounts()
const { downloadImage } = useImageDownload()

const factions = computed(() => entitiesStore.activeFactions)
const pending = computed(() => entitiesStore.factionsLoading)

onMounted(async () => {
  await entitiesStore.fetchFactions(activeCampaignId.value!)

  if (factions.value && factions.value.length > 0) {
    // Use batch endpoint - 1 request instead of N
    await loadAllCountsForCampaign(activeCampaignId.value!)
  }

  initializeFromQuery()
})

// ============================================================================
// Edit Dialog (self-contained)
// ============================================================================
const showEditDialog = ref(false)
const editingFactionId = ref<number | null>(null)
const editDialogInitialTab = ref<string | undefined>(undefined)

function openCreateDialog() {
  editingFactionId.value = null
  editDialogInitialTab.value = undefined
  showEditDialog.value = true
}

function editFaction(faction: Faction) {
  editingFactionId.value = faction.id
  editDialogInitialTab.value = undefined
  showEditDialog.value = true
}

function openFactionTab(faction: Faction, tab: string) {
  editingFactionId.value = faction.id
  editDialogInitialTab.value = tab
  showEditDialog.value = true
}

function openChaosGraph(faction: Faction) {
  router.push(`/chaos/${faction.id}`)
}

function editFactionAndCloseView(faction: Faction) {
  editFaction(faction)
  showViewDialog.value = false
}

function handleDialogClose(open: boolean) {
  showEditDialog.value = open
  if (!open) {
    editingFactionId.value = null
    editDialogInitialTab.value = undefined
  }
}

async function handleFactionSaved(faction: Faction) {
  // Store is already updated by FactionEditDialog
  // Reload counts via store
  await entitiesStore.loadFactionCounts(faction.id)

  // If searching, re-execute to update results
  if (searchQuery.value && searchQuery.value.trim().length > 0) {
    executeSearch(searchQuery.value)
  }
}

async function handleFactionCreated(faction: Faction) {
  // Store is already updated by FactionEditDialog
  await entitiesStore.loadFactionCounts(faction.id)

  // If searching, re-execute to update results
  if (searchQuery.value && searchQuery.value.trim().length > 0) {
    executeSearch(searchQuery.value)
  }

  // Highlight and scroll to the newly created faction
  highlightedId.value = faction.id
  await nextTick()
  setTimeout(() => {
    const element = document.getElementById(`faction-${faction.id}`)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    // Clear highlight after a few seconds
    setTimeout(() => {
      highlightedId.value = null
    }, 3000)
  }, 100)
}

// ============================================================================
// View Dialog
// ============================================================================
const showViewDialog = ref(false)
const viewingFaction = ref<Faction | null>(null)

function viewFaction(faction: Faction) {
  viewingFaction.value = faction
  showViewDialog.value = true
}

// ============================================================================
// Delete Dialog
// ============================================================================
const showDeleteDialog = ref(false)
const deletingFaction = ref<Faction | null>(null)
const deleting = ref(false)

async function archiveEntity(entity: Faction) {
  try {
    const archive = !entity.archived_at
    await entitiesStore.archiveEntity(entity.id, archive)
    snackbarStore.success($t(archive ? 'common.archiveSuccess' : 'common.unarchiveSuccess'))
  }
  catch (error) {
    console.error('Failed to archive entity:', error)
    snackbarStore.error($t('common.archiveError'))
  }
}

function deleteFaction(faction: Faction) {
  deletingFaction.value = faction
  showDeleteDialog.value = true
}

async function confirmDelete() {
  if (!deletingFaction.value) return

  deleting.value = true

  try {
    await entitiesStore.deleteFaction(deletingFaction.value.id)
    showDeleteDialog.value = false
    deletingFaction.value = null
  }
  catch (error) {
    console.error('Failed to delete faction:', error)
  }
  finally {
    deleting.value = false
  }
}

// ============================================================================
// Image Preview
// ============================================================================
const showImagePreview = ref(false)
const previewImageUrl = ref('')
const previewImageTitle = ref('')

function openImagePreview(imageUrl: string, title?: string) {
  previewImageUrl.value = imageUrl
  previewImageTitle.value = title || ''
  showImagePreview.value = true
}

// ============================================================================
// Group Preview
// ============================================================================
const showGroupPreview = ref(false)
const previewGroupId = ref<number | null>(null)

function openGroupPreview(groupId: number) {
  previewGroupId.value = groupId
  showGroupPreview.value = true
}

// ============================================================================
// Group Create (from context menu "Neue Gruppe")
// ============================================================================
const groupCreate = useGroupCreate()

async function handleGroupCreated() {
  if (activeCampaignId.value) {
    await loadAllCountsForCampaign(activeCampaignId.value)
  }
}
</script>

<style scoped>
/* Floating Action Button */
.fab-create {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 100;
}

/* Card move-out fade for folder moves. */
.card-grid-contents {
  display: contents;
}
.card-move-out-leave-active {
  transition: opacity 280ms ease, transform 280ms ease;
}
.card-move-out-leave-to {
  opacity: 0;
  transform: scale(0.85);
}
</style>
