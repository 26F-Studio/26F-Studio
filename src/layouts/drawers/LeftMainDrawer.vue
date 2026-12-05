<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import { bus } from 'boot/bus';
import { linkProps, navigation } from 'constants/navigation';

const { t } = useI18n();
const close = () => bus.emit('drawer', 'close', 'left');
</script>

<template>
  <q-drawer
    behavior="mobile"
    overlay
    side="left"
    class="site-drawer"
    :width="320"
    @show="bus.emit('drawer', 'open', 'left')"
    @hide="close"
  >
    <q-list padding>
      <q-item clickable to="/home" exact @click="close">
        <q-item-section avatar><q-icon name="home" /></q-item-section>
        <q-item-section class="f-strong">{{ t('site.nav.home') }}</q-item-section>
      </q-item>
      <template v-for="group in navigation" :key="group.key">
        <q-separator spaced />
        <q-item clickable :to="group.to" exact @click="close">
          <q-item-section class="f-strong">{{ t(`site.nav.${group.key}.label`) }}</q-item-section>
          <q-item-section side><q-icon name="chevron_right" /></q-item-section>
        </q-item>
        <q-item v-for="item in group.items" :key="item.key" clickable v-bind="linkProps(item)" @click="close">
          <q-item-section avatar><q-icon :name="item.icon" /></q-item-section>
          <q-item-section>{{ t(`site.nav.${group.key}.items.${item.key}.label`) }}</q-item-section>
          <q-item-section v-if="item.href" side><q-icon name="r_arrow_outward" size="xs" /></q-item-section>
        </q-item>
      </template>
    </q-list>
  </q-drawer>
</template>

<style lang="scss">
// Quasar puts the class on the drawer's scrolling content element.
.site-drawer {
  background: var(--f-menu);
  color: var(--f-text);

  .q-item {
    margin: 0 8px;
    border-radius: 16px;
  }
}
</style>
