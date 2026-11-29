<script setup lang="ts">
const { t } = useI18n()

const features = [
  {
    key: 'scenario',
    icon: 'mdi-script-text-outline',
    color: 'primary',
    badge: 'v1.7',
    isNew: true,
  },
  {
    key: 'gameTable',
    icon: 'mdi-table-furniture',
    color: 'primary',
    badge: 'v1.6',
  },
  {
    key: 'fogMaps',
    icon: 'mdi-map-search',
    color: 'info',
    badge: 'v1.6',
  },
  {
    key: 'entities',
    icon: 'mdi-account-group',
    color: 'primary',
  },
  {
    key: 'music',
    icon: 'mdi-music',
    color: 'warning',
    badge: 'v1.5',
  },
  {
    key: 'languages',
    icon: 'mdi-translate',
    color: 'info',
    badge: 'v1.5',
  },
  {
    key: 'folders',
    icon: 'mdi-folder-multiple',
    color: 'secondary',
    badge: 'v1.4',
  },
  {
    key: 'tags',
    icon: 'mdi-tag-multiple',
    color: 'purple',
    badge: 'v1.4',
  },
  {
    key: 'search',
    icon: 'mdi-magnify',
    color: 'info',
  },
  {
    key: 'linking',
    icon: 'mdi-link-variant',
    color: 'secondary',
  },
  {
    key: 'calendar',
    icon: 'mdi-calendar-month',
    color: 'success',
  },
  {
    key: 'climate',
    icon: 'mdi-weather-partly-snowy-rainy',
    color: 'teal',
    badge: 'v1.4',
  },
  {
    key: 'ai',
    icon: 'mdi-robot-happy',
    color: 'warning',
  },
  {
    key: 'aiImport',
    icon: 'mdi-robot-happy-outline',
    color: 'info',
    badge: 'v1.5',
  },
  {
    key: 'local',
    icon: 'mdi-shield-lock',
    color: 'error',
  },
  {
    key: 'chaos',
    icon: 'mdi-graph',
    color: 'purple',
  },
  {
    key: 'markdown',
    icon: 'mdi-language-markdown',
    color: 'teal',
  },
  {
    key: 'encounter',
    icon: 'mdi-shield-sword',
    color: 'error',
    badge: 'v1.2',
  },
  {
    key: 'statblocks',
    icon: 'mdi-clipboard-list-outline',
    color: 'info',
    badge: 'v1.2',
  },
  {
    key: 'archive',
    icon: 'mdi-archive-arrow-down',
    color: 'warning',
    badge: 'v1.3',
  },
  {
    key: 'maps',
    icon: 'mdi-map-marker-radius',
    color: 'success',
  },
]
</script>

<template>
  <section id="features" class="features-section py-16">
    <v-container>
      <!-- Section Header -->
      <div class="text-center mb-12">
        <h2
          v-motion
          :initial="{ opacity: 0, y: 20 }"
          :visible-once="{ opacity: 1, y: 0 }"
          class="section-title mb-4"
        >
          {{ t('features.title') }}
        </h2>
        <p
          v-motion
          :initial="{ opacity: 0, y: 20 }"
          :visible-once="{ opacity: 1, y: 0, transition: { delay: 200 } }"
          class="section-subtitle mx-auto"
          style="max-width: 600px"
        >
          {{ t('features.subtitle') }}
        </p>
      </div>

      <!-- Features Grid -->
      <v-row>
        <v-col
          v-for="(feature, index) in features"
          :key="feature.key"
          cols="12"
          sm="6"
          lg="3"
        >
          <v-card
            v-motion
            :initial="{ opacity: 0, y: 30 }"
            :visible-once="{ opacity: 1, y: 0, transition: { delay: 100 * index } }"
            class="feature-card h-100 pa-6"
            color="surface"
          >
            <div class="feature-icon-wrapper mb-4">
              <div class="feature-icon" :class="`feature-icon--${feature.color}`">
                <v-icon size="32">{{ feature.icon }}</v-icon>
              </div>
            </div>

            <h3 class="feature-title mb-3">
              {{ t(`features.items.${feature.key}.title`) }}
              <v-chip v-if="feature.badge" size="x-small" variant="tonal" color="primary" class="ml-1">
                {{ feature.badge }}
              </v-chip>
              <v-chip v-if="feature.isNew" size="x-small" variant="elevated" color="success" class="ml-1">
                {{ t('common.new') }}
              </v-chip>
            </h3>

            <p class="feature-description">
              {{ t(`features.items.${feature.key}.description`) }}
            </p>
          </v-card>
        </v-col>
      </v-row>
    </v-container>
  </section>
</template>

<style scoped>
.features-section {
  position: relative;
  background: linear-gradient(180deg, transparent 0%, rgba(36, 40, 54, 0.3) 50%, transparent 100%);
}

.section-title {
  font-size: clamp(2rem, 5vw, 3rem);
  font-weight: 700;
  color: rgb(var(--v-theme-on-background));
}

.section-subtitle {
  font-size: 1.1rem;
  color: rgba(var(--v-theme-on-background), 0.7);
  line-height: 1.6;
}

.feature-card {
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease,
    border-color 0.3s ease;
  border: 1px solid rgba(var(--v-theme-primary), 0.1);
  cursor: default;
}

.feature-card:hover {
  transform: translateY(-8px);
  box-shadow:
    0 20px 40px rgba(0, 0, 0, 0.2),
    0 0 30px rgba(212, 165, 116, 0.1);
  border-color: rgba(var(--v-theme-primary), 0.3);
}

.feature-icon-wrapper {
  display: inline-block;
}

.feature-icon {
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 16px;
  transition: all 0.3s ease;
}

.feature-icon--primary {
  background: linear-gradient(135deg, rgba(212, 165, 116, 0.2) 0%, rgba(212, 165, 116, 0.05) 100%);
  color: rgb(var(--v-theme-primary));
}

.feature-icon--info {
  background: linear-gradient(135deg, rgba(100, 181, 246, 0.2) 0%, rgba(100, 181, 246, 0.05) 100%);
  color: rgb(var(--v-theme-info));
}

.feature-icon--secondary {
  background: linear-gradient(135deg, rgba(139, 115, 85, 0.2) 0%, rgba(139, 115, 85, 0.05) 100%);
  color: rgb(var(--v-theme-secondary));
}

.feature-icon--success {
  background: linear-gradient(135deg, rgba(129, 199, 132, 0.2) 0%, rgba(129, 199, 132, 0.05) 100%);
  color: rgb(var(--v-theme-success));
}

.feature-icon--warning {
  background: linear-gradient(135deg, rgba(255, 183, 77, 0.2) 0%, rgba(255, 183, 77, 0.05) 100%);
  color: rgb(var(--v-theme-warning));
}

.feature-icon--error {
  background: linear-gradient(135deg, rgba(207, 102, 121, 0.2) 0%, rgba(207, 102, 121, 0.05) 100%);
  color: rgb(var(--v-theme-error));
}

.feature-icon--purple {
  background: linear-gradient(135deg, rgba(186, 104, 200, 0.2) 0%, rgba(186, 104, 200, 0.05) 100%);
  color: #ba68c8;
}

.feature-icon--teal {
  background: linear-gradient(135deg, rgba(77, 182, 172, 0.2) 0%, rgba(77, 182, 172, 0.05) 100%);
  color: #4db6ac;
}

.feature-card:hover .feature-icon {
  transform: scale(1.1);
  box-shadow: 0 0 30px currentColor;
}

.feature-title {
  font-size: 1.25rem;
  font-weight: 600;
  color: rgb(var(--v-theme-on-surface));
}

.feature-description {
  font-size: 0.95rem;
  color: rgba(var(--v-theme-on-surface), 0.7);
  line-height: 1.6;
  margin: 0;
}
</style>
