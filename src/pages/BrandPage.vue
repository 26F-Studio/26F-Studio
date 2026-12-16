<script setup lang="ts">
import { copyToClipboard } from 'quasar';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

import LogoText from 'components/LogoText.vue';

const { t } = useI18n();
const palette = [
  { key: 'blue', hex: '#3B82F6', dark: true },
  { key: 'blueSoft', hex: '#60A5FA', dark: true },
  { key: 'purple', hex: '#8D39E0', dark: true },
  { key: 'purpleSoft', hex: '#AF74E9', dark: true },
  { key: 'sky', hex: '#C3ECFE', dark: false },
  { key: 'mist', hex: '#F4F4F5', dark: false },
  { key: 'ink', hex: '#18181B', dark: true },
];
const copied = ref('');
async function copy(hex: string) {
  await copyToClipboard(hex);
  copied.value = hex;
}
</script>

<template>
  <q-page class="site-page brand">
    <header class="f-card f-card--blue f-pagehead">
      <h1 class="f-h2">{{ t('site.brand.title') }}</h1>
      <p class="f-text">{{ t('site.brand.lead') }}</p>
    </header>

    <section :aria-label="t('site.brand.logos')" class="brand__logos">
      <figure class="f-card f-card--blue brand__logo">
        <LogoText :rem="7" />
        <figcaption class="f-strong">{{ t('site.brand.mark') }}</figcaption>
      </figure>
      <figure class="f-card f-card--purple brand__logo">
        <img src="~assets/images/26f.svg" alt="" />
        <figcaption class="f-strong">{{ t('site.brand.script') }}</figcaption>
      </figure>
      <figure class="f-card f-card--raised brand__logo">
        <img src="~assets/images/playUnderstandJoy.svg" alt="" />
        <figcaption class="f-strong">{{ t('site.brand.slogan') }}</figcaption>
      </figure>
    </section>
    <p class="f-text f-muted brand__note">{{ t('site.brand.usage') }}</p>

    <section :aria-label="t('site.brand.colours')" class="brand__palette">
      <button
        v-for="colour in palette"
        :key="colour.key"
        type="button"
        class="f-card f-card--link brand__swatch"
        :class="{ 'brand__swatch--light': !colour.dark }"
        :style="{ background: colour.hex }"
        :aria-label="t('site.brand.copy', { hex: colour.hex })"
        @click="copy(colour.hex)"
      >
        <span class="f-strong">{{ t(`site.brand.palette.${colour.key}`) }}</span>
        <span class="f-small" aria-live="polite">{{ copied === colour.hex ? t('site.brand.copied', { hex: colour.hex }) : colour.hex }}</span>
      </button>
    </section>

    <section class="f-card f-card--paper brand__type" :aria-label="t('site.brand.type')">
      <div>
        <div class="f-h2">Aa Bb Cc 0123</div>
        <p class="f-text f-muted q-ma-none">{{ t('site.brand.typeDisplay') }}</p>
      </div>
      <div>
        <div class="f-h2 text-font-galaxy-bold">TECHMINO GALAXY</div>
        <p class="f-text f-muted q-ma-none">{{ t('site.brand.typeGalaxy') }}</p>
      </div>
    </section>
  </q-page>
</template>

<style scoped lang="scss">
.brand {
  &__logos {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: var(--f-gap);
  }

  &__logo {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    min-height: 260px;
    margin: 0;
    padding: 32px 28px 20px;

    img {
      width: 78%;
      margin: auto 0;
    }
  }

  &__note {
    margin: 0;
    padding: 0 12px;
    max-width: 52rem;
  }

  &__palette {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: calc(var(--f-gap) * 0.6);
  }

  &__swatch {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: flex-start;
    min-height: 130px;
    border: 1px solid var(--f-line);
    font-family: inherit;
    text-align: left;

    &--light {
      color: var(--f-ink);
    }
  }

  &__type {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
    gap: 28px;
    padding: clamp(24px, 4vw, 44px);
  }
}
</style>
