<script setup lang="ts">
import { useQuasar } from 'quasar';
import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { bus } from 'boot/bus';
import { useAccountStore } from 'stores/account';

const route = useRoute();
const { screen } = useQuasar();
const account = useAccountStore();
const leftDrawerOpen = ref(false);

bus.on('drawer', (action, position) => {
  if (position !== 'left') return;
  leftDrawerOpen.value = action === 'toggle' ? !leftDrawerOpen.value : action === 'open';
});

// The header shows the signed-in identity on every page. Being signed out or
// offline is an ordinary outcome here; account pages report their own errors.
onMounted(() => {
  if (!account.profile && !account.loading) void account.load().catch(() => undefined);
});
</script>

<template>
  <q-layout view="hHh lpR fff" class="site">
    <router-view :mobile="screen.lt.md" name="header" />
    <router-view :model-value="leftDrawerOpen && screen.lt.md" name="leftDrawer" />
    <q-page-container class="site-main">
      <router-view :key="route.path" />
      <router-view name="footer" />
    </q-page-container>
  </q-layout>
</template>
