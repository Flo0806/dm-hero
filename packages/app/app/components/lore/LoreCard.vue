<template>
  <v-card
    hover
    :variant="lore.archived_at ? 'outlined' : undefined"
    :class="['d-flex flex-column lore-card', { 'highlighted-card': isHighlighted }]"
    :style="{ height: '100%', cursor: 'pointer', opacity: lore.archived_at ? 0.6 : 1 }"
    @click="$emit('view', lore)"
    @contextmenu.prevent="quickLink.openContextMenu"
  >
    <!-- Pin Button (top right) -->
    <SharedPinButton
      :entity-id="lore.id"
      variant="icon"
      size="small"
      class="pin-button"
      @click.stop
    />

    <!-- Card Header with Image & Type -->
    <div class="d-flex align-start pa-4 pb-3">
      <!-- Avatar (clickable if image exists) -->
      <v-avatar
        :color="lore.image_url ? undefined : 'grey-lighten-2'"
        size="80"
        rounded="lg"
        class="mr-3 flex-shrink-0"
        :style="lore.image_url ? 'cursor: pointer;' : ''"
        @click.stop="lore.image_url ? openImagePreview() : null"
      >
        <v-img v-if="lore.image_url" :src="uploadUrl(lore.image_url, 'avatar')" cover />
        <v-icon v-else icon="mdi-book-open-variant" size="40" color="grey" />
      </v-avatar>

      <!-- Name & Metadata -->
      <div class="flex-grow-1" style="min-width: 0">
        <h3 class="text-headline-small mb-2" style="line-height: 1.2">
          {{ lore.name }}
          <v-chip v-if="lore.archived_at" size="x-small" color="warning" variant="tonal" class="ml-1">
            {{ $t('common.archived') }}
          </v-chip>
        </h3>

        <!-- Type Chip -->
        <div v-if="lore.metadata?.type" class="d-flex flex-wrap ga-1 mb-2">
          <v-chip
            :prepend-icon="getLoreTypeIcon(lore.metadata.type)"
            size="x-small"
            color="primary"
            variant="tonal"
          >
            {{ $t(`lore.types.${lore.metadata.type}`) }}
          </v-chip>
        </div>

        <!-- Date (for events) - always shown, takes same vertical space -->
        <div
          class="text-body-small text-medium-emphasis"
          :style="{ minHeight: lore.metadata?.type ? '20px' : '44px' }"
        >
          <template v-if="lore.metadata?.date">
            <v-icon icon="mdi-calendar" size="14" class="mr-1" />
            {{ lore.metadata.date }}
          </template>
        </div>
      </div>
    </div>

    <!-- Description (Fixed 3 lines) -->
    <v-card-text class="pt-0 pb-3" style="flex-grow: 0">
      <div class="lore-description">
        <p v-if="lore.description" class="text-body-medium text-medium-emphasis mb-0">
          <SharedMentionText :text="lore.description" plain />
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

      <!-- Count Badges (NPCs, Items, Factions, Documents, Images) -->
      <div class="d-flex flex-wrap" style="gap: 6px">
        <!-- NPCs Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-account"
              size="small"
              variant="outlined"
              :color="counts.npcs > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', lore, 'npcs')"
            >
              {{ counts.npcs }}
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
          <span>{{ $t('lore.badgeTooltips.npcs') }}</span>
        </v-tooltip>

        <!-- Items Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-sword"
              size="small"
              variant="outlined"
              :color="counts.items > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', lore, 'items')"
            >
              {{ counts.items }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-sword"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('lore.badgeTooltips.items') }}</span>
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
              @click.stop="$emit('open-tab', lore, 'factions')"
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
          <span>{{ $t('lore.badgeTooltips.factions') }}</span>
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
              @click.stop="$emit('open-tab', lore, 'locations')"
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
          <span>{{ $t('lore.badgeTooltips.locations') }}</span>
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
              @click.stop="$emit('open-tab', lore, 'players')"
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
          <span>{{ $t('lore.badgeTooltips.players') }}</span>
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
              @click.stop="$emit('open-tab', lore, 'documents')"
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
          <span>{{ $t('lore.badgeTooltips.documents') }}</span>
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
              @click.stop="$emit('open-tab', lore, 'images')"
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
          <span>{{ $t('lore.badgeTooltips.images') }}</span>
        </v-tooltip>
      </div>

      <!-- Tags Row -->
      <div class="mt-2">
        <SharedTagPinner :entity-id="lore.id" />
      </div>
    </v-card-text>

    <!-- Actions -->
    <v-divider />
    <v-card-actions class="px-4 entity-actions">
      <v-btn icon="mdi-eye" size="small" variant="text" @click.stop="$emit('view', lore)">
        <v-icon>mdi-eye</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.view') }}
        </v-tooltip>
      </v-btn>
      <GameTableShareButton type="lore" :entity-id="lore.id" :name="lore.name" />
      <v-btn icon="mdi-graph" size="small" variant="text" color="primary" @click.stop="$emit('chaos', lore)">
        <v-icon>mdi-graph</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('chaos.title') }}
        </v-tooltip>
      </v-btn>

      <v-btn
        icon="mdi-download"
        size="small"
        variant="text"
        :disabled="!lore.image_url"
        @click.stop="$emit('download', lore)"
      >
        <v-icon>mdi-download</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.download') }}
        </v-tooltip>
      </v-btn>
      <v-spacer />
      <SharedEntityMoveMenu
        v-if="campaignStore.activeCampaignIdNumber"
        :entity-id="lore.id"
        :campaign-id="campaignStore.activeCampaignIdNumber"
        entity-type="lore"
        :current-folder-id="lore.folder_id ?? null"
        @moved="onMoved"
        @move-error="onMoveError"
      />
      <v-btn icon="mdi-pencil" size="small" variant="text" @click.stop="$emit('edit', lore)">
        <v-icon>mdi-pencil</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.edit') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        :icon="lore.archived_at ? 'mdi-package-up' : 'mdi-archive-arrow-down'"
        size="small"
        variant="text"
        :color="lore.archived_at ? 'success' : 'warning'"
        @click.stop="$emit('archive', lore)"
      >
        <v-icon>{{ lore.archived_at ? 'mdi-package-up' : 'mdi-archive-arrow-down' }}</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ lore.archived_at ? $t('common.unarchive') : $t('common.archive') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        icon="mdi-delete"
        size="small"
        variant="text"
        color="error"
        @click.stop="$emit('delete', lore)"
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
    :image-url="`/uploads/${lore.image_url}`"
    :title="lore.name"
    :subtitle="previewSubtitle"
    :chips="previewChips"
    :download-file-name="lore.name"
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
import type { Lore, LoreCounts } from '../../../types/lore'
import ImagePreviewDialog from '~/components/shared/ImagePreviewDialog.vue'
import QuickLinkContextMenu from '~/components/shared/QuickLinkContextMenu.vue'
import QuickLinkEntitySelectDialog from '~/components/shared/QuickLinkEntitySelectDialog.vue'

interface Props {
  lore: Lore
  isHighlighted?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isHighlighted: false,
})

const emit = defineEmits<{
  'view': [lore: Lore]
  'edit': [lore: Lore]
  'download': [lore: Lore]
  'archive': [lore: Lore]
  'delete': [lore: Lore]
  'chaos': [lore: Lore]
  'open-group': [groupId: number]
  'create-group': [entityId: number]
  'linked': []
  'open-tab': [lore: Lore, tab: string]
  'moved': [lore: Lore, toFolderId: number | null, folderName: string | null]
  'move-error': [error: unknown]
}>()

const campaignStore = useCampaignStore()

function onMoved(payload: { toFolderId: number | null, folderName: string | null }) {
  emit('moved', props.lore, payload.toFolderId, payload.folderName)
}

function onMoveError(error: unknown) {
  emit('move-error', error)
}

const { t } = useI18n()
const { getCounts } = useLoreCounts()

// Get counts reactively from the composable (shared cache)
const counts = computed<LoreCounts | undefined>(() => getCounts(props.lore.id) || props.lore._counts)

// Quick Link - using composable for all state and handlers
const quickLink = useQuickLink({
  entityId: props.lore.id,
  entityName: props.lore.name,
  sourceType: 'Lore',
  groups: computed(() => counts.value?.groups),
  onLinked: () => emit('linked'),
  onCreateGroup: () => emit('create-group', props.lore.id),
})

// Image Preview State
const showImagePreview = ref(false)

function openImagePreview() {
  if (!props.lore.image_url) return
  showImagePreview.value = true
}

// Build chips for preview dialog
const previewChips = computed(() => {
  const chips = []

  if (props.lore.metadata?.type) {
    chips.push({
      text: t(`lore.types.${props.lore.metadata.type}`),
      icon: getLoreTypeIcon(props.lore.metadata.type),
      color: 'primary',
      variant: 'tonal' as const,
    })
  }

  return chips
})

// Build subtitle for preview dialog
const previewSubtitle = computed(() => {
  const parts = []
  if (props.lore.metadata?.type) {
    parts.push(t(`lore.types.${props.lore.metadata.type}`))
  }
  if (props.lore.metadata?.date) {
    parts.push(props.lore.metadata.date)
  }
  return parts.join(' • ')
})

// Icon helper for lore types
function getLoreTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    object: 'mdi-cube',
    plant: 'mdi-flower',
    place: 'mdi-map-marker',
    event: 'mdi-calendar-star',
    creature: 'mdi-dragon',
    concept: 'mdi-lightbulb',
    magic: 'mdi-wizard-hat',
    religion: 'mdi-church',
  }
  return icons[type] || 'mdi-book-open-variant'
}
</script>

<style scoped>
/* Action buttons pack tighter + wrap on narrow cards (keeps delete visible). */
.entity-actions {
  flex-wrap: wrap;
  gap: 2px;
}

.lore-card {
  transition: all 0.3s ease;
  position: relative;
}

.pin-button {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
}

.lore-description {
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
