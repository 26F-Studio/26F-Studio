<script setup lang="ts">
// Figma "Input": bold label above a pill-shaped outlined control.
defineOptions({ inheritAttrs: false });
defineProps<{ label: string }>();
const model = defineModel<string | number | null>();
</script>

<template>
  <div class="f-field">
    <span class="f-field__label" aria-hidden="true">{{ label }}</span>
    <q-input v-model="model" v-bind="$attrs" :aria-label="label" :placeholder="label" outlined hide-bottom-space />
  </div>
</template>
