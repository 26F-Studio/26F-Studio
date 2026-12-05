<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import { githubOrg } from 'constants/games';
import { discordUrl, giteeUrl, linkProps, navigation } from 'constants/navigation';

const { t } = useI18n();
const year = new Date().getFullYear();
const channels = [
  { key: 'discord', icon: 'mdi-forum', href: discordUrl },
  { key: 'github', icon: 'mdi-github', href: githubOrg },
  { key: 'gitee', icon: 'mdi-git', href: giteeUrl },
];
</script>

<template>
  <footer class="site-footer">
    <div class="site-footer__grid">
      <section class="site-footer__connect">
        <h2 class="f-h4">{{ t('site.footer.connect') }}</h2>
        <a v-for="channel in channels" :key="channel.key" class="site-footer__channel" v-bind="linkProps(channel)">
          <q-icon :name="channel.icon" size="26px" />
          {{ t(`site.footer.${channel.key}`) }}
        </a>
      </section>
      <nav v-for="group in navigation" :key="group.key" :aria-label="t(`site.nav.${group.key}.label`)">
        <router-link class="f-title site-footer__heading" :to="group.to">{{ t(`site.nav.${group.key}.label`) }}</router-link>
        <component :is="item.to ? 'router-link' : 'a'" v-for="item in group.items" :key="item.key" class="site-footer__link" v-bind="linkProps(item)">
          {{ t(`site.nav.${group.key}.items.${item.key}.label`) }}
        </component>
      </nav>
    </div>
    <p class="f-small f-muted q-ma-none">{{ t('site.footer.copyright', { year }) }}</p>
  </footer>
</template>

<style scoped lang="scss">
.site-footer {
  padding: 32px clamp(16px, 6.6vw, 96px) 18px;
  display: flex;
  flex-direction: column;
  gap: 28px;
  margin-top: auto;

  a {
    display: block;
    color: inherit;
    text-decoration: none;

    &:hover,
    &:focus-visible {
      text-decoration: underline;
    }
  }

  &__grid {
    display: grid;
    grid-template-columns: 2fr repeat(4, 1fr);
    gap: 32px 36px;

    @media (max-width: $breakpoint-sm-max) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  &__connect {
    @media (max-width: $breakpoint-sm-max) {
      grid-column: 1 / -1;
    }
  }

  &__channel {
    display: flex !important;
    align-items: center;
    gap: 12px;
    margin-top: 14px;
    font-size: 1.125rem;
  }

  &__heading {
    margin: 8px 0 14px;
    font-weight: 700;
  }

  &__link {
    margin-top: 10px;
    font-size: 1rem;
  }
}
</style>
