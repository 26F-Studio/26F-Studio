<script setup lang="ts">
import { onMounted, reactive } from 'vue';
import { useI18n } from 'vue-i18n';

import { listedGames } from 'constants/games';
import { downloadOptions, latestRelease } from 'utils/downloads';

const { t } = useI18n();
const tags = reactive<Record<string, string | null>>({});
const tiles = listedGames.map(game => ({ game, primary: downloadOptions(game).find(option => option.recommended) }));

onMounted(() => {
  for (const game of listedGames) void latestRelease(game).then(release => { tags[game.id] = release?.tag ?? null; });
});
</script>

<template>
  <q-page class="site-page">
    <header class="f-card f-card--blue f-pagehead">
      <h1 class="f-h2">{{ t('site.games.title') }}</h1>
      <p class="f-text">{{ t('site.games.lead') }}</p>
    </header>
    <article v-for="{ game, primary } in tiles" :key="game.id" class="f-card f-card--purple games-card">
      <img class="f-card__art games-card__art" :src="game.icon" alt="" />
      <img class="games-card__icon" :src="game.icon" alt="" />
      <div class="games-card__body">
        <h2 class="f-h3">{{ game.name }}</h2>
        <p class="f-text q-ma-none">{{ t(`site.games.catalog.${game.key}.tagline`) }}</p>
        <div class="row q-gutter-sm">
          <span v-if="tags[game.id]" class="f-chip"><q-icon name="mdi-tag" />{{ tags[game.id] }}</span>
          <span v-for="fact in t(`site.games.catalog.${game.key}.facts`).split(';')" :key="fact" class="f-chip">{{ fact }}</span>
        </div>
        <div class="row q-gutter-md q-mt-xs">
          <q-btn v-if="game.webPlay" class="f-btn f-btn--white" unelevated no-caps icon="mdi-play" :href="game.webPlay" :label="t('site.games.playInBrowser')" />
          <q-btn v-if="primary" class="f-btn" :class="{ 'f-btn--white': !game.webPlay }" :outline="!!game.webPlay" :color="game.webPlay ? 'white' : undefined" unelevated no-caps icon="download" :href="primary.url" target="_blank" rel="noopener noreferrer">
            <span class="q-ml-sm">{{ t('site.games.download') }} · {{ t(`site.platforms.${primary.platform}`) }}</span>
          </q-btn>
          <q-btn class="f-btn" outline no-caps color="white" icon-right="r_arrow_outward" :to="`/games/${game.id}`" :label="t('site.games.details')" />
        </div>
      </div>
    </article>
  </q-page>
</template>

<style scoped lang="scss">
.games-card {
  display: flex;
  align-items: center;
  gap: clamp(20px, 3vw, 40px);
  padding: clamp(24px, 3.5vw, 44px);

  &__art {
    right: -4%;
    top: -40%;
    height: 180%;
    opacity: 0.28;
    mix-blend-mode: luminosity;
  }

  &__icon {
    flex: none;
    width: clamp(96px, 14vw, 180px);
    filter: drop-shadow(0 18px 36px rgba(18, 20, 34, 0.45));
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 14px;
    min-width: 0;
    max-width: 48rem;
  }

  @media (max-width: $breakpoint-xs-max) {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
