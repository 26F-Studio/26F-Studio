<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

import { bus } from 'boot/bus';
import LogoText from 'components/LogoText.vue';
import SearchDialog from 'components/SearchDialog.vue';
import { linkProps, navigation } from 'constants/navigation';
import { useAccountStore } from 'stores/account';
import { locales, themeModes, useSettingsStore } from 'stores/settings';
import { avatarUrl } from 'utils/service-origins';

defineProps<{ mobile?: boolean }>();

const { t } = useI18n();
const route = useRoute();
const account = useAccountStore();
const searching = ref(false);
const settings = useSettingsStore();
const themeIcon = computed(() => themeModes.find(mode => mode.value === settings.darkMode)?.icon ?? 'brightness_auto');
</script>

<template>
  <q-header class="site-header" :class="{ 'site-header--blue': route.meta.tone === 'blue' }">
    <q-toolbar class="site-header__bar">
      <q-btn v-if="mobile" flat round icon="menu" :aria-label="t('site.nav.menu')" @click="bus.emit('drawer', 'toggle', 'left')" />
      <q-btn flat no-caps no-wrap padding="4px 8px" to="/home" :aria-label="t('site.nav.home')">
        <LogoText :rem="2" />
      </q-btn>
      <q-space />
      <nav v-if="!mobile" class="row no-wrap items-center">
        <q-btn
          v-for="group in navigation"
          :key="group.key"
          flat
          no-caps
          no-wrap
          class="site-header__link"
          icon-right="expand_more"
          :label="t(`site.nav.${group.key}.label`)"
        >
          <q-menu class="site-menu" anchor="bottom middle" self="top middle">
            <q-list class="site-header__menu">
              <q-item v-for="item in group.items" :key="item.key" v-close-popup clickable v-bind="linkProps(item)">
                <q-item-section avatar><q-icon :name="item.icon" /></q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-bold">{{ t(`site.nav.${group.key}.items.${item.key}.label`) }}</q-item-label>
                  <q-item-label caption>{{ t(`site.nav.${group.key}.items.${item.key}.description`) }}</q-item-label>
                </q-item-section>
                <q-item-section v-if="item.href" side><q-icon name="r_arrow_outward" size="xs" /></q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </nav>
      <q-btn flat round icon="search" :aria-label="t('site.nav.search')" @click="searching = true" />
      <q-btn flat round icon="translate" :aria-label="t('site.settings.language')">
        <q-menu class="site-menu" anchor="bottom right" self="top right">
          <q-list class="site-header__menu site-header__menu--compact">
            <q-item v-for="option in locales" :key="option.value" v-close-popup clickable :lang="option.value" :active="settings.locale === option.value" @click="settings.locale = option.value">
              <q-item-section class="text-weight-bold">{{ option.label }}</q-item-section>
              <q-item-section v-if="settings.locale === option.value" side><q-icon name="check" color="primary" /></q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
      <q-btn flat round :icon="themeIcon" class="q-mr-xs" :aria-label="t('site.settings.theme')">
        <q-menu class="site-menu" anchor="bottom right" self="top right">
          <q-list class="site-header__menu site-header__menu--compact">
            <q-item v-for="mode in themeModes" :key="mode.key" v-close-popup clickable :active="settings.darkMode === mode.value" @click="settings.darkMode = mode.value">
              <q-item-section avatar><q-icon :name="mode.icon" /></q-item-section>
              <q-item-section class="text-weight-bold">{{ t(`site.settings.themes.${mode.key}`) }}</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
      <q-btn v-if="account.profile" flat no-caps no-wrap class="site-header__link" to="/account" :aria-label="t('site.nav.account')">
        <q-avatar size="32px" class="site-header__avatar">
          <img v-if="account.profile.avatarUrl" :src="avatarUrl(account.profile.avatarUrl)" alt="" />
          <q-icon v-else name="person" />
        </q-avatar>
        <span v-if="!mobile" class="q-ml-sm ellipsis site-header__name">{{ account.profile.name }}</span>
      </q-btn>
      <q-btn v-else-if="mobile" flat round icon="login" to="/account/sign-in" :aria-label="t('site.nav.signIn')" />
      <q-btn v-else flat no-caps no-wrap class="site-header__link" to="/account/sign-in" :label="t('site.nav.signIn')" />
    </q-toolbar>
    <SearchDialog v-model="searching" />
  </q-header>
</template>

<style lang="scss">
.site-header {
  background: var(--f-header);
  backdrop-filter: blur(14px);
  color: var(--f-text);

  &--blue {
    background: var(--f-blue);
    color: #fff;
  }

  &__bar {
    min-height: 76px;
    padding: 0 var(--f-edge);
  }

  &__link.q-btn {
    font-size: 1.125rem;
    font-weight: 500;
    border-radius: 999px;
    padding: 6px 12px;

    .q-icon.on-right {
      margin-left: 4px;
      font-size: 1.25rem;
    }
  }

  &__menu {
    min-width: 300px;

    &--compact {
      min-width: 200px;
    }

    .q-item {
      border-radius: 16px;
      padding: 10px 14px;
    }
  }

  &__avatar {
    background: var(--f-zinc);
  }

  &__name {
    max-width: 12rem;
  }
}
</style>
