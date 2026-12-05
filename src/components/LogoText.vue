<script setup lang="ts">
const props = defineProps<{ rem: number }>();
</script>

<template>
  <div
    class="text-font-galaxy-slim self-center"
    aria-hidden="true"
    :style="{
      'font-size': `${props.rem}rem`,
      'line-height': 1,
      'margin-bottom': `${props.rem * 0.15}rem`,
    }"
  >
    {{ `\u{0FFFFF}` }}
  </div>
</template>
