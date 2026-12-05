<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

import type { GameMedia } from 'constants/games';

defineProps<{ media: GameMedia[] }>();

const { t } = useI18n();
const viewing = ref(false);
const slide = ref(0);
// Grid videos loop silently as live previews unless the visitor asked for less motion.
const autoplay = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function open(index: number) {
  slide.value = index;
  viewing.value = true;
}
</script>

<template>
  <div class="gallery" :class="`gallery--${Math.min(media.length, 3)}`">
    <button
      v-for="(item, index) in media"
      :key="item.src + index"
      type="button"
      class="f-card f-card--link gallery__tile"
      :aria-label="t('site.games.galleryOpen', { caption: t(`site.games.media.${item.caption}`) })"
      @click="open(index)"
    >
      <video v-if="item.kind === 'video'" class="gallery__media" :src="item.src" :poster="item.poster" :autoplay="autoplay" muted loop playsinline preload="metadata" />
      <img v-else class="gallery__media" :src="item.src" alt="" loading="lazy" />
      <span class="gallery__caption f-small text-weight-bold">
        <q-icon v-if="item.kind === 'video'" name="play_circle" size="20px" />
        {{ t(`site.games.media.${item.caption}`) }}
      </span>
    </button>
  </div>

  <q-dialog v-model="viewing" maximized transition-show="fade" transition-hide="fade">
    <div class="viewer" @keydown.left="slide = (slide + media.length - 1) % media.length" @keydown.right="slide = (slide + 1) % media.length">
      <q-btn class="viewer__close" round flat color="white" icon="close" :aria-label="t('site.games.galleryClose')" v-close-popup />
      <q-carousel
        v-model="slide"
        class="viewer__carousel"
        animated
        swipeable
        infinite
        :arrows="media.length > 1"
        :navigation="media.length > 1"
        control-color="white"
        transition-prev="slide-right"
        prev-icon="chevron_left"
        next-icon="chevron_right"
      >
        <q-carousel-slide v-for="(item, index) in media" :key="item.src + index" :name="index" class="viewer__slide">
          <video v-if="item.kind === 'video'" class="viewer__media" :src="item.src" :poster="item.poster" controls :autoplay="slide === index" loop playsinline />
          <img v-else class="viewer__media" :src="item.src" :alt="t(`site.games.media.${item.caption}`)" />
          <p class="viewer__caption f-text">{{ t(`site.games.media.${item.caption}`) }}</p>
        </q-carousel-slide>
      </q-carousel>
    </div>
  </q-dialog>
</template>

<style scoped lang="scss">
.gallery {
  display: grid;
  gap: var(--f-gap);
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-auto-rows: minmax(150px, auto);

  // A single item spans the full width at its own aspect ratio; with more,
  // the first one leads.
  &--1 .gallery__tile {
    grid-column: 1 / -1;
  }

  &--1 .gallery__media {
    position: static;
    display: block;
    height: auto;
  }

  &--2 .gallery__tile,
  &--3 .gallery__tile:first-child {
    grid-column: span 2;
    grid-row: span 2;
  }

  &--3 .gallery__tile:not(:first-child) {
    grid-column: span 2;
  }

  @media (max-width: $breakpoint-xs-max) {
    grid-template-columns: minmax(0, 1fr);

    &:not(.gallery--1) .gallery__tile {
      grid-column: auto !important;
      grid-row: auto !important;
      aspect-ratio: 16 / 9;
    }
  }

  &__tile {
    min-height: 0;
    padding: 0;
    border: 0;
    background: #000;
    // Dark artwork would otherwise melt into the dark page.
    box-shadow: 0 0 0 1px var(--f-line);
    font-family: inherit;
    text-align: left;
  }

  &__media {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__caption {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 28px 20px 14px;
    background: linear-gradient(transparent, rgba(0, 0, 0, 0.72));
    color: #fff;
  }
}

.viewer {
  position: relative;
  display: flex;
  background: rgba(10, 10, 12, 0.94);

  &__close {
    position: absolute;
    top: 16px;
    right: 16px;
    z-index: 2;
  }

  &__carousel {
    flex: 1;
    height: 100%;
    background: transparent;
  }

  &__slide {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    padding: 56px 64px 72px;
  }

  &__media {
    max-width: 100%;
    max-height: calc(100% - 48px);
    border-radius: var(--f-radius);
    background: #000;
  }

  &__caption {
    margin: 0;
    color: #fff;
  }
}
</style>
