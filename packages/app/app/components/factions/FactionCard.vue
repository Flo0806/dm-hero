<template>
  <v-card
    :id="`faction-${faction.id}`"
    hover
    :variant="faction.archived_at ? 'outlined' : undefined"
    :class="['d-flex flex-column faction-card', { 'highlighted-card': isHighlighted }]"
    :style="{ height: '100%', cursor: 'pointer', opacity: faction.archived_at ? 0.6 : 1 }"
    @click="$emit('view', faction)"
    @contextmenu.prevent="quickLink.openContextMenu"
  >
    <!-- Pin Button (top right) -->
    <SharedPinButton
      :entity-id="faction.id"
      variant="icon"
      size="small"
      class="pin-button"
      @click.stop
    />

    <!-- Card Header with Image & Type -->
    <div class="d-flex align-start pa-4 pb-3">
      <!-- Avatar (clickable if image exists) -->
      <v-avatar
        :color="faction.image_url ? undefined : 'grey-lighten-2'"
        size="80"
        rounded="lg"
        class="mr-3 flex-shrink-0"
        :style="faction.image_url ? 'cursor: pointer;' : ''"
        @click.stop="faction.image_url ? openImagePreview() : null"
      >
        <v-img v-if="faction.image_url" :src="uploadUrl(faction.image_url, 'avatar')" cover />
        <v-icon v-else icon="mdi-shield-account" size="40" color="grey" />
      </v-avatar>

      <!-- Name & Metadata -->
      <div class="flex-grow-1" style="min-width: 0">
        <h3 class="text-headline-small mb-2" style="line-height: 1.2">
          {{ faction.name }}
          <v-chip v-if="faction.archived_at" size="x-small" color="warning" variant="tonal" class="ml-1">
            {{ $t('common.archived') }}
          </v-chip>
        </h3>

        <!-- Type & Alignment Chips -->
        <div
          v-if="faction.metadata?.type || faction.metadata?.alignment"
          class="d-flex flex-wrap ga-1 mb-2"
        >
          <v-chip
            v-if="faction.metadata?.type"
            :prepend-icon="getFactionTypeIcon(faction.metadata.type)"
            size="x-small"
            color="primary"
            variant="tonal"
          >
            {{ $t(`factions.types.${faction.metadata.type}`) }}
          </v-chip>
          <v-chip
            v-if="faction.metadata?.alignment"
            :prepend-icon="getAlignmentIcon(faction.metadata.alignment)"
            :color="getAlignmentColor(faction.metadata.alignment)"
            size="x-small"
            variant="flat"
          >
            {{ $t(`factions.alignments.${faction.metadata.alignment}`) }}
          </v-chip>
        </div>

        <!-- Leader (always shown, takes same vertical space) -->
        <div
          class="text-body-small text-medium-emphasis"
          :style="{
            minHeight: faction.metadata?.type || faction.metadata?.alignment ? '20px' : '44px',
          }"
        >
          <span v-if="faction.leader_name">{{ $t('factions.leader') }}: {{ faction.leader_name }}</span>
        </div>
      </div>
    </div>

    <!-- Description (Fixed 3 lines) -->
    <v-card-text class="pt-0 pb-3" style="flex-grow: 0">
      <div class="faction-description">
        <p v-if="faction.description" class="text-body-medium text-medium-emphasis mb-0">
          {{ faction.description }}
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

      <!-- Count Badges (Members, Lore, Documents, Images) -->
      <div class="d-flex flex-wrap" style="gap: 6px">
        <!-- Members Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-account-group"
              size="small"
              variant="outlined"
              :color="counts.members > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', faction, 'members')"
            >
              {{ counts.members }}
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
          <span>{{ $t('factions.badgeTooltips.members') }}</span>
        </v-tooltip>

        <!-- Items Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-treasure-chest"
              size="small"
              variant="outlined"
              :color="counts.items > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', faction, 'items')"
            >
              {{ counts.items }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-treasure-chest"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('factions.badgeTooltips.items') }}</span>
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
              @click.stop="$emit('open-tab', faction, 'locations')"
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
          <span>{{ $t('factions.badgeTooltips.locations') }}</span>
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
              @click.stop="$emit('open-tab', faction, 'lore')"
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
          <span>{{ $t('factions.badgeTooltips.lore') }}</span>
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
              @click.stop="$emit('open-tab', faction, 'players')"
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
          <span>{{ $t('factions.badgeTooltips.players') }}</span>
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
              @click.stop="$emit('open-tab', faction, 'documents')"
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
          <span>{{ $t('factions.badgeTooltips.documents') }}</span>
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
              @click.stop="$emit('open-tab', faction, 'images')"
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
          <span>{{ $t('factions.badgeTooltips.images') }}</span>
        </v-tooltip>

        <!-- Relations Count Badge -->
        <v-tooltip location="top">
          <template #activator="{ props: tooltipProps }">
            <v-chip
              v-if="counts"
              v-bind="tooltipProps"
              prepend-icon="mdi-handshake"
              size="small"
              variant="outlined"
              :color="counts.relations > 0 ? 'primary' : undefined"
              class="clickable-chip"
              @click.stop="$emit('open-tab', faction, 'relations')"
            >
              {{ counts.relations }}
            </v-chip>
            <v-chip
              v-else
              v-bind="tooltipProps"
              prepend-icon="mdi-handshake"
              size="small"
              variant="outlined"
              disabled
            >
              <v-progress-circular indeterminate size="12" width="2" />
            </v-chip>
          </template>
          <span>{{ $t('factions.badgeTooltips.relations') }}</span>
        </v-tooltip>
      </div>

      <!-- Tags Row -->
      <div class="mt-2">
        <SharedTagPinner :entity-id="faction.id" />
      </div>
    </v-card-text>

    <!-- Actions -->
    <v-divider />
    <v-card-actions class="px-4 entity-actions">
      <v-btn icon="mdi-eye" size="small" variant="text" @click.stop="$emit('view', faction)">
        <v-icon>mdi-eye</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.view') }}
        </v-tooltip>
      </v-btn>
      <GameTableShareButton type="faction" :entity-id="faction.id" :name="faction.name" />
      <v-btn icon="mdi-graph" size="small" variant="text" color="primary" @click.stop="$emit('chaos', faction)">
        <v-icon>mdi-graph</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('chaos.title') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        icon="mdi-download"
        size="small"
        variant="text"
        :disabled="!faction.image_url"
        @click.stop="$emit('download', faction)"
      >
        <v-icon>mdi-download</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.download') }}
        </v-tooltip>
      </v-btn>
      <v-spacer />
      <SharedEntityMoveMenu
        v-if="campaignStore.activeCampaignIdNumber"
        :entity-id="faction.id"
        :campaign-id="campaignStore.activeCampaignIdNumber"
        entity-type="faction"
        :current-folder-id="faction.folder_id ?? null"
        @moved="onMoved"
        @move-error="onMoveError"
      />
      <v-btn icon="mdi-pencil" size="small" variant="text" @click.stop="$emit('edit', faction)">
        <v-icon>mdi-pencil</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ $t('common.edit') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        :icon="faction.archived_at ? 'mdi-package-up' : 'mdi-archive-arrow-down'"
        size="small"
        variant="text"
        :color="faction.archived_at ? 'success' : 'warning'"
        @click.stop="$emit('archive', faction)"
      >
        <v-icon>{{ faction.archived_at ? 'mdi-package-up' : 'mdi-archive-arrow-down' }}</v-icon>
        <v-tooltip activator="parent" location="bottom">
          {{ faction.archived_at ? $t('common.unarchive') : $t('common.archive') }}
        </v-tooltip>
      </v-btn>
      <v-btn
        icon="mdi-delete"
        size="small"
        variant="text"
        color="error"
        @click.stop="$emit('delete', faction)"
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
    :image-url="`/uploads/${faction.image_url}`"
    :title="faction.name"
    :subtitle="previewSubtitle"
    :chips="previewChips"
    :download-file-name="faction.name"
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
import ImagePreviewDialog from '~/components/shared/ImagePreviewDialog.vue'
import QuickLinkContextMenu from '~/components/shared/QuickLinkContextMenu.vue'
import QuickLinkEntitySelectDialog from '~/components/shared/QuickLinkEntitySelectDialog.vue'

import type { Faction, FactionCounts } from '../../../types/faction'

interface Props {
  faction: Faction
  isHighlighted?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  isHighlighted: false,
})

const emit = defineEmits<{
  'view': [faction: Faction]
  'edit': [faction: Faction]
  'download': [faction: Faction]
  'archive': [faction: Faction]
  'delete': [faction: Faction]
  'chaos': [faction: Faction]
  'open-group': [groupId: number]
  'create-group': [entityId: number]
  'linked': []
  'open-tab': [faction: Faction, tab: string]
  'moved': [faction: Faction, toFolderId: number | null, folderName: string | null]
  'move-error': [error: unknown]
}>()

const campaignStore = useCampaignStore()

function onMoved(payload: { toFolderId: number | null, folderName: string | null }) {
  emit('moved', props.faction, payload.toFolderId, payload.folderName)
}

function onMoveError(error: unknown) {
  emit('move-error', error)
}

const { getCounts } = useFactionCounts()
const { t } = useI18n()

// Get counts reactively from the composable
const counts = computed<FactionCounts | undefined>(() => getCounts(props.faction.id) || props.faction._counts)

// Quick Link - using composable for all state and handlers
const quickLink = useQuickLink({
  entityId: props.faction.id,
  entityName: props.faction.name,
  sourceType: 'Faction',
  groups: computed(() => counts.value?.groups),
  onLinked: () => emit('linked'),
  onCreateGroup: () => emit('create-group', props.faction.id),
})

// Image Preview State
const showImagePreview = ref(false)

function openImagePreview() {
  if (!props.faction.image_url) return
  showImagePreview.value = true
}

// Build chips for preview dialog
const previewChips = computed(() => {
  const chips = []

  if (props.faction.metadata?.type) {
    chips.push({
      text: t(`factions.types.${props.faction.metadata.type}`),
      icon: getFactionTypeIcon(props.faction.metadata.type),
      color: 'primary',
      variant: 'tonal' as const,
    })
  }

  if (props.faction.metadata?.alignment) {
    chips.push({
      text: t(`factions.alignments.${props.faction.metadata.alignment}`),
      icon: getAlignmentIcon(props.faction.metadata.alignment),
      color: getAlignmentColor(props.faction.metadata.alignment),
      variant: 'flat' as const,
    })
  }

  return chips
})

// Build subtitle for preview dialog
const previewSubtitle = computed(() => {
  const parts = []
  if (props.faction.leader_name) parts.push(`${t('factions.leader')}: ${props.faction.leader_name}`)
  // Removed size - not used in metadata anymore
  return parts.join(' • ')
})

// Icon helpers
function getFactionTypeIcon(type: string): string {
  const icons: Record<string, string> = {
    guild: 'mdi-hammer-wrench',
    government: 'mdi-bank',
    military: 'mdi-sword-cross',
    criminal: 'mdi-skull',
    religious: 'mdi-church',
    merchant: 'mdi-cart',
    arcane: 'mdi-wizard-hat',
    secret: 'mdi-eye-off',
    mercenary: 'mdi-sword',
    noble: 'mdi-crown',
  }
  return icons[type] || 'mdi-shield-account'
}

function getAlignmentIcon(alignment: string): string {
  const icons: Record<string, string> = {
    lawful_good: 'mdi-shield-check',
    neutral_good: 'mdi-heart',
    chaotic_good: 'mdi-hand-heart',
    lawful_neutral: 'mdi-scale-balance',
    true_neutral: 'mdi-minus-circle',
    chaotic_neutral: 'mdi-dice-multiple',
    lawful_evil: 'mdi-gavel',
    neutral_evil: 'mdi-skull',
    chaotic_evil: 'mdi-fire',
  }
  return icons[alignment] || 'mdi-help'
}

function getAlignmentColor(alignment: string): string {
  const colors: Record<string, string> = {
    lawful_good: 'blue',
    neutral_good: 'green',
    chaotic_good: 'cyan',
    lawful_neutral: 'grey',
    true_neutral: 'grey-darken-2',
    chaotic_neutral: 'orange',
    lawful_evil: 'red-darken-2',
    neutral_evil: 'red',
    chaotic_evil: 'red-darken-4',
  }
  return colors[alignment] || 'grey'
}
</script>

<style scoped>
/* Action buttons pack tighter + wrap on narrow cards (keeps delete visible). */
.entity-actions {
  flex-wrap: wrap;
  gap: 2px;
}

.faction-card {
  transition: all 0.3s ease;
  position: relative;
}

.pin-button {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
}

.faction-description {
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
