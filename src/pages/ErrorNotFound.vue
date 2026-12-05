<script setup lang="ts">
import { useI18n } from 'vue-i18n';

defineOptions({ name: 'ErrorNotFound' });
const { t } = useI18n();
</script>

<template>
  <q-page class="lost">
    <img class="lost__art" src="~assets/images/lost-404.svg" :alt="t('site.notFound.alt')" />
    <h1 class="f-title lost__message">{{ t('site.notFound.message') }}</h1>
    <q-btn class="f-btn f-btn--white" unelevated no-caps to="/home" :label="t('site.notFound.home')" />
  </q-page>
</template>

<style scoped lang="scss">
.lost {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
  padding: 32px var(--f-edge) 96px;
  text-align: center;
  background: var(--f-blue);
  color: #fff;

  &__art {
    width: min(750px, 82vw);
  }

  &__message {
    font-size: clamp(1.25rem, 0.9rem + 1.4vw, 1.875rem);
    margin-bottom: 20px;
  }
}
</style>
