<template>
  <v-card hover class="map-card" @click="$emit('open', map)">
    <v-img
      :src="uploadUrl(map.image_url, 'card')"
      height="200"
      cover
      class="bg-grey-darken-3"
    >
      <template #placeholder>
        <div class="d-flex align-center justify-center fill-height">
          <v-progress-circular indeterminate />
        </div>
      </template>
    </v-img>
    <div class="map-card-content">
      <v-card-title class="map-card-title">{{ map.name }}</v-card-title>
      <v-card-subtitle class="map-card-subtitle">
        {{ map.version_name || '&nbsp;' }}
      </v-card-subtitle>
      <v-card-text class="map-card-description">
        {{ map.description || '&nbsp;' }}
      </v-card-text>
    </div>
    <v-card-actions>
      <v-chip size="small" prepend-icon="mdi-map-marker">
        {{ map._markerCount || 0 }} {{ $t('maps.markers') }}
      </v-chip>
      <v-spacer />
      <SharedEntityMoveMenu
        :entity-id="map.id"
        :campaign-id="map.campaign_id"
        entity-type="map"
        :current-folder-id="map.folder_id ?? null"
        @moved="$emit('moved', map, $event.toFolderId, $event.folderName)"
        @move-error="$emit('move-error', $event)"
      />
      <v-btn icon="mdi-pencil" variant="text" size="small" @click.stop="$emit('edit', map)" />
      <v-btn icon="mdi-delete" variant="text" size="small" color="error" @click.stop="$emit('delete', map)" />
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import type { CampaignMap } from '~~/types/map'

defineProps<{ map: CampaignMap }>()

defineEmits<{
  'open': [map: CampaignMap]
  'edit': [map: CampaignMap]
  'delete': [map: CampaignMap]
  'moved': [map: CampaignMap, toFolderId: number | null, folderName: string | null]
  'move-error': [error: unknown]
}>()
</script>

<style scoped>
.map-card {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.map-card-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.map-card-title {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.map-card-subtitle {
  min-height: 20px;
}

.map-card-description {
  flex: 1;
  display: -webkit-box;
  line-clamp: 2;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 48px;
}
</style>
