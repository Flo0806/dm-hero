<template>
  <div class="maps-page">
    <!-- Map Selection View (no map selected) -->
    <v-container v-if="!selectedMap">
      <UiPageHeader :title="$t('maps.title')" :subtitle="$t('maps.subtitle')">
        <template #actions>
          <v-btn color="primary" prepend-icon="mdi-plus" size="large" @click="showUploadDialog = true">
            {{ $t('maps.upload') }}
          </v-btn>
        </template>
      </UiPageHeader>

      <!-- Folders -->
      <SharedFeatureTooltip
        v-if="activeCampaignId && !openedFolder"
        feature-key="map-folders-v1"
        :text="$t('featureTooltips.mapFolders')"
        location="bottom"
      >
        <SharedFolderRow
          :campaign-id="Number(activeCampaignId)"
          entity-type="map"
          @open="openedFolderId = $event.id"
          @folder-deleted="onFolderDeleted"
        />
      </SharedFeatureTooltip>

      <!-- Folder open view -->
      <SharedFolderOpenView v-if="openedFolder" :folder="openedFolder" @close="openedFolderId = null">
        <template #contents>
          <v-row v-if="mapsInOpenFolder.length > 0">
            <v-col v-for="map in mapsInOpenFolder" :key="map.id" cols="12" md="4">
              <MapsMapCard :map="map" @open="selectMap" @edit="editMap" @delete="deleteMap" @moved="onMapMoved" @move-error="onMapMoveError" />
            </v-col>
          </v-row>
          <div v-else class="text-center text-medium-emphasis py-6">
            {{ $t('folders.emptyContents') }}
          </div>
        </template>
        <template #pool>
          <div v-if="mapsWithoutFolder.length === 0" class="text-center text-medium-emphasis py-4">
            {{ $t('folders.emptyPool') }}
          </div>
          <v-row v-else>
            <v-col v-for="map in mapsWithoutFolder" :key="map.id" cols="12" sm="6" md="4" lg="3">
              <div class="d-flex align-center ga-1">
                <SharedCompactEntityCard
                  :entity="{ id: map.id, name: map.name, image_url: map.image_url, subtitle: map.version_name }"
                  fallback-icon="mdi-map"
                  class="flex-grow-1"
                  style="min-width: 0"
                  @open="selectMap(map)"
                />
                <v-btn
                  icon="mdi-folder-arrow-left-outline"
                  size="small"
                  variant="text"
                  color="primary"
                  :title="$t('folders.moveHere')"
                  @click="moveIntoOpenFolder(map)"
                />
              </div>
            </v-col>
          </v-row>
        </template>
      </SharedFolderOpenView>

      <!-- Maps List -->
      <v-row v-else-if="loading">
        <v-col v-for="i in 3" :key="i" cols="12" md="4">
          <v-skeleton-loader type="card" />
        </v-col>
      </v-row>

      <v-row v-else-if="mapsWithoutFolder.length > 0">
        <v-col v-for="map in mapsWithoutFolder" :key="map.id" cols="12" md="4">
          <MapsMapCard :map="map" @open="selectMap" @edit="editMap" @delete="deleteMap" @moved="onMapMoved" @move-error="onMapMoveError" />
        </v-col>
      </v-row>

      <v-empty-state
        v-else-if="maps.length === 0"
        icon="mdi-map"
        :title="$t('maps.noMaps')"
        :text="$t('maps.noMapsText')"
      >
        <template #actions>
          <v-btn color="primary" prepend-icon="mdi-plus" @click="showUploadDialog = true">
            {{ $t('maps.upload') }}
          </v-btn>
        </template>
      </v-empty-state>
    </v-container>

    <!-- Map Viewer (map selected) - Inline instead of dialog -->
    <div v-else class="map-viewer-container">
      <!-- Header Bar -->
      <div class="map-header">
        <v-btn icon="mdi-arrow-left" variant="text" @click="closeMap" />
        <h2 class="map-title">{{ selectedMap.name }}</h2>
        <v-chip v-if="selectedMap.version_name" size="small" class="ml-2">
          {{ selectedMap.version_name }}
        </v-chip>
        <v-spacer />
        <!-- Active mode indicator -->
        <v-chip
          v-if="addMode"
          color="primary"
          closable
          class="mr-2"
          :prepend-icon="addModeIcon"
          @click:close="addMode = null"
        >
          {{ addModeLabel }}
        </v-chip>

        <!-- Entity type filters -->
        <div v-if="availableEntityTypes.length > 0" class="filter-chips">
          <v-chip
            v-for="entityType in availableEntityTypes"
            :key="entityType"
            :prepend-icon="ENTITY_TYPE_ICONS[entityType] || 'mdi-help'"
            :variant="activeFilters.has(entityType) ? 'flat' : 'outlined'"
            :color="activeFilters.has(entityType) ? ENTITY_TYPE_COLORS[entityType] : undefined"
            size="small"
            class="mr-1"
            @click="toggleFilter(entityType)"
          >
            {{ $t(`nav.${entityType.toLowerCase()}s`) }}
          </v-chip>
        </div>

        <!-- Show to players (only with a running game) -->
        <GameTableShowMapButton :map-id="selectedMap.id" class="mr-1" />

        <!-- Fog of war -->
        <v-btn
          icon="mdi-weather-fog"
          :variant="fogMode ? 'flat' : 'text'"
          :color="fogMode ? 'primary' : undefined"
          :aria-label="$t('maps.fog.title')"
          @click="toggleFogMode"
        >
          <v-icon>mdi-weather-fog</v-icon>
          <v-tooltip activator="parent" location="bottom">{{ $t('maps.fog.title') }}</v-tooltip>
        </v-btn>

        <!-- Measure button -->
        <v-btn
          icon="mdi-ruler"
          :variant="measureMode ? 'flat' : 'text'"
          :color="measureMode ? 'primary' : undefined"
          @click="toggleMeasureMode"
        />

        <v-menu>
          <template #activator="{ props: menuProps }">
            <v-btn icon="mdi-plus" variant="text" v-bind="menuProps" />
          </template>
          <v-list density="compact">
            <v-list-item
              prepend-icon="mdi-map-marker-plus"
              :title="$t('maps.addMarker')"
              @click="startAddMarker"
            />
            <v-list-item
              prepend-icon="mdi-map-marker-radius"
              :title="$t('maps.addArea')"
              @click="startAddArea"
            />
            <v-list-item
              prepend-icon="mdi-weather-partly-cloudy"
              :title="$t('maps.addClimateArea')"
              @click="startAddClimate"
            />
          </v-list>
        </v-menu>
      </div>

      <!-- Map Content -->
      <div class="map-content">
        <ClientOnly>
          <MapsMapViewer
            ref="viewerRef"
            :map="selectedMap"
            :markers="filteredMarkers"
            :areas="selectedMapAreas"
            :climate-areas="selectedMapClimateAreas"
            :climate-weather="climateWeatherByZone"
            :measure-points="measurePoints"
            :fog="showFog && mapFog.ready.value ? mapFog.fog.value : null"
            :fog-tool="fogMode && mapFog.ready.value ? { mode: fogToolMode, radius: FOG_BRUSH_SIZES[fogBrush] } : null"
            :ping-enabled="shownToPlayers"
            @fog-stroke="mapFog.addStroke"
            @long-press="onLongPress"
            @map-right-click="onMapRightClick"
            @marker-click="onMarkerClick"
            @marker-right-click="onMarkerRightClick"
            @map-click="onMapClick"
            @marker-drag="onMarkerDrag"
            @marker-drag-into-area="onMarkerDragIntoArea"
            @marker-drag-out-of-area="onMarkerDragOutOfArea"
            @area-click="onAreaClick"
            @area-right-click="onAreaRightClick"
            @area-drag="onAreaDrag"
            @climate-area-right-click="onClimateAreaRightClick"
            @climate-area-drag="onClimateAreaDrag"
          />
        </ClientOnly>
        <MapsMapNoteDialog v-model:show="showNoteDialog" @send="sendNote" />
        <MapsMapFogToolbar
          v-if="fogMode"
          v-model:mode="fogToolMode"
          v-model:size="fogBrush"
          :can-undo="mapFog.canUndo.value"
          :disabled="!mapFog.ready.value"
          @undo="mapFog.undo"
          @reveal-all="mapFog.revealAll"
          @cover-all="mapFog.coverAll"
        />
        <!-- Help badges -->
        <div class="map-help-badges">
          <!-- Measure mode hints -->
          <template v-if="measureMode">
            <v-chip size="small" color="primary" prepend-icon="mdi-ruler">
              {{ $t('maps.measuring') }}
            </v-chip>
            <!-- Warning if no scale set -->
            <v-chip
              v-if="!selectedMap?.scale_value"
              size="small"
              color="warning"
              prepend-icon="mdi-alert"
              class="measure-warning"
            >
              {{ $t('maps.measureNoScale') }}
            </v-chip>
            <v-chip v-else-if="measurePoints.length > 0" size="small" color="secondary">
              {{ $t('maps.measureTotal', { distance: measuredDistance.toFixed(1), unit: selectedMap?.scale_unit || '?' }) }}
            </v-chip>
            <v-chip size="small" variant="tonal" prepend-icon="mdi-cursor-default-click">
              {{ $t('maps.measureClick') }}
            </v-chip>
            <v-chip size="small" variant="tonal" prepend-icon="mdi-keyboard-esc">
              {{ $t('maps.measureFinish') }}
            </v-chip>
          </template>
          <!-- Fog mode hint -->
          <v-chip v-else-if="fogMode" size="small" variant="tonal" prepend-icon="mdi-brush">
            {{ $t('maps.fog.hint') }}
          </v-chip>
          <!-- Area mode hint -->
          <v-chip
            v-else-if="addMode === 'area'"
            size="small"
            color="primary"
            prepend-icon="mdi-map-marker-radius"
          >
            {{ $t('maps.clickToPlaceArea') }}
          </v-chip>
          <!-- Default hints -->
          <template v-else>
            <v-chip size="small" variant="tonal" prepend-icon="mdi-cursor-default-click">
              {{ $t('maps.helpClick') }}
            </v-chip>
            <v-chip size="small" variant="tonal" prepend-icon="mdi-cursor-default-click-outline">
              {{ $t('maps.helpRightClick') }}
            </v-chip>
            <v-chip size="small" variant="tonal" prepend-icon="mdi-cursor-move">
              {{ $t('maps.helpDrag') }}
            </v-chip>
            <v-chip size="small" variant="tonal" prepend-icon="mdi-gesture-tap-hold">
              {{ $t('maps.helpDragArea') }}
            </v-chip>
            <template v-if="shownToPlayers">
              <v-chip size="small" variant="tonal" prepend-icon="mdi-target">
                {{ $t('maps.helpPing') }}
              </v-chip>
              <v-chip size="small" variant="tonal" prepend-icon="mdi-message-text-outline">
                {{ $t('maps.helpNote') }}
              </v-chip>
            </template>
          </template>
        </div>
      </div>
    </div>

    <!-- Upload Dialog -->
    <v-dialog v-model="showUploadDialog" max-width="500">
      <v-card>
        <v-card-title>{{ $t('maps.upload') }}</v-card-title>
        <v-card-text>
          <v-text-field
            v-model="uploadForm.name"
            :label="$t('maps.name')"
            variant="outlined"
            class="mb-3"
          />
          <v-textarea
            v-model="uploadForm.description"
            :label="$t('maps.descriptionOptional')"
            variant="outlined"
            rows="2"
            class="mb-3"
          />
          <v-text-field
            v-model="uploadForm.version_name"
            :label="$t('maps.versionNameOptional')"
            :placeholder="$t('maps.versionNamePlaceholder')"
            variant="outlined"
            class="mb-3"
          />
          <v-file-input
            v-model="uploadForm.file"
            :label="$t('maps.mapImage')"
            accept="image/*"
            variant="outlined"
            prepend-icon="mdi-map"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="showUploadDialog = false">{{ $t('maps.cancel') }}</v-btn>
          <v-btn
            color="primary"
            :loading="uploading"
            :disabled="!uploadForm.name || !uploadForm.file"
            @click="uploadMap"
          >
            {{ $t('maps.upload') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Edit Map Dialog -->
    <v-dialog v-model="showEditDialog" max-width="500">
      <v-card>
        <v-card-title>{{ $t('maps.edit') }}</v-card-title>
        <v-card-text>
          <v-text-field
            v-model="editForm.name"
            :label="$t('maps.name')"
            variant="outlined"
            class="mb-3"
          />
          <v-textarea
            v-model="editForm.description"
            :label="$t('maps.descriptionOptional')"
            variant="outlined"
            rows="2"
            class="mb-3"
          />
          <v-text-field
            v-model="editForm.version_name"
            :label="$t('maps.versionNameOptional')"
            :placeholder="$t('maps.versionNamePlaceholder')"
            variant="outlined"
            class="mb-3"
          />
          <v-divider class="my-4" />
          <div class="text-title-small mb-2">{{ $t('maps.scale') }}</div>
          <v-row dense>
            <v-col cols="6">
              <v-text-field
                v-model.number="editForm.scale_value"
                :label="$t('maps.scaleValue')"
                :placeholder="$t('maps.scaleValuePlaceholder')"
                variant="outlined"
                type="number"
                min="0"
                density="compact"
              />
            </v-col>
            <v-col cols="6">
              <v-select
                v-model="editForm.scale_unit"
                :label="$t('maps.scaleUnit')"
                :items="scaleUnitOptions"
                variant="outlined"
                density="compact"
                clearable
              />
            </v-col>
          </v-row>
          <div class="text-body-small text-medium-emphasis mb-3">
            {{ $t('maps.scaleHint') }}
          </div>

          <v-divider class="my-4" />
          <v-file-input
            v-model="editForm.newImage"
            :label="$t('maps.replaceImage')"
            accept="image/*"
            variant="outlined"
            prepend-icon="mdi-image-edit"
          />
          <v-alert
            v-if="editForm.newImage"
            type="warning"
            variant="tonal"
            density="compact"
            class="mt-2"
          >
            {{ $t('maps.replaceImageHint') }}
          </v-alert>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="showEditDialog = false">{{ $t('maps.cancel') }}</v-btn>
          <v-btn
            color="primary"
            :loading="saving"
            :disabled="!editForm.name"
            @click="saveMapEdit"
          >
            {{ $t('maps.save') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Add/Edit Marker Dialog -->
    <MapsMapMarkerEditDialog
      v-model:show="showAddMarkerDialog"
      :map-id="selectedMap?.id || 0"
      :marker="editingMarker"
      :position="markerPosition"
      @saved="onMarkerSaved"
      @deleted="onMarkerDeleted"
    />

    <!-- Add/Edit Area Dialog -->
    <MapsMapAreaEditDialog
      v-model:show="showAddAreaDialog"
      :map-id="selectedMap?.id || 0"
      :area="editingArea"
      :position="areaPosition"
      @saved="onAreaSaved"
      @deleted="onAreaDeleted"
    />

    <!-- Pick a climate zone to paint at the clicked spot -->
    <v-dialog v-model="showAddClimateDialog" max-width="420">
      <v-card>
        <v-card-title>{{ $t('maps.addClimateArea') }}</v-card-title>
        <v-card-text>
          <div v-if="climateZoneOptions.length === 0" class="text-medium-emphasis">
            {{ $t('maps.noClimateZones') }}
          </div>
          <v-list v-else density="compact">
            <v-list-item
              v-for="zone in climateZoneOptions"
              :key="zone.id"
              :prepend-icon="zone.icon || 'mdi-earth'"
              :title="zone.name"
              @click="createClimateArea(zone.id)"
            >
              <template #prepend>
                <v-avatar :color="zone.color || 'primary'" size="20" class="mr-3" />
              </template>
            </v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="showAddClimateDialog = false">{{ $t('common.cancel') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Resize / delete a climate circle (right-click) -->
    <v-dialog v-model="showEditClimateDialog" max-width="420">
      <v-card v-if="editingClimateArea">
        <v-card-title class="d-flex align-center ga-2">
          <v-avatar :color="editingClimateArea.zone_color || 'primary'" size="20" />
          {{ editingClimateArea.zone_name }}
        </v-card-title>
        <v-card-text>
          <div class="text-body-small text-medium-emphasis mb-1">{{ $t('maps.radius') }}</div>
          <v-slider
            v-model="climateAreaRadius"
            :min="2"
            :max="50"
            :step="1"
            thumb-label
            color="primary"
            hide-details
          />
        </v-card-text>
        <v-card-actions>
          <v-btn color="error" variant="text" prepend-icon="mdi-delete" @click="deleteClimateArea">
            {{ $t('common.delete') }}
          </v-btn>
          <v-spacer />
          <v-btn variant="text" @click="showEditClimateDialog = false">{{ $t('common.cancel') }}</v-btn>
          <v-btn color="primary" variant="flat" @click="saveClimateAreaRadius">{{ $t('common.save') }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Confirmation -->
    <UiDeleteConfirmDialog
      v-model="showDeleteDialog"
      :title="$t('maps.delete')"
      :message="$t('maps.deleteConfirm', { name: deletingMap?.name })"
      :loading="deleting"
      @confirm="confirmDelete"
    />

    <!-- Entity Preview Dialog -->
    <SharedEntityPreviewDialog
      v-model="showEntityPreview"
      :entity-type="previewEntityType"
      :entity-id="previewEntityId"
    />

    <!-- Location Assignment Dialog (when marker dragged into area) -->
    <v-dialog v-model="showLocationAssignDialog" max-width="450">
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon start color="primary">mdi-map-marker-check</v-icon>
          {{ $t('maps.assignLocation') }}
        </v-card-title>
        <v-card-text>
          <p>{{ $t('maps.assignLocationQuestion', {
            entity: pendingLocationAssign?.marker?.entity_name,
            location: pendingLocationAssign?.area?.location_name,
          }) }}</p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="cancelLocationAssign">
            {{ $t('common.no') }}
          </v-btn>
          <v-btn color="primary" :loading="assigningLocation" @click="confirmLocationAssign">
            {{ $t('common.yes') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Location Removal Dialog (when marker dragged out of area) -->
    <v-dialog v-model="showLocationRemoveDialog" max-width="450">
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon start color="warning">mdi-map-marker-off</v-icon>
          {{ $t('maps.removeLocation') }}
        </v-card-title>
        <v-card-text>
          <p>{{ $t('maps.removeLocationQuestion', {
            entity: pendingLocationRemove?.marker?.entity_name,
            location: pendingLocationRemove?.previousArea?.location_name,
          }) }}</p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="cancelLocationRemove">
            {{ $t('common.no') }}
          </v-btn>
          <v-btn color="warning" :loading="removingLocation" @click="confirmLocationRemove">
            {{ $t('common.yes') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Area Move/Resize Conflict Dialog (when markers fall outside area) -->
    <v-dialog v-model="showAreaConflictDialog" max-width="500" persistent>
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon start color="warning">mdi-alert-circle</v-icon>
          {{ $t('maps.areaConflict') }}
        </v-card-title>
        <v-card-text>
          <p class="mb-4">
            {{ $t('maps.areaConflictMessage', {
              count: affectedMarkers.length,
              location: pendingAreaChange?.area?.location_name,
            }) }}
          </p>

          <!-- List of affected markers -->
          <v-list v-if="affectedMarkers.length > 0" density="compact" class="mb-4">
            <v-list-item v-for="marker in affectedMarkers" :key="marker.id">
              <template #prepend>
                <v-icon :color="getEntityColor(marker.entity_type)">
                  {{ getEntityIcon(marker.entity_type) }}
                </v-icon>
              </template>
              <v-list-item-title>{{ marker.entity_name }}</v-list-item-title>
            </v-list-item>
          </v-list>

          <v-radio-group v-model="areaConflictAction" hide-details>
            <v-radio value="move" :label="$t('maps.areaConflictMove')" />
            <v-radio value="keep" :label="$t('maps.areaConflictKeep')" />
            <v-radio value="remove" :label="$t('maps.areaConflictRemove')" />
          </v-radio-group>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="cancelAreaChange">
            {{ $t('common.cancel') }}
          </v-btn>
          <v-btn color="primary" :loading="applyingAreaChange" @click="confirmAreaChange">
            {{ $t('common.confirm') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<script setup lang="ts">
import type { CampaignMap, MapMarker, MapArea, MapClimateArea } from '~~/types/map'
import { ENTITY_TYPE_ICONS, ENTITY_TYPE_COLORS } from '~~/types/map'
import type { EntityPreviewType } from '~/components/shared/EntityPreviewDialog.vue'
import { useSnackbarStore } from '~/stores/snackbar'
import { FOG_BRUSH_SIZES, NOTE_MS, PING_MS, pingColor, type FogBrushSize, type FogMode } from '~~/types/fog'

const { t } = useI18n()
const snackbarStore = useSnackbarStore()
const campaignStore = useCampaignStore()
const activeCampaignId = computed(() => campaignStore.activeCampaignId)

// State
const maps = ref<CampaignMap[]>([])
const loading = ref(false)
const uploading = ref(false)
const deleting = ref(false)

const showUploadDialog = ref(false)
const showEditDialog = ref(false)
const showAddMarkerDialog = ref(false)
const showAddAreaDialog = ref(false)
const showAddClimateDialog = ref(false)
const showEditClimateDialog = ref(false)
const editingClimateArea = ref<MapClimateArea | null>(null)
const climateAreaRadius = ref(8)
const showDeleteDialog = ref(false)
const showEntityPreview = ref(false)

// Climate-area placement: clicked position + the campaign's zones to pick from.
const climatePosition = ref<{ x: number, y: number } | null>(null)
interface ClimateZoneOption { id: number, name: string, color: string | null, icon: string | null }
const climateZoneOptions = ref<ClimateZoneOption[]>([])

async function loadClimateZoneOptions() {
  if (!activeCampaignId.value) return
  try {
    climateZoneOptions.value = await $fetch<ClimateZoneOption[]>(
      `/api/campaigns/${activeCampaignId.value}/climate-zones`,
    )
  }
  catch (error) {
    console.error('Failed to load climate zones:', error)
  }
}

// Current in-game day's weather per zone — fed into the map tooltips so a zone
// circle shows "name · 38° Sunny" on hover. zoneId → { weather_type, temperature }.
const climateWeatherByZone = ref<Record<number, { weather_type: string, temperature: number | null }>>({})

async function loadClimateWeather() {
  if (!activeCampaignId.value) {
    climateWeatherByZone.value = {}
    return
  }
  try {
    // The config endpoint nests the row under `config`.
    const configResp = await $fetch<{ config: { current_year: number, current_month: number, current_day: number } }>(
      '/api/calendar/config',
      { query: { campaignId: activeCampaignId.value } },
    )
    const cfg = configResp.config
    const rows = await $fetch<Array<{ zone_id: number | null, day: number, weather_type: string, temperature: number | null }>>(
      '/api/calendar/weather',
      {
        query: {
          campaignId: activeCampaignId.value,
          year: cfg.current_year,
          month: cfg.current_month,
          allZones: 'true',
        },
      },
    )
    const map: Record<number, { weather_type: string, temperature: number | null }> = {}
    for (const r of rows) {
      if (r.zone_id != null && r.day === cfg.current_day) {
        map[r.zone_id] = { weather_type: r.weather_type, temperature: r.temperature }
      }
    }
    climateWeatherByZone.value = map
  }
  catch (error) {
    console.error('Failed to load climate weather:', error)
  }
}

// Mode for what happens on map click
type AddMode = 'marker' | 'area' | 'climate' | null
const addMode = ref<AddMode>(null)

const selectedMap = ref<CampaignMap | null>(null)
const selectedMapMarkers = ref<MapMarker[]>([])
const selectedMapAreas = ref<MapArea[]>([])
const selectedMapClimateAreas = ref<MapClimateArea[]>([])
const deletingMap = ref<CampaignMap | null>(null)

// Entity type filter
const activeFilters = ref<Set<string>>(new Set())

// Available entity types based on current markers
const availableEntityTypes = computed(() => {
  const types = new Set<string>()
  for (const marker of selectedMapMarkers.value) {
    if (marker.entity_type) {
      types.add(marker.entity_type)
    }
  }
  return Array.from(types).sort()
})

// Filtered markers based on active filters
const filteredMarkers = computed(() => {
  if (activeFilters.value.size === 0) {
    return selectedMapMarkers.value
  }
  return selectedMapMarkers.value.filter(
    marker => marker.entity_type && activeFilters.value.has(marker.entity_type),
  )
})

// Toggle filter for an entity type
function toggleFilter(entityType: string) {
  if (activeFilters.value.has(entityType)) {
    activeFilters.value.delete(entityType)
  }
  else {
    activeFilters.value.add(entityType)
  }
  // Trigger reactivity
  activeFilters.value = new Set(activeFilters.value)
}

const uploadForm = ref({
  name: '',
  description: '',
  version_name: '',
  file: null as File | null,
})

const editForm = ref({
  name: '',
  description: '',
  version_name: '',
  scale_value: null as number | null,
  scale_unit: null as string | null,
  newImage: null as File | null,
})

// Scale unit options for measurement
const scaleUnitOptions = [
  { value: 'km', title: 'Kilometer (km)' },
  { value: 'miles', title: 'Miles' },
  { value: 'm', title: 'Meter (m)' },
  { value: 'ft', title: 'Feet (ft)' },
  { value: 'leagues', title: 'Leagues' },
]
const editingMap = ref<CampaignMap | null>(null)
const saving = ref(false)

// Measurement tool state
const measureMode = ref(false)
const measurePoints = ref<{ x: number, y: number }[]>([])

// Calculate total measured distance
const measuredDistance = computed(() => {
  if (measurePoints.value.length < 2 || !selectedMap.value?.scale_value) {
    return 0
  }

  let totalDistance = 0
  for (let i = 1; i < measurePoints.value.length; i++) {
    const p1 = measurePoints.value[i - 1]!
    const p2 = measurePoints.value[i]!
    // Calculate distance in percentage units, then convert to map scale
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    const distPercent = Math.sqrt(dx * dx + dy * dy)
    // Scale: 100% width = scale_value units
    totalDistance += (distPercent / 100) * selectedMap.value.scale_value
  }

  return totalDistance
})

function toggleMeasureMode() {
  measureMode.value = !measureMode.value
  if (!measureMode.value) {
    // Clear measurement when exiting
    measurePoints.value = []
  }
  else {
    // Disable other modes
    addMode.value = null
    fogMode.value = false
  }
}

// Fog of war: painted per map, visible while painting or while players see the map
const gameTableStore = useGameTableStore()
const mapFog = useMapFog()
const fogMode = ref(false)
const fogToolMode = ref<FogMode>('reveal')
const fogBrush = ref<FogBrushSize>('medium')
const shownToPlayers = computed(() => !!selectedMap.value && gameTableStore.table?.shown_map_id === selectedMap.value.id)
const showFog = computed(() => fogMode.value || shownToPlayers.value)

// Pings: long press on a shown map - everyone at the table sees it pulse
const viewerRef = ref<{ ping: (x: number, y: number, label: string, color: string, durationMs?: number) => void } | null>(null)

function onLongPress(position: { x: number, y: number }) {
  if (!selectedMap.value || !shownToPlayers.value) return
  viewerRef.value?.ping(position.x, position.y, t('gameTable.map.you'), pingColor('dm'), PING_MS)
  gameTableStore.ping(selectedMap.value.id, position.x, position.y)
    .catch(error => console.error('[GameTable] Ping failed:', error))
}

// Notes: right-click on the shown map - a short text that pulses for a few seconds
const showNoteDialog = ref(false)
const notePosition = ref<{ x: number, y: number } | null>(null)

function onMapRightClick(position: { x: number, y: number }) {
  if (!shownToPlayers.value) return
  notePosition.value = position
  showNoteDialog.value = true
}

function sendNote(text: string) {
  if (!selectedMap.value || !notePosition.value) return
  const { x, y } = notePosition.value
  viewerRef.value?.ping(x, y, text, pingColor('dm'), NOTE_MS)
  gameTableStore.ping(selectedMap.value.id, x, y, text)
    .catch(error => console.error('[GameTable] Note failed:', error))
}

useTablePings(() => gameTableStore.table?.id, (ping) => {
  if (ping.mapId !== selectedMap.value?.id) return
  viewerRef.value?.ping(ping.x, ping.y, ping.name, pingColor(ping.from), PING_MS)
})

// Fog never fails silently: big / full / not saved -> tell the DM
watch(() => mapFog.size.value, (size, previous) => {
  if (size === previous) return
  if (size === 'big') snackbarStore.warning(t('maps.fog.big'))
  else if (size === 'full') snackbarStore.error(t('maps.fog.full'))
})
watch(() => mapFog.saveFailed.value, (failed) => {
  if (failed) snackbarStore.error(t('maps.fog.saveFailed'))
})

function toggleFogMode() {
  fogMode.value = !fogMode.value
  if (fogMode.value) {
    addMode.value = null
    measureMode.value = false
    measurePoints.value = []
  }
}

function addMeasurePoint(x: number, y: number) {
  measurePoints.value.push({ x, y })
}

function clearMeasurement() {
  measurePoints.value = []
}

const editingMarker = ref<MapMarker | null>(null)
const markerPosition = ref<{ x: number, y: number } | null>(null)

const editingArea = ref<MapArea | null>(null)
const areaPosition = ref<{ x: number, y: number } | null>(null)

// Entity preview state
const previewEntityType = ref<EntityPreviewType>('npc')
const previewEntityId = ref<number | null>(null)

// Location assignment dialog state (when marker dragged into area)
const showLocationAssignDialog = ref(false)
const assigningLocation = ref(false)
const pendingLocationAssign = ref<{
  marker: MapMarker
  area: MapArea
  x: number
  y: number
} | null>(null)

// Location removal dialog state (when marker dragged out of area)
const showLocationRemoveDialog = ref(false)
const removingLocation = ref(false)
const pendingLocationRemove = ref<{
  marker: MapMarker
  previousArea: MapArea
  x: number
  y: number
} | null>(null)

// Area move/resize conflict dialog state
const showAreaConflictDialog = ref(false)
const applyingAreaChange = ref(false)
const areaConflictAction = ref<'move' | 'keep' | 'remove'>('move')
const affectedMarkers = ref<MapMarker[]>([])
const pendingAreaChange = ref<{
  area: MapArea
  type: 'drag' | 'resize'
  newX?: number
  newY?: number
  newRadius?: number
  oldX: number
  oldY: number
  oldRadius: number
} | null>(null)

// ---------------------------------------------------------------------------
// Folders: a map in a folder shows inside the folder, not on the page
// ---------------------------------------------------------------------------
const foldersStore = useFoldersStore()
const openedFolderId = ref<number | null>(null)

const openedFolder = computed(() => {
  if (openedFolderId.value === null || !activeCampaignId.value) return null
  return foldersStore.folders(Number(activeCampaignId.value), 'map').find(f => f.id === openedFolderId.value) ?? null
})
const mapsInOpenFolder = computed(() => maps.value.filter(m => m.folder_id === openedFolderId.value))
// Also maps whose folder is not among the loaded ones (folder list failed to
// load, folder gone): they must stay reachable.
const foldersLoaded = ref(false)
const mapsWithoutFolder = computed(() => {
  if (!foldersLoaded.value) return maps.value.filter(m => !m.folder_id)
  const known = new Set(foldersStore.folders(Number(activeCampaignId.value), 'map').map(f => f.id))
  return maps.value.filter(m => !m.folder_id || !known.has(m.folder_id))
})

function onMapMoved(map: CampaignMap, toFolderId: number | null, folderName: string | null) {
  map.folder_id = toFolderId
  snackbarStore.success(toFolderId === null
    ? t('folders.movedOut', { name: map.name })
    : t('folders.movedInto', { name: map.name, folder: folderName ?? '' }))
}

function onMapMoveError(error: unknown) {
  console.error('Failed to move map:', error)
  snackbarStore.error(t('folders.moveError'))
}

async function moveIntoOpenFolder(map: CampaignMap) {
  const target = openedFolder.value
  if (!target || !activeCampaignId.value) return
  try {
    await foldersStore.moveEntity(Number(activeCampaignId.value), 'map', map.id, map.folder_id ?? null, target.id)
    onMapMoved(map, target.id, target.name)
  }
  catch (error) {
    onMapMoveError(error)
  }
}

// The server put the maps of a deleted folder back on the page
function onFolderDeleted(folderId: number) {
  for (const map of maps.value) {
    if (map.folder_id === folderId) map.folder_id = null
  }
}

// Load maps
async function loadMaps() {
  if (!activeCampaignId.value) return

  loading.value = true
  try {
    // Folders along with the maps, fresh: their counts change with every map
    // that is added or deleted
    const [list] = await Promise.all([
      $fetch<CampaignMap[]>('/api/maps', { query: { campaignId: activeCampaignId.value } }),
      foldersStore.load(Number(activeCampaignId.value), 'map', true),
    ])
    maps.value = list
    foldersLoaded.value = true
  }
  catch (error) {
    console.error('Failed to load maps:', error)
  }
  finally {
    loading.value = false
  }
}

// Select map and load details
async function selectMap(map: CampaignMap) {
  selectedMap.value = map
  addMode.value = 'marker' // Default mode when opening map
  fogMode.value = false
  mapFog.load(map.id).catch(error => console.error('Failed to load fog:', error))

  try {
    const details = await $fetch<CampaignMap & { markers: MapMarker[], areas: MapArea[], climateAreas: MapClimateArea[] }>(`/api/maps/${map.id}`)
    selectedMap.value = details
    selectedMapMarkers.value = details.markers || []
    selectedMapAreas.value = details.areas || []
    selectedMapClimateAreas.value = details.climateAreas || []
    await loadClimateZoneOptions()
    await loadClimateWeather()
  }
  catch (error) {
    console.error('Failed to load map details:', error)
  }
}

// Close map and go back to selection
function closeMap() {
  selectedMap.value = null
  selectedMapMarkers.value = []
  selectedMapAreas.value = []
  selectedMapClimateAreas.value = []
  addMode.value = null
  measureMode.value = false
  measurePoints.value = []
  fogMode.value = false
  mapFog.close()
}

// Reload just the climate areas for the current map.
async function reloadClimateAreas() {
  if (!selectedMap.value) return
  try {
    const details = await $fetch<{ climateAreas: MapClimateArea[] }>(`/api/maps/${selectedMap.value.id}`)
    selectedMapClimateAreas.value = details.climateAreas || []
  }
  catch (error) {
    console.error('Failed to reload climate areas:', error)
  }
}

// Upload new map
async function uploadMap() {
  if (!activeCampaignId.value || !uploadForm.value.file) return

  uploading.value = true
  try {
    // First create the map with a placeholder image
    const map = await $fetch<CampaignMap>('/api/maps', {
      method: 'POST',
      body: {
        campaignId: activeCampaignId.value,
        name: uploadForm.value.name,
        description: uploadForm.value.description || null,
        version_name: uploadForm.value.version_name || null,
        image_url: 'placeholder', // Will be updated after upload
      },
    })

    // Then upload the image
    if (!uploadForm.value.file) return
    const formData = new FormData()
    formData.append('image', uploadForm.value.file)

    await $fetch(`/api/maps/${map.id}/upload-image`, {
      method: 'POST',
      body: formData,
    })

    // Uploaded from inside a folder: that is where the map belongs
    if (openedFolderId.value !== null) {
      await $fetch(`/api/maps/${map.id}/folder`, { method: 'PATCH', body: { folder_id: openedFolderId.value } })
    }

    // Reload maps
    await loadMaps()

    // Reset form and close upload dialog
    uploadForm.value = { name: '', description: '', version_name: '', file: null as File | null }
    showUploadDialog.value = false

    // Open the newly created map directly
    await selectMap(map)
  }
  catch (error: unknown) {
    console.error('Failed to upload map:', error)
    // Show translated error message
    const errorMessage = (error as { statusMessage?: string })?.statusMessage
    if (errorMessage === 'INVALID_FILE_TYPE') {
      snackbarStore.error(t('maps.errors.invalidFileType'))
    }
    else if (errorMessage === 'FILE_TOO_LARGE') {
      snackbarStore.error(t('maps.errors.fileTooLarge'))
    }
    else {
      snackbarStore.error(t('maps.errors.uploadFailed'))
    }
  }
  finally {
    uploading.value = false
  }
}

function onMarkerClick(marker: MapMarker) {
  // Open entity preview dialog
  if (marker.entity_type && marker.entity_id) {
    previewEntityType.value = marker.entity_type.toLowerCase() as EntityPreviewType
    previewEntityId.value = marker.entity_id
    showEntityPreview.value = true
  }
}

function onMarkerRightClick(marker: MapMarker) {
  // Edit marker on right-click
  editingMarker.value = marker
  markerPosition.value = { x: marker.x, y: marker.y }
  showAddMarkerDialog.value = true
}

function onMapClick(position: { x: number, y: number }) {
  // Painting fog - clicks are brush dabs, nothing else
  if (fogMode.value) return

  // Measure mode: add point
  if (measureMode.value) {
    addMeasurePoint(position.x, position.y)
    return
  }

  if (addMode.value === 'climate') {
    // Pick which zone to paint at the clicked position.
    climatePosition.value = position
    showAddClimateDialog.value = true
    addMode.value = null
    return
  }

  if (addMode.value === 'area') {
    // Create new area at clicked position
    editingArea.value = null
    areaPosition.value = position
    showAddAreaDialog.value = true
    addMode.value = null
  }
  else {
    // Default: Create new marker at clicked position
    editingMarker.value = null
    markerPosition.value = position
    showAddMarkerDialog.value = true
    addMode.value = null
  }
}

// Start add modes (from menu)
function startAddMarker() {
  addMode.value = 'marker'
  fogMode.value = false
  // User will click on map to set position
}

function startAddArea() {
  addMode.value = 'area'
  fogMode.value = false
  // User will click on map to set position
}

function startAddClimate() {
  addMode.value = 'climate'
  fogMode.value = false
  // User will click on the map, then pick a zone in the dialog
}

const addModeIcon = computed(() => {
  if (addMode.value === 'marker') return 'mdi-map-marker-plus'
  if (addMode.value === 'climate') return 'mdi-weather-partly-cloudy'
  return 'mdi-map-marker-radius'
})
const addModeLabel = computed(() => {
  if (addMode.value === 'marker') return t('maps.addingMarker')
  if (addMode.value === 'climate') return t('maps.addingClimate')
  return t('maps.addingArea')
})

// Create a climate circle once the user picked a zone for the clicked position.
async function createClimateArea(zoneId: number) {
  if (!selectedMap.value || !climatePosition.value) return
  try {
    await $fetch(`/api/maps/${selectedMap.value.id}/climate-areas`, {
      method: 'POST',
      body: {
        zone_id: zoneId,
        center_x: climatePosition.value.x,
        center_y: climatePosition.value.y,
      },
    })
    await reloadClimateAreas()
  }
  catch (error) {
    console.error('Failed to create climate area:', error)
    snackbarStore.error(t('calendar.climateZoneError'))
  }
  finally {
    showAddClimateDialog.value = false
    climatePosition.value = null
  }
}

// Right-click opens an edit popup: resize (radius) + delete. Mirrors how
// location areas are edited.
function onClimateAreaRightClick(area: MapClimateArea) {
  editingClimateArea.value = area
  climateAreaRadius.value = area.radius
  showEditClimateDialog.value = true
}

async function saveClimateAreaRadius() {
  if (!selectedMap.value || !editingClimateArea.value) return
  try {
    await $fetch(`/api/maps/${selectedMap.value.id}/climate-areas/${editingClimateArea.value.id}`, {
      method: 'PATCH',
      body: { radius: climateAreaRadius.value },
    })
    await reloadClimateAreas()
    showEditClimateDialog.value = false
  }
  catch (error) {
    console.error('Failed to resize climate area:', error)
    snackbarStore.error(t('calendar.climateZoneError'))
  }
}

async function onClimateAreaDrag(data: { area: MapClimateArea, x: number, y: number }) {
  if (!selectedMap.value) return
  try {
    await $fetch(`/api/maps/${selectedMap.value.id}/climate-areas/${data.area.id}`, {
      method: 'PATCH',
      body: { center_x: data.x, center_y: data.y },
    })
    await reloadClimateAreas()
  }
  catch (error) {
    console.error('Failed to move climate area:', error)
    snackbarStore.error(t('calendar.climateZoneError'))
    // Revert the optimistic drag to the server position.
    await reloadClimateAreas()
  }
}

async function deleteClimateArea() {
  if (!selectedMap.value || !editingClimateArea.value) return
  try {
    await $fetch(`/api/maps/${selectedMap.value.id}/climate-areas/${editingClimateArea.value.id}`, { method: 'DELETE' })
    await reloadClimateAreas()
    showEditClimateDialog.value = false
  }
  catch (error) {
    console.error('Failed to delete climate area:', error)
    snackbarStore.error(t('calendar.climateZoneError'))
    // Keep the dialog open + resync so the circle stays consistent with the DB.
    await reloadClimateAreas()
  }
}

async function onMarkerSaved(_marker: MapMarker) {
  // Reload markers for current map
  await reloadMarkers()
}

async function onMarkerDeleted(_markerId: number) {
  // Reload markers for current map
  await reloadMarkers()
}

async function onMarkerDrag(data: { marker: MapMarker, x: number, y: number }) {
  // Update marker position via API
  try {
    await $fetch(`/api/maps/${selectedMap.value?.id}/markers/${data.marker.id}`, {
      method: 'PATCH',
      body: {
        x: data.x,
        y: data.y,
      },
    })
    // Reload to get fresh data
    await reloadMarkers()
  }
  catch (error) {
    console.error('Failed to update marker position:', error)
  }
}

// Handler: Marker dragged INTO an area circle
function onMarkerDragIntoArea(data: { marker: MapMarker, area: MapArea, x: number, y: number }) {
  // Show confirmation dialog to assign location
  pendingLocationAssign.value = data
  showLocationAssignDialog.value = true
}

// Handler: Marker dragged OUT OF an area circle
function onMarkerDragOutOfArea(data: { marker: MapMarker, previousArea: MapArea, x: number, y: number }) {
  // Show confirmation dialog to remove location
  pendingLocationRemove.value = data
  showLocationRemoveDialog.value = true
}

// Confirm: Assign location to entity
async function confirmLocationAssign() {
  if (!pendingLocationAssign.value) return

  assigningLocation.value = true
  try {
    const { marker, area } = pendingLocationAssign.value

    // Update the entity's location_id via API
    await $fetch(`/api/entities/${marker.entity_id}/location`, {
      method: 'PATCH',
      body: {
        location_id: area.location_id,
      },
    })

    showLocationAssignDialog.value = false
    pendingLocationAssign.value = null
  }
  catch (error) {
    console.error('Failed to assign location:', error)
  }
  finally {
    assigningLocation.value = false
  }
}

// Cancel: Don't assign location
function cancelLocationAssign() {
  showLocationAssignDialog.value = false
  pendingLocationAssign.value = null
}

// Confirm: Remove location from entity
async function confirmLocationRemove() {
  if (!pendingLocationRemove.value) return

  removingLocation.value = true
  try {
    const { marker } = pendingLocationRemove.value

    // Clear the entity's location_id via API
    await $fetch(`/api/entities/${marker.entity_id}/location`, {
      method: 'PATCH',
      body: {
        location_id: null,
      },
    })

    showLocationRemoveDialog.value = false
    pendingLocationRemove.value = null
  }
  catch (error) {
    console.error('Failed to remove location:', error)
  }
  finally {
    removingLocation.value = false
  }
}

// Cancel: Don't remove location
function cancelLocationRemove() {
  showLocationRemoveDialog.value = false
  pendingLocationRemove.value = null
}

// Helper functions for entity display
function getEntityColor(entityType?: string): string {
  if (!entityType) return 'grey'
  return ENTITY_TYPE_COLORS[entityType] || 'grey'
}

function getEntityIcon(entityType?: string): string {
  if (!entityType) return 'mdi-help'
  return ENTITY_TYPE_ICONS[entityType] || 'mdi-help'
}

// Check if a marker is inside a circle area
function isMarkerInsideArea(marker: MapMarker, centerX: number, centerY: number, radius: number): boolean {
  const dx = marker.x - centerX
  const dy = marker.y - centerY
  const distance = Math.sqrt(dx * dx + dy * dy)
  return distance <= radius
}

// Find markers that are inside the area at the given position/radius
function findMarkersInsideArea(centerX: number, centerY: number, radius: number): MapMarker[] {
  return selectedMapMarkers.value.filter(marker =>
    isMarkerInsideArea(marker, centerX, centerY, radius),
  )
}

// Handler: Area was dragged to new position
function onAreaDrag(data: { area: MapArea, x: number, y: number }) {
  const { area, x, y } = data

  // Find markers that were inside the old position but are outside the new position
  const oldMarkers = findMarkersInsideArea(area.center_x, area.center_y, area.radius)
  const newMarkers = findMarkersInsideArea(x, y, area.radius)

  // Markers that fall outside after the move
  const markersOutside = oldMarkers.filter(m => !newMarkers.some(nm => nm.id === m.id))

  if (markersOutside.length > 0) {
    // Show conflict dialog
    affectedMarkers.value = markersOutside
    pendingAreaChange.value = {
      area,
      type: 'drag',
      newX: x,
      newY: y,
      oldX: area.center_x,
      oldY: area.center_y,
      oldRadius: area.radius,
    }
    areaConflictAction.value = 'move'
    showAreaConflictDialog.value = true
  }
  else {
    // No conflicts - apply directly
    applyAreaUpdate(area.id, { center_x: x, center_y: y })
  }
}

// Apply area update via API
async function applyAreaUpdate(areaId: number, updates: { center_x?: number, center_y?: number, radius?: number }) {
  try {
    await $fetch(`/api/maps/${selectedMap.value?.id}/areas/${areaId}`, {
      method: 'PATCH',
      body: updates,
    })
    await reloadMapData()
  }
  catch (error) {
    console.error('Failed to update area:', error)
  }
}

// Cancel area change - revert visually
function cancelAreaChange() {
  showAreaConflictDialog.value = false
  affectedMarkers.value = []
  pendingAreaChange.value = null
  // Reload to revert any visual changes
  reloadMapData()
}

// Confirm area change based on selected action
async function confirmAreaChange() {
  if (!pendingAreaChange.value) return

  applyingAreaChange.value = true
  try {
    const { area, type, newX, newY, newRadius, oldX, oldY, oldRadius } = pendingAreaChange.value

    // Build area update based on change type
    const areaUpdate: { center_x?: number, center_y?: number, radius?: number } = {}
    if (type === 'drag' && newX !== undefined && newY !== undefined) {
      areaUpdate.center_x = newX
      areaUpdate.center_y = newY
    }
    else if (type === 'resize' && newRadius !== undefined) {
      areaUpdate.radius = newRadius
    }

    // Handle markers based on selected action
    if (areaConflictAction.value === 'move') {
      // Move markers with the area
      const dx = (newX ?? oldX) - oldX
      const dy = (newY ?? oldY) - oldY
      const radiusScale = newRadius !== undefined ? newRadius / oldRadius : 1

      for (const marker of affectedMarkers.value) {
        // Calculate new position relative to area center
        if (type === 'drag') {
          // Move markers by the same delta
          await $fetch(`/api/maps/${selectedMap.value?.id}/markers/${marker.id}`, {
            method: 'PATCH',
            body: {
              x: marker.x + dx,
              y: marker.y + dy,
            },
          })
        }
        else if (type === 'resize') {
          // Scale marker position relative to center
          const relX = marker.x - oldX
          const relY = marker.y - oldY
          await $fetch(`/api/maps/${selectedMap.value?.id}/markers/${marker.id}`, {
            method: 'PATCH',
            body: {
              x: oldX + relX * radiusScale,
              y: oldY + relY * radiusScale,
            },
          })
        }
      }
    }
    else if (areaConflictAction.value === 'remove') {
      // Remove location_id from affected entities
      for (const marker of affectedMarkers.value) {
        await $fetch(`/api/entities/${marker.entity_id}/location`, {
          method: 'PATCH',
          body: { location_id: null },
        })
      }
    }
    // 'keep' action: do nothing with markers, just update area

    // Apply area update
    await applyAreaUpdate(area.id, areaUpdate)

    showAreaConflictDialog.value = false
    affectedMarkers.value = []
    pendingAreaChange.value = null
  }
  catch (error) {
    console.error('Failed to apply area change:', error)
  }
  finally {
    applyingAreaChange.value = false
  }
}

// Area event handlers
function onAreaClick(area: MapArea) {
  // Open location preview dialog
  previewEntityType.value = 'location'
  previewEntityId.value = area.location_id
  showEntityPreview.value = true
}

function onAreaRightClick(area: MapArea) {
  // Edit area on right-click
  editingArea.value = area
  areaPosition.value = { x: area.center_x, y: area.center_y }
  showAddAreaDialog.value = true
}

async function onAreaSaved(_area: MapArea) {
  // Reload map data
  await reloadMapData()
}

async function onAreaDeleted(_areaId: number) {
  // Reload map data
  await reloadMapData()
}

async function reloadMapData() {
  if (selectedMap.value) {
    try {
      const details = await $fetch<CampaignMap & { markers: MapMarker[], areas: MapArea[] }>(`/api/maps/${selectedMap.value.id}`)
      selectedMapMarkers.value = details.markers || []
      selectedMapAreas.value = details.areas || []
    }
    catch (error) {
      console.error('Failed to reload map data:', error)
    }
  }
}

// Alias for backwards compatibility
const reloadMarkers = reloadMapData

function editMap(map: CampaignMap) {
  editingMap.value = map
  editForm.value = {
    name: map.name,
    description: map.description || '',
    version_name: map.version_name || '',
    scale_value: map.scale_value,
    scale_unit: map.scale_unit,
    newImage: null,
  }
  showEditDialog.value = true
}

async function saveMapEdit() {
  if (!editingMap.value) return

  saving.value = true
  try {
    // Update map metadata
    let updated = await $fetch<CampaignMap>(`/api/maps/${editingMap.value.id}`, {
      method: 'PATCH',
      body: {
        name: editForm.value.name,
        description: editForm.value.description || null,
        version_name: editForm.value.version_name || null,
        scale_value: editForm.value.scale_value || null,
        scale_unit: editForm.value.scale_unit || null,
      },
    })

    // Upload new image if provided
    if (editForm.value.newImage) {
      const formData = new FormData()
      formData.append('image', editForm.value.newImage)

      updated = await $fetch<CampaignMap>(`/api/maps/${editingMap.value.id}/upload-image`, {
        method: 'POST',
        body: formData,
      })
    }

    // Update in maps list
    const index = maps.value.findIndex(m => m.id === updated.id)
    if (index !== -1) {
      maps.value[index] = { ...maps.value[index], ...updated }
    }

    // Update selectedMap if it's the one being edited
    if (selectedMap.value?.id === updated.id) {
      selectedMap.value = { ...selectedMap.value, ...updated }
    }

    showEditDialog.value = false
    editingMap.value = null
  }
  catch (error: unknown) {
    console.error('Failed to update map:', error)
    // Show translated error message
    const errorMessage = (error as { statusMessage?: string })?.statusMessage
    if (errorMessage === 'INVALID_FILE_TYPE') {
      snackbarStore.error(t('maps.errors.invalidFileType'))
    }
    else if (errorMessage === 'FILE_TOO_LARGE') {
      snackbarStore.error(t('maps.errors.fileTooLarge'))
    }
    else {
      snackbarStore.error(t('maps.errors.updateFailed'))
    }
  }
  finally {
    saving.value = false
  }
}

function deleteMap(map: CampaignMap) {
  deletingMap.value = map
  showDeleteDialog.value = true
}

async function confirmDelete() {
  if (!deletingMap.value) return

  deleting.value = true
  try {
    await $fetch(`/api/maps/${deletingMap.value.id}`, { method: 'DELETE' })
    await loadMaps()
    showDeleteDialog.value = false
    deletingMap.value = null
  }
  catch (error) {
    console.error('Failed to delete map:', error)
  }
  finally {
    deleting.value = false
  }
}

// Handle ESC key to exit measure mode
function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && measureMode.value) {
    clearMeasurement()
    measureMode.value = false
  }
}

// Load on mount
// New in this release: the nav badge goes once the page was visited
const { markSeen } = useNewBadges()
onMounted(() => markSeen('maps'))

onMounted(() => {
  loadMaps()
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})

// Reload when campaign changes
watch(activeCampaignId, () => {
  openedFolderId.value = null
  loadMaps()
  closeMap() // Close any open map when campaign changes
})
</script>

<style scoped>
.maps-page {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.map-viewer-container {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 64px - 8px);
  overflow: hidden;
  margin: -12px;
}

/* Hide Leaflet attribution */
.map-viewer-container :deep(.leaflet-control-attribution) {
  display: none;
}

/* Style Leaflet zoom controls to match theme */
.map-viewer-container :deep(.leaflet-control-zoom) {
  border: none;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.map-viewer-container :deep(.leaflet-control-zoom a) {
  background: rgb(var(--v-theme-surface));
  color: rgb(var(--v-theme-primary));
  border: none;
  width: 36px;
  height: 36px;
  line-height: 36px;
  font-size: 18px;
  font-weight: 500;
  transition: background-color 0.2s;
}

.map-viewer-container :deep(.leaflet-control-zoom a:hover) {
  background: rgba(var(--v-theme-primary), 0.1);
  color: rgb(var(--v-theme-primary));
}

.map-viewer-container :deep(.leaflet-control-zoom-in) {
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity)) !important;
  border-radius: 8px 8px 0 0;
}

.map-viewer-container :deep(.leaflet-control-zoom-out) {
  border-radius: 0 0 8px 8px;
}

.map-header {
  display: flex;
  align-items: center;
  padding: 8px 16px;
  background: rgb(var(--v-theme-surface));
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  flex-shrink: 0;
  gap: 8px;
}

.filter-chips {
  display: flex;
  align-items: center;
}

.map-title {
  font-size: 1.25rem;
  font-weight: 500;
  margin: 0;
}

.map-content {
  flex: 1;
  position: relative;
  overflow: hidden;
}

.map-help-badges {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  z-index: 1000;
  pointer-events: none;
}

/* Make help badges more visible on any background */
.map-help-badges :deep(.v-chip) {
  background: rgba(var(--v-theme-surface), 0.95) !important;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(4px);
}

/* Map selection cards - equal height */
</style>
