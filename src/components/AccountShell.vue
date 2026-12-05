<script setup lang="ts">
// Figma account frames: a blue title card above a paper panel, with a poster
// (or page-specific cards) filling the right-hand column.
import { useI18n } from 'vue-i18n';

defineProps<{ title: string; flush?: boolean }>();
const { t } = useI18n();
</script>

<template>
  <q-page class="shell">
    <div class="shell__main">
      <header class="f-card f-card--blue shell__title">
        <h1 class="f-h2">{{ title }}</h1>
        <slot name="actions" />
      </header>
      <section class="f-card f-card--paper shell__panel" :class="{ 'shell__panel--flush': flush }">
        <slot />
      </section>
    </div>
    <aside class="shell__aside">
      <slot name="aside">
        <div class="shell__poster" role="img" :aria-label="t('site.auth.posterAlt')" />
      </slot>
    </aside>
  </q-page>
</template>

<style scoped lang="scss">
.shell {
  display: grid;
  grid-template-columns: minmax(0, 808fr) minmax(0, 568fr);
  gap: var(--f-gap);
  padding: var(--f-edge);

  @media (max-width: $breakpoint-sm-max) {
    grid-template-columns: minmax(0, 1fr);
  }

  &__main {
    display: flex;
    flex-direction: column;
    gap: var(--f-gap);
    min-width: 0;
  }

  &__title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: clamp(24px, 4vw, 42px) 28px;
  }

  &__panel {
    flex: 1;
    padding: clamp(24px, 5vw, 50px);

    &--flush {
      padding: 0;
    }
  }

  &__aside {
    display: flex;
    flex-direction: column;
    gap: var(--f-gap);
    min-width: 0;
  }

  &__poster {
    // Stays one viewport tall beside forms that grow longer than the screen.
    position: sticky;
    top: calc(76px + var(--f-edge));
    flex: none;
    height: calc(100vh - 76px - 2 * var(--f-edge));
    min-height: 480px;
    border-radius: var(--f-radius);
    background: var(--f-blue-soft) url('src/assets/images/poster.svg') center / cover no-repeat;

    @media (max-width: $breakpoint-sm-max) {
      display: none;
    }
  }
}
</style>
