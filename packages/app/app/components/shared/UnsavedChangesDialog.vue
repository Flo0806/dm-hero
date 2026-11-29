<template>
  <!-- Asked before a form with unsaved input closes -->
  <v-dialog :model-value="modelValue" max-width="480" persistent @update:model-value="$emit('update:modelValue', $event)">
    <v-card>
      <v-card-title>{{ $t('common.unsaved.title') }}</v-card-title>
      <v-card-text>{{ $t('common.unsaved.text') }}</v-card-text>
      <v-card-actions>
        <v-btn variant="text" :disabled="saving" @click="$emit('update:modelValue', false)">
          {{ $t('common.unsaved.keepEditing') }}
        </v-btn>
        <v-spacer />
        <v-btn variant="text" color="error" :disabled="saving" @click="$emit('discard')">
          {{ $t('common.unsaved.discard') }}
        </v-btn>
        <v-btn color="primary" :disabled="!canSave" :loading="saving" @click="$emit('save')">
          {{ $t('common.unsaved.saveAndClose') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  modelValue: boolean
  /** False while the form can't be saved (e.g. a required field is empty) */
  canSave?: boolean
  saving?: boolean
}>(), { canSave: true, saving: false })

defineEmits<{
  'update:modelValue': [value: boolean]
  'discard': []
  'save': []
}>()
</script>
