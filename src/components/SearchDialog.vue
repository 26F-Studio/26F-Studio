<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { linkProps, navigation } from 'constants/navigation';

const open = defineModel<boolean>({ default: false });
const { t } = useI18n();
const query = ref('');

const entries = computed(() => navigation.flatMap(group => group.items.map(item => ({
  item,
  group: t(`site.nav.${group.key}.label`),
  label: t(`site.nav.${group.key}.items.${item.key}.label`),
  description: t(`site.nav.${group.key}.items.${item.key}.description`),
}))));
const results = computed(() => {
  // The clear button sets the model to null.
  const words = (query.value ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  return entries.value.filter(entry => {
    const haystack = `${entry.group} ${entry.label} ${entry.description}`.toLowerCase();
    return words.every(word => haystack.includes(word));
  });
});
</script>

<template>
  <q-dialog v-model="open" position="top" @hide="query = ''">
    <q-card class="search">
      <q-input v-model="query" borderless autofocus clearable class="search__input" :placeholder="t('site.nav.searchPlaceholder')" :aria-label="t('site.nav.search')">
        <template #prepend><q-icon name="search" /></template>
      </q-input>
      <q-separator />
      <q-list class="search__results">
        <q-item v-for="entry in results" :key="`${entry.group}/${entry.item.key}`" v-close-popup clickable v-bind="linkProps(entry.item)">
          <q-item-section avatar><q-icon :name="entry.item.icon" /></q-item-section>
          <q-item-section>
            <q-item-label class="text-weight-bold">{{ entry.label }}</q-item-label>
            <q-item-label caption>{{ entry.description }}</q-item-label>
          </q-item-section>
          <q-item-section side><span class="f-chip">{{ entry.group }}</span></q-item-section>
        </q-item>
        <q-item v-if="!results.length">
          <q-item-section class="f-muted">{{ t('site.nav.searchEmpty', { query: query ?? '' }) }}</q-item-section>
        </q-item>
      </q-list>
    </q-card>
  </q-dialog>
</template>

<style scoped lang="scss">
.search {
  width: min(640px, calc(100vw - 32px));
  margin-top: 72px;
  border-radius: 24px;
  background: var(--f-menu);
  color: var(--f-text);
  box-shadow: var(--f-shadow);

  &__input {
    padding: 6px 20px;
    font-size: 1.125rem;
  }

  &__results {
    max-height: min(60vh, 520px);
    overflow-y: auto;
    padding: 8px;

    .q-item {
      border-radius: 16px;
    }
  }
}
</style>
