<template>
  <v-card
    hover
    :class="['d-flex flex-column npc-card', { 'highlighted-card': isHighlighted }]"
    :variant="npc.archived_at ? 'outlined' : undefined"
    :style="{ height: '100%', cursor: 'pointer', opacity: npc.archived_at ? 0.6 : 1 }"
    @click="$emit('view', npc)"
    @contextmenu.prevent="quickLink.openContextMenu"
  >
    <!-- Pin Button (top right) -->
    <SharedPinButton
      :entity-id="npc.id"
      variant="icon"
      size="small"
      class="pin-button"
      @click.stop
    />

    <!-- Card Header with Image & Status -->
    <div class="d-flex align-start pa-4 pb-3">
      <!-- Avatar (clickable if image exists) -->
      <v-avatar
        :color="npc.image_url ? undefined : 'grey-lighten-2'"
        size="80"
        rounded="lg"
        class="mr-3 flex-shrink-0"
        :style="npc.image_url ? 'cursor: pointer;' : ''"
        @click.stop="npc.image_url ? openImagePreview() : null"
      >
        <v-img v-if="npc.image_url" :src="uploadUrl(npc.image_url, 'avatar')" cover />
        <v-icon v-else icon="mdi-account" size="40" color="grey" />
      </v-avatar>

      <!-- Name & Metadata -->
      <div class="flex-grow-1" style="min-width: 0">
        <h3 class="text-headline-small mb-2" style="line-height: 1.2">
          {{ npc.name }}
          <v-chip v-if="npc.archived_at" size="x-small" color="warning" variant="tonal" class="ml-1">
            {{ $t('common.archived') }}
          </v-chip>
        </h3>

        <!-- Type & Status Chips -->
        <div v-if="toArray(npc.metadata?.type).length || npc.metadata?.status" class="d-flex flex-wrap ga-1 mb-2">
          <v-chip
            v-for="tp in toArray(npc.metadata?.type)"
            :key="tp"
            :prepend-icon="getNpcTypeIcon(tp)"
            size="x-small"
            color="primary"
            variant="tonal"
          >
            {{ $t(`npcs.types.${tp}`) }}
          </v-chip>
          <v-chip
            v-if="npc.metadata?.status"
            :prepend-icon="getNpcStatusIcon(npc.metadata.status)"
            :color="getNpcStatusColor(npc.metadata.status)"
            size="x-small"
            variant="flat"
          >
            {{ $t(`npcs.statuses.${npc.metadata.status}`) }}
          </v-chip>
        </div>

        <!-- Race & Class (always shown, takes same vertical space) -->
        <div
          class="text-body-small text-medium-emphasis"
          :style="{ minHeight: toArray(npc.metadata?.type).length || npc.metadata?.status ? '20px' : '44px' }"
        >
          <span v-if="npc.metadata?.race">{{ getRaceDisplayName(npc.metadata.race) }}</span>
          <span v-if="npc.metadata?.race && toArray(npc.metadata?.class).length"> • </span>
          <span v-if="toArray(npc.metadata?.class).length">{{ getClassesDisplay(npc.metadata?.class) }}</span>
        </div>
      </div>
    </div>

    <!-- Description (Fixed 3 lines) -->
    <v-card-text class="pt-0 pb-3" style="flex-grow: 0">
      <div class="npc-description">
        <p v-if="npc.description" class="text-body-medium text-medium-emphasis mb-0">
          <SharedMentionText :text="npc.description" plain />
        </p>
        <p v-else class="text-body-medium text-disabled mb-0 font-italic">
          {{ $t('common.noDescription') }}
        </p>
      </div>
    </v-card-text>

    <!-- Info Badges (Bottom) -->
    <v-card-text class="pt-0 pb-3" style="flex-grow: 0; margin-top: auto">
      <!-- Row 1: Metadata Badges (Location, Factions) - Fixed Height, No Wrap -->
      <div class="d-flex mb-2" style="gap: 6px; min-height: 28px; flex-wrap: nowrap; overflow: hidden">
        <!-- Location Badge -->
        <v-chip
          v-if="npc.metadata?.location"
          prepend-icon="mdi-map-marker"
          size="small"
          variant="outlined"
          color="primary"
          class="flex-shrink-0"
        >
          {{ npc.metadata.location }}
        </v-chip>

        <!-- Faction Badges (show first 2, then +X) -->
        <template v-if="counts?.factions?.length">
          <v-tooltip v-for="faction in visibleFactions" :key="faction.id" location="top">
            <template #activator="{ props: tooltipProps }">
              <v-chip
                v-bind="tooltipProps"
                prepend-icon="mdi-shield-account"
                size="small"
                variant="outlined"
                color="secondary"
                class="flex-shrink-0"
              >
                {{ faction.name }}
              </v-chip>
            </template>
            <span>{{ translateMembershipType(faction.relationType) }}</span>
          </v-tooltip>

          <!-- +X more indicator -->
          <v-tooltip v-if="hiddenFactionsCount > 0" location="top">
            <template #activator="{ props: tooltipProps }">
              <v-chip
                v-bind="tooltipProps"
                size="small"
                variant="tonal"
                color="secondary"
                class="flex-shrink-0"
              >
                +{{ hiddenFactionsCount }}
              </v-chip>
            </template>
            <span>{{ hiddenFactionNames }}</span>
          </v-tooltip>
        </template>
      </div>

      <!-- Row 2: Group Badges -->
      <div v-if="counts?.groups?.length" class="d-flex flex-wrap mb-2" style="gap: 6px">
        <v-chip
          v-for="group in counts.groups"
          :key="group.id"
          :prepend-icon="group.icon || 'mdi-folder-multiple'"
          :color="group.color || undefined"
          size="small"
          variant="tonal"
          @click.stop="$emit('open-group', group.id)"
        >
          {{ group.name }}
        </v-chip>
      </div>

      <!-- Row 2: Count Badges (Relations, Items, Documents, Images) -->
      <div class="d-flex flex-wrap" style="gap: 6px">
        <!-- Relations Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-account-group"
              size="small"
              variant="outlined"
              :color="counts.relations > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', npc, 'npcRelations')"
            >
              {{ counts.relations }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-account-group"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('npcs.badgeTooltips.relations') }}</span>
        </v-tooltip>

        <!-- Items Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-bag-personal"
              size="small"
              variant="outlined"
              :color="counts.items > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', npc, 'items')"
            >
              {{ counts.items }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-bag-personal"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('npcs.badgeTooltips.items') }}</span>
        </v-tooltip>

        <!-- Locations Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-map-marker"
              size="small"
              variant="outlined"
              :color="(counts.locations || 0) > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', npc, 'locations')"
            >
              {{ counts.locations || 0 }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-map-marker"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('npcs.badgeTooltips.locations') }}</span>
        </v-tooltip>

        <!-- Documents Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-file-document"
              size="small"
              variant="outlined"
              :color="counts.documents > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', npc, 'documents')"
            >
              {{ counts.documents }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-file-document"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('npcs.badgeTooltips.documents') }}</span>
        </v-tooltip>

        <!-- Images Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-image"
              size="small"
              variant="outlined"
              :color="counts.images > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', npc, 'details')"
            >
              {{ counts.images }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-image"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('npcs.badgeTooltips.images') }}</span>
        </v-tooltip>

        <!-- Lore Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-book-open-variant"
              size="small"
              variant="outlined"
              :color="(counts.lore || 0) > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', npc, 'lore')"
            >
              {{ counts.lore || 0 }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-book-open-variant"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('npcs.badgeTooltips.lore') }}</span>
        </v-tooltip>

        <!-- Memberships Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-shield-account"
              size="small"
              variant="outlined"
              :color="counts.memberships > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', npc, 'memberships')"
            >
              {{ counts.memberships }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-shield-account"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('npcs.badgeTooltips.memberships') }}</span>
        </v-tooltip>

        <!-- Players Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-account-star"
              size="small"
              variant="outlined"
              :color="(counts.players || 0) > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', npc, 'players')"
            >
              {{ counts.players || 0 }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-account-star"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('npcs.badgeTooltips.players') }}</span>
        </v-tooltip>
      </div>

      <!-- Tags Row -->
      <div class="mt-2">
        <SharedTagPinner :entity-id="npc.id" />
      </div>
    </v-card-text>

    <!-- Actions -->
    <v-divider />
    <v-card-actions class="px-4 npc-actions">
      <v-btn icon="mdi-eye" size="small" variant="text" @click.stop="$emit('view', npc)">
        <v-icon>mdi-eye</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.view') }}
        </v-tooltip>
      </v-btn>
      <GameTableShareButton type="npc" :entity-id="npc.id" :name="npc.name" />
      <v-btn icon size="small" variant="text" @click.stop="openChaosGraph">
        <v-icon>mdi-graph</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('chaos.title') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        icon="mdi-download"
        size="small"
        variant="text"
        :disabled="!npc.image_url"
        @click.stop="$emit('download', npc)"
      >
        <v-icon>mdi-download</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.download') }}
        </v-tooltip>
      </v-btn>

      <v-spacer />
      <SharedEntityMoveMenu
        v-if="campaignStore.activeCampaignIdNumber"
        :entity-id="npc.id"
        :campaign-id="campaignStore.activeCampaignIdNumber"
        entity-type="npc"
        :current-folder-id="npc.folder_id ?? null"
        @moved="onMoved"
        @move-error="onMoveError"
      />
      <v-btn icon="mdi-pencil" size="small" variant="text" @click.stop="$emit('edit', npc)">
        <v-icon>mdi-pencil</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.edit') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        :icon="npc.archived_at ? 'mdi-package-up' : 'mdi-archive-arrow-down'"
        size="small"
        variant="text"
        :color="npc.archived_at ? 'success' : 'warning'"
        @click.stop="$emit('archive', npc)"
      >
        <v-icon>{{ npc.archived_at ? 'mdi-package-up' : 'mdi-archive-arrow-down' }}</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ npc.archived_at ? $t('common.unarchive') : $t('common.archive') }}
        </v-tooltip>
      </v-btn>
      <v-btn icon="mdi-delete" size="small" variant="text" color="error" @click.stop="$emit('delete', npc)">
        <v-icon>mdi-delete</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.delete') }}
        </v-tooltip>
      </v-btn>
    </v-card-actions>
  </v-card>

  <!-- Image Preview Dialog -->
  <ImagePreviewDialog
    v-model="showImagePreview"
    :image-url="`/uploads/${npc.image_url}`"
    :title="npc.name"
    :subtitle="previewSubtitle"
    :chips="previewChips"
    :download-file-name="npc.name"
  />

  <!-- Quick Link Context Menu -->
  <QuickLinkContextMenu
    v-model="quickLink.showContextMenu.value"
    v-bind="quickLink.contextMenuProps.value"
    @select="quickLink.handleQuickLinkSelect"
    @added-to-group="quickLink.handleAddedToGroup"
    @create-group="quickLink.handleCreateGroup"
  />

  <!-- Quick Link Entity Select Dialog -->
  <QuickLinkEntitySelectDialog
    v-model="quickLink.showEntitySelectDialog.value"
    v-bind="quickLink.entitySelectDialogProps.value"
    @linked="quickLink.handleLinked"
  />
</template>

<script setup lang="ts">
import type { NPC } from '~~/types/npc'
import ImagePreviewDialog from '~/components/shared/ImagePreviewDialog.vue'
import QuickLinkContextMenu from '~/components/shared/QuickLinkContextMenu.vue'
import QuickLinkEntitySelectDialog from '~/components/shared/QuickLinkEntitySelectDialog.vue'
import { getNpcTypeIcon, getNpcStatusIcon, getNpcStatusColor } from '~/utils/npc-icons'
import { toArray } from '~/utils/array'

interface Props {
  npc: NPC
  isHighlighted?: boolean
  races?: Array<{ name: string, name_de?: string | null, name_en?: string | null }>
  classes?: Array<{ name: string, name_de?: string | null, name_en?: string | null }>
}

const props = withDefaults(defineProps<Props>(), {
  isHighlighted: false,
  races: () => [],
  classes: () => [],
})

const emit = defineEmits<{
  'view': [npc: NPC]
  'edit': [npc: NPC]
  'download': [npc: NPC]
  'archive': [npc: NPC]
  'delete': [npc: NPC]
  'open-group': [groupId: number]
  'create-group': [entityId: number]
  'linked': []
  'open-tab': [npc: NPC, tab: string]
  'moved': [npc: NPC, toFolderId: number | null, folderName: string | null]
  'move-error': [error: unknown]
}>()

const campaignStore = useCampaignStore()

const { locale, t, te } = useI18n()
const { getCounts } = useNpcCounts()
const router = useRouter()

// Navigate to Chaos Graph
function openChaosGraph() {
  router.push(`/chaos/${props.npc.id}`)
}

// Get counts reactively from the composable
const counts = computed(() => getCounts(props.npc.id) || props.npc._counts)

// Faction display helpers (max 2 visible)
const MAX_VISIBLE_FACTIONS = 2

const visibleFactions = computed(() => {
  return (counts.value?.factions || []).slice(0, MAX_VISIBLE_FACTIONS)
})

const hiddenFactionsCount = computed(() => {
  const total = counts.value?.factions?.length || 0
  return Math.max(0, total - MAX_VISIBLE_FACTIONS)
})

const hiddenFactionNames = computed(() => {
  const hidden = (counts.value?.factions || []).slice(MAX_VISIBLE_FACTIONS)
  return hidden.map(f => `${f.name} (${translateMembershipType(f.relationType)})`).join(', ')
})

function translateMembershipType(type: string): string {
  const key = `factions.membershipTypes.${type}`
  return te(key) ? t(key) : type
}

// Image Preview State
const showImagePreview = ref(false)

function openImagePreview() {
  if (!props.npc.image_url) return
  showImagePreview.value = true
}

// Quick Link - using composable for all state and handlers
const quickLink = useQuickLink({
  entityId: props.npc.id,
  entityName: props.npc.name,
  sourceType: 'NPC',
  groups: computed(() => counts.value?.groups),
  onLinked: () => emit('linked'),
  onCreateGroup: () => emit('create-group', props.npc.id),
})

// Build chips for preview dialog
const previewChips = computed(() => {
  const chips = []

  for (const tp of toArray(props.npc.metadata?.type)) {
    chips.push({
      text: t(`npcs.types.${tp}`),
      icon: getNpcTypeIcon(tp),
      color: 'primary',
      variant: 'tonal' as const,
    })
  }

  if (props.npc.metadata?.status) {
    chips.push({
      text: t(`npcs.statuses.${props.npc.metadata.status}`),
      icon: getNpcStatusIcon(props.npc.metadata.status),
      color: getNpcStatusColor(props.npc.metadata.status),
      variant: 'flat' as const,
    })
  }

  return chips
})

// Build subtitle for preview dialog (Race • Class)
const previewSubtitle = computed(() => {
  const parts = []
  if (props.npc.metadata?.race) parts.push(getRaceDisplayName(props.npc.metadata.race))
  if (toArray(props.npc.metadata?.class).length) parts.push(getClassesDisplay(props.npc.metadata?.class))
  return parts.join(' • ')
})

// Helper functions for display names
function getRaceDisplayName(raceName: string): string {
  const race = props.races.find(r => r.name === raceName)
  if (!race) return raceName

  if (race.name_de && race.name_en) {
    return locale.value === 'de' ? race.name_de : race.name_en
  }
  return race.name
}

function getClassDisplayName(className: string): string {
  const classData = props.classes.find(c => c.name === className)
  if (!classData) return className

  if (classData.name_de && classData.name_en) {
    return locale.value === 'de' ? classData.name_de : classData.name_en
  }
  return classData.name
}

function getClassesDisplay(val: string | string[] | undefined): string {
  if (!val) return ''
  const arr = Array.isArray(val) ? val : [val]
  return arr.map(c => getClassDisplayName(c)).join(', ')
}

// Icon helpers imported from ~/utils/npc-icons

function onMoved(payload: { toFolderId: number | null, folderName: string | null }) {
  emit('moved', props.npc, payload.toFolderId, payload.folderName)
}

function onMoveError(error: unknown) {
  emit('move-error', error)
}
</script>

<style scoped>
.npc-card {
  transition: all 0.3s ease;
  position: relative;
}

/* Let the action buttons pack tighter and wrap to a second row on narrow cards
   instead of overflowing (which used to clip the delete button on the right). */
.npc-actions {
  flex-wrap: wrap;
  gap: 2px;
}

.pin-button {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
}

.npc-description {
  display: -webkit-box;
  line-clamp: 3;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 60px;
}

.highlighted-card {
  animation: highlight-pulse 2s ease-in-out;
  box-shadow: 0 0 0 3px rgba(var(--v-theme-primary), 0.4) !important;
}

@keyframes highlight-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 0 rgba(var(--v-theme-primary), 0);
  }
  50% {
    box-shadow: 0 0 0 8px rgba(var(--v-theme-primary), 0.4);
  }
}

/* Clickable count badges with hover effect */
.clickable-chip {
  cursor: pointer;
  transition: transform 0.15s ease;
}

.clickable-chip:hover {
  transform: scale(1.1);
}
</style>
