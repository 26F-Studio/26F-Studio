<script setup lang="ts">
// Landing page of a navigation group: every destination as a card.
import { useI18n } from 'vue-i18n';

import { linkProps, navigation, NavGroup } from 'constants/navigation';

const props = defineProps<{ section: NavGroup['key'] }>();
const { t } = useI18n();
// Routes are generated from the navigation map, so the lookup cannot miss.
const group = navigation.find(item => item.key === props.section)!;
</script>

<template>
  <q-page class="site-page">
    <header class="f-card f-card--blue f-pagehead">
      <h1 class="f-h2">{{ t(`site.nav.${group.key}.label`) }}</h1>
      <p class="f-text">{{ t(`site.nav.${group.key}.description`) }}</p>
    </header>
    <div class="section-grid">
      <component
        :is="item.to ? 'router-link' : 'a'"
        v-for="item in group.items"
        :key="item.key"
        class="f-card f-card--sky f-card--link section-card"
        v-bind="linkProps(item)"
      >
        <q-icon class="f-card__art section-card__art" :name="item.icon" />
        <h2 class="f-h4">{{ t(`site.nav.${group.key}.items.${item.key}.label`) }} <q-icon name="r_arrow_outward" class="f-arrow" /></h2>
        <p class="f-text q-ma-none">{{ t(`site.nav.${group.key}.items.${item.key}.description`) }}</p>
      </component>
    </div>
  </q-page>
</template>

<style scoped lang="scss">
.section-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: var(--f-gap);
}

.section-card {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: 8px;
  min-height: 200px;
  padding: 24px;

  &__art {
    right: -16px;
    top: -16px;
    font-size: 168px;
    color: #fff;
    opacity: 0.55;
  }
}
</style>
