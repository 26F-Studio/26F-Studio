<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import { githubOrg } from 'constants/games';
import { discordUrl } from 'constants/navigation';

const { t } = useI18n();
</script>

<template>
  <q-page class="site-page about">
    <section class="about__top">
      <header class="f-card f-card--blue f-pagehead">
        <h1 class="f-h2">{{ t('site.about.title') }}</h1>
        <p class="f-text">{{ t('site.about.lead') }}</p>
      </header>
      <div class="f-card f-card--blue about__slogan">
        <img src="~assets/images/playUnderstandJoy.svg" :alt="t('site.home.heroAlt')" />
      </div>
    </section>
    <section class="f-card f-card--paper about__body">
      <p class="f-text f-prose">{{ t('site.about.body') }}</p>
    </section>
    <section class="about__tiles">
      <div class="f-card f-card--purple about__join">
        <h2 class="f-h4">{{ t('site.about.join') }}</h2>
        <p class="f-text q-my-sm">{{ t('site.about.joinBody') }}</p>
        <div class="row q-gutter-md">
          <q-btn class="f-btn f-btn--white" unelevated no-caps icon="mdi-github" :href="githubOrg" target="_blank" rel="noopener noreferrer" :label="t('site.about.contribute')" />
          <q-btn class="f-btn" outline no-caps color="white" icon="mdi-forum" :href="discordUrl" target="_blank" rel="noopener noreferrer" :label="t('site.about.chat')" />
        </div>
      </div>
      <router-link to="/games" class="f-card f-card--sky f-card--link about__tile">
        <span class="f-card__label f-h4">{{ t('site.about.games') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
      </router-link>
      <router-link to="/about/brand" class="f-card f-card--sky f-card--link about__tile">
        <span class="f-card__label f-h4">{{ t('site.about.brand') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
      </router-link>
    </section>
  </q-page>
</template>

<style scoped lang="scss">
.about {
  &__top {
    display: grid;
    grid-template-columns: minmax(0, 808fr) minmax(0, 568fr);
    gap: var(--f-gap);
  }

  &__slogan {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 28px 40px;

    img {
      width: 100%;
      max-width: 420px;
    }
  }

  &__body {
    padding: clamp(24px, 4vw, 44px);
  }

  &__tiles {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--f-gap);
  }

  &__join {
    padding: 28px;
  }

  &__tile {
    min-height: 120px;
  }

  @media (max-width: $breakpoint-sm-max) {
    &__top,
    &__tiles {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
