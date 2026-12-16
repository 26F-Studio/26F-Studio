<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import LogoText from 'components/LogoText.vue';
import { githubOrg, listedGames, releasesUrl } from 'constants/games';
import { discordUrl, navigation } from 'constants/navigation';
import { useAccountStore } from 'stores/account';
import { downloadOptions } from 'utils/downloads';

import windowsMark from 'assets/images/mark-windows.svg';
import macosMark from 'assets/images/mark-macos.svg';

const { t } = useI18n();
const account = useAccountStore();

const platformMarks: Record<string, string> = {
  windows64: windowsMark,
  windows32: windowsMark,
  macosDmg: macosMark,
  macosPkg: macosMark,
};
// The build for the visitor's own device; without one (iOS) the tile links to the releases page.
const gameTiles = listedGames.map(game => ({ game, primary: downloadOptions(game).find(option => option.recommended) }));
</script>

<template>
  <q-page class="site-page home">
    <section class="home__top">
      <router-link to="/games" class="f-card f-card--blue f-card--link home__hero" :aria-label="t('site.home.heroLabel')">
        <div class="home__hero-brand">
          <LogoText :rem="2.6" />
          <span class="f-h4">{{ t('site.studio') }}</span>
        </div>
        <img class="home__hero-art" src="~assets/images/playUnderstandJoy.svg" :alt="t('site.home.heroAlt')" />
        <q-icon name="r_arrow_outward" class="f-arrow home__hero-arrow" />
      </router-link>
      <div class="home__top-rows">
        <div class="home__row home__row--a">
          <router-link to="/about" class="f-card f-card--blue f-card--link home__logo" :aria-label="t('site.nav.about.label')">
            <img class="f-card__art home__logo-script" src="~assets/images/26f.svg" :alt="t('site.home.logoAlt')" />
            <LogoText class="home__logo-mark" :rem="5.6" />
          </router-link>
          <a class="f-card f-card--blue f-card--link" :href="githubOrg" target="_blank" rel="noopener noreferrer">
            <img class="f-card__art home__mark home__mark--github" src="~assets/images/mark-github.svg" alt="" />
            <span class="f-card__label f-h4 home__multiline">{{ t('site.home.github') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
          </a>
        </div>
        <div class="home__row home__row--b">
          <a class="f-card f-card--blue f-card--link" :href="discordUrl" target="_blank" rel="noopener noreferrer">
            <img class="f-card__art home__mark home__mark--discord" src="~assets/images/mark-discord.svg" alt="" />
            <span class="f-card__label f-h4 home__multiline">{{ t('site.home.discord') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
          </a>
          <router-link class="f-card f-card--blue f-card--link" :to="account.profile ? '/account' : '/account/sign-in'">
            <img class="f-card__art home__mark home__mark--login" src="~assets/images/mark-login.svg" alt="" />
            <span class="f-card__label f-h4 ellipsis">
              {{ account.profile ? t('site.home.signedIn', { name: account.profile.name }) : t('site.home.signIn') }}
              <q-icon name="r_arrow_outward" class="f-arrow" />
            </span>
          </router-link>
        </div>
      </div>
    </section>

    <section class="home__games">
      <div v-for="{ game, primary } in gameTiles" :key="game.id" class="home__game">
        <div class="f-card f-card--purple f-card--link home__game-card">
          <img class="f-card__art home__game-icon" :src="game.icon" alt="" />
          <router-link :to="`/games/${game.id}`" class="f-card__cover" :aria-label="game.name" />
          <q-btn v-if="game.webPlay" class="f-btn f-btn--sm f-btn--white home__play" unelevated no-caps icon="mdi-play" :href="game.webPlay" :label="t('site.home.playInBrowser')" />
          <span class="f-card__label f-h4" aria-hidden="true">{{ game.name }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
        </div>
        <div class="home__game-actions">
          <a v-if="primary" class="f-card f-card--purple-deep f-card--link home__small" :href="primary.url" target="_blank" rel="noopener noreferrer">
            <img v-if="platformMarks[primary.platform]" class="f-card__art home__platform" :src="platformMarks[primary.platform]" alt="" />
            <q-icon v-else class="f-card__art home__platform home__platform--icon" :name="primary.icon" />
            <span class="f-card__label f-strong">{{ t('site.home.download') }}<br />({{ t(`site.platforms.${primary.platform}`) }})</span>
          </a>
          <a v-else class="f-card f-card--purple-deep f-card--link home__small" :href="releasesUrl(game)" target="_blank" rel="noopener noreferrer">
            <q-icon class="f-card__art home__platform home__platform--icon" name="mdi-github" />
            <span class="f-card__label f-strong">{{ t('site.home.download') }}<br />({{ t('site.home.releases') }})</span>
          </a>
          <router-link class="f-card f-card--purple-soft f-card--link home__small" :to="{ path: `/games/${game.id}`, hash: '#downloads' }">
            <span class="f-card__label f-strong home__nowrap">{{ t('site.home.otherPlatforms') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
          </router-link>
        </div>
      </div>
    </section>

    <section class="home__sections">
      <router-link v-for="group in navigation" :key="group.key" :to="group.to" class="f-card f-card--sky f-card--link home__section">
        <span class="f-card__label f-h4">{{ t(`site.nav.${group.key}.label`) }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
      </router-link>
    </section>
  </q-page>
</template>

<style scoped lang="scss">
.home {
  &__top {
    display: grid;
    grid-template-columns: minmax(0, 568fr) minmax(0, 808fr);
    gap: var(--f-gap);
  }

  &__hero {
    aspect-ratio: 568 / 400;
    padding: 0;
  }

  &__hero-brand {
    position: absolute;
    top: 9.5%;
    left: 5.8%;
    display: flex;
    align-items: center;
    gap: 6px;
  }

  &__hero-art {
    position: absolute;
    top: 9.5%;
    left: 5.8%;
    width: 88.2%;
  }

  &__hero-arrow {
    position: absolute;
    right: 5%;
    bottom: 6%;
    font-size: clamp(2.25rem, 4vw, 3.75rem);
  }

  &__top-rows {
    display: grid;
    grid-template-rows: 1fr 1fr;
    gap: calc(var(--f-gap) * 0.7);
  }

  &__row {
    display: grid;
    gap: var(--f-gap);
    min-height: 150px;

    &--a {
      grid-template-columns: minmax(0, 328fr) minmax(0, 448fr);
    }

    &--b {
      grid-template-columns: minmax(0, 448fr) minmax(0, 328fr);
    }
  }

  &__multiline {
    white-space: pre-line;
  }

  &__nowrap {
    white-space: nowrap;
  }

  &__logo-script {
    left: 4%;
    top: 20%;
    width: 98%;
  }

  &__logo-mark {
    position: absolute;
    left: 0;
    top: 30%;
  }

  &__mark {
    top: 0;
    height: 100%;

    &--github {
      right: -18%;
    }

    &--discord {
      right: -28%;
    }

    &--login {
      right: -15%;
      top: -12%;
      height: 125%;
    }
  }

  &__games {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--f-gap);
  }

  &__game {
    display: grid;
    gap: var(--f-gap);
  }

  &__game-card {
    aspect-ratio: 448 / 189;
    min-height: 150px;
    width: 100%;
  }

  &__game-icon {
    right: -6%;
    top: -16%;
    height: 133%;
    opacity: 0.5;
    mix-blend-mode: luminosity;
    transform: rotate(0.001deg);
  }

  // Sits above the whole-card link, so it gets its own click target.
  &__play.q-btn {
    position: absolute;
    top: 16px;
    left: 20px;
    z-index: 1;
  }

  &__game-actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--f-gap);
  }

  &__small {
    min-height: 120px;
  }

  &__platform {
    right: -18%;
    top: 0;
    height: 100%;

    &--icon {
      right: -8%;
      font-size: 120px;
      color: #a855f7;
    }
  }

  &__sections {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--f-gap);
  }

  &__section {
    min-height: 100px;
  }

  @media (max-width: $breakpoint-sm-max) {
    &__top,
    &__games {
      grid-template-columns: minmax(0, 1fr);
    }

    &__top-rows {
      gap: var(--f-gap);
    }

    &__game-card {
      aspect-ratio: auto;
      min-height: 170px;
    }

    &__sections {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: $breakpoint-xs-max) {
    &__top-rows {
      grid-template-rows: none;
    }

    &__row {
      min-height: 0;
      grid-auto-rows: minmax(140px, auto);
    }

    &__logo {
      display: none;
    }
  }

  @media (max-width: $breakpoint-xs-max) {
    &__row--a,
    &__row--b {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
