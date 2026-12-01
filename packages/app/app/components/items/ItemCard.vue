<template>
  <v-card
    hover
    :variant="item.archived_at ? 'outlined' : undefined"
    :class="['d-flex flex-column item-card', { 'highlighted-card': isHighlighted }]"
    :style="{ height: '100%', cursor: 'pointer', opacity: item.archived_at ? 0.6 : 1 }"
    @click="$emit('view', item)"
    @contextmenu.prevent="quickLink.openContextMenu"
  >
    <!-- Pin Button (top right) -->
    <SharedPinButton
      :entity-id="item.id"
      variant="icon"
      size="small"
      class="pin-button"
      @click.stop
    />

    <!-- Card Header with Image & Rarity -->
    <div class="d-flex align-start pa-4 pb-3">
      <!-- Avatar (clickable if image exists) -->
      <v-avatar
        :color="item.image_url ? undefined : 'grey-lighten-2'"
        size="80"
        rounded="lg"
        class="mr-3 flex-shrink-0"
        :style="item.image_url ? 'cursor: pointer;' : ''"
        @click.stop="item.image_url ? openImagePreview() : null"
      >
        <v-img v-if="item.image_url" :src="uploadUrl(item.image_url, 'avatar')" cover />
        <v-icon v-else icon="mdi-sword" size="40" color="grey" />
      </v-avatar>

      <!-- Name & Metadata -->
      <div class="flex-grow-1" style="min-width: 0">
        <h3 class="text-headline-small mb-2" style="line-height: 1.2">
          {{ item.name }}
          <v-chip v-if="item.archived_at" size="x-small" color="warning" variant="tonal" class="ml-1">
            {{ $t('common.archived') }}
          </v-chip>
        </h3>

        <!-- Type & Rarity Chips -->
        <div v-if="item.metadata?.type || item.metadata?.rarity" class="d-flex flex-wrap ga-1 mb-2">
          <v-chip
            v-if="item.metadata?.type"
            :prepend-icon="getItemTypeIcon(item.metadata.type)"
            size="x-small"
            color="primary"
            variant="tonal"
          >
            {{ $t(`items.types.${item.metadata.type}`) }}
          </v-chip>
          <v-chip
            v-if="item.metadata?.rarity"
            :color="getRarityColor(item.metadata.rarity)"
            size="x-small"
            variant="flat"
          >
            {{ $t(`items.rarities.${item.metadata.rarity}`) }}
          </v-chip>
        </div>

        <!-- Value & Weight (always shown, takes same vertical space) -->
        <div
          class="text-body-small text-medium-emphasis"
          :style="{ minHeight: item.metadata?.type || item.metadata?.rarity ? '20px' : '44px' }"
        >
          <span v-if="item.metadata?.value">{{ item.metadata.value }}</span>
          <span v-if="item.metadata?.value && item.metadata?.weight"> • </span>
          <span v-if="item.metadata?.weight">{{ item.metadata.weight }}</span>
        </div>
      </div>
    </div>

    <!-- Description (Fixed 3 lines) -->
    <v-card-text class="pt-0 pb-3" style="flex-grow: 0">
      <div class="item-description">
        <p v-if="item.description" class="text-body-medium text-medium-emphasis mb-0">
          <SharedMentionText :text="item.description" plain />
        </p>
        <p v-else class="text-body-medium text-disabled mb-0 font-italic">
          {{ $t('common.noDescription') }}
        </p>
      </div>
    </v-card-text>

    <!-- Info Badges (Bottom) -->
    <v-card-text class="pt-0 pb-3" style="flex-grow: 0; margin-top: auto">
      <!-- Group Badges -->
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

      <!-- Count Badges (Owners, Locations, Documents, Images, Lore) -->
      <div class="d-flex flex-wrap" style="gap: 6px">
        <!-- Owners Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-account"
              size="small"
              variant="outlined"
              :color="counts.owners > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', item, 'npcs')"
            >
              {{ counts.owners }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-account"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('items.badgeTooltips.owners') }}</span>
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
              :color="counts.locations > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', item, 'locations')"
            >
              {{ counts.locations }}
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
          <span>{{ $t('items.badgeTooltips.locations') }}</span>
        </v-tooltip>

        <!-- Factions Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-shield-account"
              size="small"
              variant="outlined"
              :color="counts.factions > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', item, 'factions')"
            >
              {{ counts.factions }}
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
          <span>{{ $t('items.badgeTooltips.factions') }}</span>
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
              :color="counts.lore > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', item, 'lore')"
            >
              {{ counts.lore }}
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
          <span>{{ $t('items.badgeTooltips.lore') }}</span>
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
              :color="counts.players > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', item, 'players')"
            >
              {{ counts.players }}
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
          <span>{{ $t('items.badgeTooltips.players') }}</span>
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
              @click.stop="$emit('open-tab', item, 'documents')"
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
          <span>{{ $t('items.badgeTooltips.documents') }}</span>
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
              @click.stop="$emit('open-tab', item, 'images')"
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
          <span>{{ $t('items.badgeTooltips.images') }}</span>
        </v-tooltip>
      </div>

      <!-- Tags Row -->
      <div class="mt-2">
        <SharedTagPinner :entity-id="item.id" />
      </div>
    </v-card-text>

    <!-- Actions -->
    <v-divider />
    <v-card-actions class="px-4 entity-actions">
      <v-btn icon="mdi-eye" size="small" variant="text" @click.stop="$emit('view', item)">
        <v-icon>mdi-eye</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.view') }}
        </v-tooltip>
      </v-btn>
      <GameTableShareButton type="item" :entity-id="item.id" :name="item.name" />
      <v-btn icon="mdi-graph" size="small" variant="text" color="primary" @click.stop="$emit('chaos', item)">
        <v-icon>mdi-graph</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('chaos.title') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        icon="mdi-download"
        size="small"
        variant="text"
        :disabled="!item.image_url"
        @click.stop="$emit('download', item)"
      >
        <v-icon>mdi-download</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.download') }}
        </v-tooltip>
      </v-btn>
      <v-spacer />
      <SharedEntityMoveMenu
        v-if="campaignStore.activeCampaignIdNumber"
        :entity-id="item.id"
        :campaign-id="campaignStore.activeCampaignIdNumber"
        entity-type="item"
        :current-folder-id="item.folder_id ?? null"
        @moved="onMoved"
        @move-error="onMoveError"
      />
      <v-btn icon="mdi-pencil" size="small" variant="text" @click.stop="$emit('edit', item)">
        <v-icon>mdi-pencil</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.edit') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        :icon="item.archived_at ? 'mdi-package-up' : 'mdi-archive-arrow-down'"
        size="small"
        variant="text"
        :color="item.archived_at ? 'success' : 'warning'"
        @click.stop="$emit('archive', item)"
      >
        <v-icon>{{ item.archived_at ? 'mdi-package-up' : 'mdi-archive-arrow-down' }}</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ item.archived_at ? $t('common.unarchive') : $t('common.archive') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        icon="mdi-delete"
        size="small"
        variant="text"
        color="error"
        @click.stop="$emit('delete', item)"
      >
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
    :image-url="`/uploads/${item.image_url}`"
    :title="item.name"
    :subtitle="previewSubtitle"
    :chips="previewChips"
    :download-file-name="item.name"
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
import type { Item } from '~~/types/item'
import ImagePreviewDialog from '~/components/shared/ImagePreviewDialog.vue'
import QuickLinkContextMenu from '~/components/shared/QuickLinkContextMenu.vue'
import QuickLinkEntitySelectDialog from '~/components/shared/QuickLinkEntitySelectDialog.vue'

interface Props {
  item: Item
  isHighlighted?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isHighlighted: false,
})

const emit = defineEmits<{
  'view': [item: Item]
  'edit': [item: Item]
  'download': [item: Item]
  'archive': [item: Item]
  'delete': [item: Item]
  'chaos': [item: Item]
  'open-group': [groupId: number]
  'create-group': [entityId: number]
  'linked': []
  'open-tab': [item: Item, tab: string]
  'moved': [item: Item, toFolderId: number | null, folderName: string | null]
  'move-error': [error: unknown]
}>()

const campaignStore = useCampaignStore()

function onMoved(payload: { toFolderId: number | null, folderName: string | null }) {
  emit('moved', props.item, payload.toFolderId, payload.folderName)
}

function onMoveError(error: unknown) {
  emit('move-error', error)
}

const { getCounts } = useItemCounts()
const { getItemTypeIcon } = useEntityIcons()
const { t } = useI18n()

// Get counts reactively from the composable
const counts = computed(() => getCounts(props.item.id) || props.item._counts)

// Quick Link - using composable for all state and handlers
const quickLink = useQuickLink({
  entityId: props.item.id,
  entityName: props.item.name,
  sourceType: 'Item',
  groups: computed(() => counts.value?.groups),
  onLinked: () => emit('linked'),
  onCreateGroup: () => emit('create-group', props.item.id),
})

// Image Preview State
const showImagePreview = ref(false)

function openImagePreview() {
  if (!props.item.image_url) return
  showImagePreview.value = true
}

// Build chips for preview dialog
const previewChips = computed(() => {
  const chips = []

  if (props.item.metadata?.type) {
    chips.push({
      text: t(`items.types.${props.item.metadata.type}`),
      icon: getItemTypeIcon(props.item.metadata.type),
      color: 'primary',
      variant: 'tonal' as const,
    })
  }

  if (props.item.metadata?.rarity) {
    chips.push({
      text: t(`items.rarities.${props.item.metadata.rarity}`),
      color: getRarityColor(props.item.metadata.rarity),
      variant: 'flat' as const,
    })
  }

  return chips
})

// Build subtitle for preview dialog
const previewSubtitle = computed(() => {
  const parts = []
  if (props.item.metadata?.value) parts.push(props.item.metadata.value)
  if (props.item.metadata?.weight) parts.push(props.item.metadata.weight)
  return parts.join(' • ')
})

// Helper function for rarity colors
function getRarityColor(rarity: string) {
  const colors: Record<string, string> = {
    common: 'grey',
    uncommon: 'green',
    rare: 'blue',
    very_rare: 'purple',
    legendary: 'orange',
    artifact: 'red',
  }
  return colors[rarity] || 'grey'
}

// Icon helper now comes from useEntityIcons composable
</script>

<style scoped>
/* Action buttons pack tighter + wrap on narrow cards (keeps delete visible). */
.entity-actions {
  flex-wrap: wrap;
  gap: 2px;
}

.item-card {
  transition: all 0.3s ease;
  position: relative;
}

.pin-button {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
}

.item-description {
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
