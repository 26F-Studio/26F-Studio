<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

import GameGallery from 'components/GameGallery.vue';
import { GameId, games, issuesUrl, releasesUrl, repoUrl } from 'constants/games';
import { downloadOptions, latestRelease, LatestRelease } from 'utils/downloads';

const props = defineProps<{ gameId: GameId }>();
const { t, te, locale } = useI18n();
const route = useRoute();

// Routes are generated from the catalog, so the lookup cannot miss.
const game = games.find(item => item.id === props.gameId)!;
const noticeKey = `site.games.catalog.${game.key}.notice`;
const options = downloadOptions(game);
// The hero offers only the build for this device; iOS has none.
const primary = options.find(option => option.recommended);
const release = ref<LatestRelease | null>(null);
const released = computed(() => {
  const date = release.value ? new Date(release.value.publishedAt) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString(locale.value) : '';
});
const links = [
  { key: 'source', icon: 'mdi-github', href: repoUrl(game) },
  { key: 'releases', icon: 'mdi-tag-multiple', href: releasesUrl(game) },
  ...(game.wiki ? [{ key: 'wiki', icon: 'mdi-book-open-variant', href: game.wiki }] : []),
  { key: 'issues', icon: 'mdi-bug', href: issuesUrl(game) },
];

// On a tall screen the downloads are often already visible, so the jump alone
// shows nothing; the cards ring and lift in turn to show where to look.
const downloads = ref<HTMLElement | null>(null);
const spotlight = ref(false);
let spotlightTimer = 0;
async function showDownloads() {
  const target = downloads.value;
  if (!target) return;
  spotlight.value = false;
  window.clearTimeout(spotlightTimer);
  await nextTick();
  // Would the jump move the page? Not when the section is already in place or the page ends first.
  const distance = target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop);
  const room = distance > 0 ? document.documentElement.scrollHeight - window.innerHeight - window.scrollY : window.scrollY;
  const scrolls = Math.min(Math.abs(distance), room) > 1;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  // Re-adding the class on a later frame restarts the animation on repeat clicks.
  const start = () => {
    window.clearTimeout(spotlightTimer);
    requestAnimationFrame(() => { spotlight.value = true; });
  };
  if (!scrolls) return start();
  // Light up once the scroll has landed, so a long jump does not hide the effect;
  // the timer covers browsers without the scrollend event.
  window.addEventListener('scrollend', start, { once: true });
  spotlightTimer = window.setTimeout(start, 800);
}

onMounted(async () => {
  if (route.hash === '#downloads') void showDownloads();
  release.value = await latestRelease(game);
});
</script>

<template>
  <q-page class="site-page game">
    <section class="game__top">
      <header class="f-card f-card--purple game__hero">
        <img class="game__icon" :src="game.icon" alt="" />
        <div class="game__hero-body">
          <h1 class="f-h2">{{ game.name }}</h1>
          <p class="f-text q-ma-none">{{ t(`site.games.catalog.${game.key}.tagline`) }}</p>
          <div class="row q-gutter-sm" aria-live="polite">
            <span v-if="release" class="f-chip"><q-icon name="mdi-tag" />{{ t('site.games.latest', { tag: release.tag }) }}</span>
            <span v-if="released" class="f-chip">{{ t('site.games.released', { date: released }) }}</span>
          </div>
          <div class="row q-gutter-md q-mt-xs">
            <q-btn v-if="game.webPlay" class="f-btn f-btn--white" unelevated no-caps icon="mdi-play" :href="game.webPlay" :label="t('site.games.playInBrowser')" />
            <q-btn v-if="primary" class="f-btn" :class="{ 'f-btn--white': !game.webPlay }" :outline="!!game.webPlay" :color="game.webPlay ? 'white' : undefined" unelevated no-caps icon="download" :href="primary.url" target="_blank" rel="noopener noreferrer">
              <span class="q-ml-sm">{{ t('site.games.download') }} · {{ t(`site.platforms.${primary.platform}`) }}</span>
            </q-btn>
            <q-btn class="f-btn" outline no-caps color="white" icon="south" :label="t('site.home.otherPlatforms')" @click="showDownloads" />
          </div>
        </div>
      </header>
      <a v-if="game.webPlay" class="f-card f-card--purple-deep f-card--link game__play" :href="game.webPlay">
        <q-icon class="f-card__art game__play-art" name="mdi-play-circle" />
        <div class="row q-gutter-xs">
          <span v-for="fact in t(`site.games.catalog.${game.key}.facts`).split(';')" :key="fact" class="f-chip">{{ fact }}</span>
        </div>
        <div>
          <span class="f-h3">{{ t('site.games.playCard') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
          <p class="f-text q-ma-none">{{ t('site.games.playCardHint') }}</p>
        </div>
      </a>
      <aside v-else class="f-card f-card--purple-soft game__facts">
        <img class="f-card__art game__facts-art" :src="game.icon" alt="" />
        <span v-for="fact in t(`site.games.catalog.${game.key}.facts`).split(';')" :key="fact" class="f-h4">{{ fact }}</span>
      </aside>
    </section>

    <section v-if="game.media.length" class="game__section" :aria-label="t('site.games.gallery')">
      <h2 class="f-h3 game__heading">{{ t('site.games.gallery') }}</h2>
      <GameGallery :media="game.media" />
    </section>

    <section class="f-card f-card--paper game__about">
      <h2 class="f-h4">{{ t('site.games.about') }}</h2>
      <p class="f-text f-prose q-mt-md">{{ t(`site.games.catalog.${game.key}.description`) }}</p>
      <q-banner v-if="te(noticeKey)" class="f-banner bg-warning text-black q-mt-md" role="note">
        <template #avatar><q-icon name="mdi-wrench" /></template>
        {{ t(noticeKey) }}
      </q-banner>
    </section>

    <section id="downloads" ref="downloads" class="game__section game__downloads">
      <div class="game__heading">
        <h2 class="f-h3">{{ t('site.games.downloads') }}</h2>
        <p class="f-text f-muted q-ma-none">{{ t('site.games.downloadsLead') }}</p>
      </div>
      <template v-if="options.length">
        <div class="game__grid" :class="{ 'f-spotlight': spotlight }">
          <div v-for="(option, index) in options" :key="option.platform" class="f-card game__download" :class="option.recommended ? 'f-card--purple-deep' : 'f-card--purple-soft'" :style="{ '--f-order': index }">
            <q-icon class="f-card__art game__download-art" :name="option.icon" />
            <span v-if="option.recommended" class="f-chip self-start">{{ t('site.games.recommended') }}</span>
            <span class="f-strong">{{ t(`site.platforms.${option.platform}`) }}</span>
            <div class="row q-gutter-sm">
              <q-btn class="f-btn f-btn--sm f-btn--white" unelevated no-caps :href="option.url" target="_blank" rel="noopener noreferrer" icon="download" :label="t('site.games.download')" />
              <q-btn class="f-btn f-btn--sm" outline no-caps color="white" :href="option.mirror" target="_blank" rel="noopener noreferrer" :label="t('site.games.mirror')" />
            </div>
          </div>
        </div>
        <p class="f-small f-muted q-ma-none">{{ t('site.games.mirrorHint') }}</p>
      </template>
      <div v-else :class="{ 'f-spotlight': spotlight }">
        <div class="f-card f-card--paper">
          <p class="f-text f-prose">{{ t('site.games.galaxyBuilds') }}</p>
          <div class="row q-gutter-md q-mt-md">
            <q-btn v-if="game.webPlay" class="f-btn" unelevated no-caps color="primary" icon="mdi-play" :href="game.webPlay" :label="t('site.games.playInBrowser')" />
            <q-btn class="f-btn f-btn--zinc" unelevated no-caps icon-right="r_arrow_outward" :href="releasesUrl(game)" target="_blank" rel="noopener noreferrer" :label="t('site.games.allReleases')" />
          </div>
        </div>
      </div>
    </section>

    <section class="game__links" :aria-label="t('site.games.links')">
      <a v-for="link in links" :key="link.key" class="f-card f-card--sky f-card--link game__link" :href="link.href" target="_blank" rel="noopener noreferrer">
        <q-icon :name="link.icon" size="32px" />
        <span class="f-card__label f-title">{{ t(`site.games.${link.key}`) }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
      </a>
    </section>
  </q-page>
</template>

<style scoped lang="scss">
.game {
  &__top {
    display: grid;
    grid-template-columns: minmax(0, 808fr) minmax(0, 568fr);
    gap: var(--f-gap);

    @media (max-width: $breakpoint-sm-max) {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  &__hero {
    display: flex;
    align-items: center;
    gap: clamp(20px, 3vw, 36px);
    padding: clamp(24px, 4vw, 48px);

    @media (max-width: $breakpoint-xs-max) {
      flex-direction: column;
      align-items: flex-start;
    }
  }

  &__icon {
    flex: none;
    width: clamp(96px, 12vw, 168px);
    filter: drop-shadow(0 18px 36px rgba(18, 20, 34, 0.45));
  }

  &__hero-body {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
  }

  &__play {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    min-height: 220px;
    padding: 28px;
  }

  &__play-art {
    right: -40px;
    bottom: -40px;
    font-size: 260px;
    opacity: 0.3;
  }

  &__facts {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 6px;
    min-height: 220px;
    padding: 28px;
  }

  &__facts-art {
    right: -12%;
    top: -22%;
    height: 144%;
    opacity: 0.35;
    mix-blend-mode: luminosity;
  }

  &__about {
    padding: clamp(24px, 4vw, 44px);
  }

  &__section {
    display: flex;
    flex-direction: column;
    gap: calc(var(--f-gap) * 0.6);
  }

  &__downloads {
    scroll-margin-top: 92px;
  }

  &__heading {
    padding: 0 12px;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: var(--f-gap);
  }

  &__download {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 12px;
    min-height: 168px;
  }

  &__download-art {
    right: -14px;
    top: -10px;
    font-size: 132px;
    opacity: 0.22;
  }

  &__links {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: var(--f-gap);
  }

  &__link {
    min-height: 120px;
  }
}
</style>
