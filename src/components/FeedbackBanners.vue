<script setup lang="ts">
defineProps<{ error?: string; message?: string; busy?: boolean }>();
</script>

<template>
  <div class="feedback">
    <q-linear-progress v-if="busy" indeterminate rounded color="primary" />
    <q-banner v-if="error" role="alert" class="f-banner bg-negative text-white">
      <template #avatar><q-icon name="error_outline" /></template>
      {{ error }}
    </q-banner>
    <q-banner v-if="message" role="status" class="f-banner bg-positive text-white">
      <template #avatar><q-icon name="check_circle_outline" /></template>
      {{ message }}
    </q-banner>
  </div>
</template>

<style scoped lang="scss">
.feedback {
  display: flex;
  flex-direction: column;
  gap: 12px;

  &:empty {
    display: none;
  }
}
</style>
