<script setup lang="ts">
import { useSettingsStore } from 'stores/settings';
import { onMounted, onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { updateAvailable, applyWebsiteUpdate } from 'utils/pwa-update';
import { accountRetrySeconds } from 'utils/account-rate-limit';

const { t } = useI18n();
const online = ref(navigator.onLine);
function updateOnline() { online.value = navigator.onLine; }
onMounted(() => {
  window.addEventListener('online', updateOnline);
  window.addEventListener('offline', updateOnline);
});
onUnmounted(() => {
  window.removeEventListener('online', updateOnline);
  window.removeEventListener('offline', updateOnline);
});

const { applyDarkMode } = useSettingsStore();

applyDarkMode();
</script>
<template>
  <router-view />
  <q-banner v-if="accountRetrySeconds" class="fixed-top bg-warning text-black" style="z-index: 10001" role="status">
    {{ t('account.rateLimit', { seconds: accountRetrySeconds }) }}
  </q-banner>
  <q-banner v-if="updateAvailable" class="fixed-bottom bg-primary text-white" style="z-index: 10000" role="status">
    {{ t('account.update') }}
    <template #action><q-btn flat :label="t('account.reload')" @click="applyWebsiteUpdate" /></template>
  </q-banner>
  <q-banner v-if="!online" class="fixed-bottom bg-warning text-black" style="z-index: 9999" role="status">{{ t('account.offline') }}</q-banner>
</template>
