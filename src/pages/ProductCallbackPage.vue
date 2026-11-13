<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { tesseraIssuer } from 'utils/service-origins';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const result = ref('callbackOrphan');
const terminalErrors: Record<string, string> = { access_denied: 'denied', expired: 'expired', cancelled: 'cancelled' };
onMounted(async () => {
  const { code, state, error, issuer } = route.query;
  if (window.opener && typeof state === 'string' && issuer === tesseraIssuer && (typeof code === 'string' || typeof error === 'string')) {
    window.opener.postMessage({ type: '26f-product-callback', code, state, error, issuer }, window.location.origin);
    result.value = typeof error === 'string' ? (terminalErrors[error] || 'authorizationError') : 'callbackComplete';
  }
  // Single-use codes are not left in browser history or referrers.
  await router.replace({ path: '/account/product-callback', query: {} });
});
</script>

<template>
  <q-page padding class="flex flex-center"><q-card flat bordered class="q-pa-lg" style="max-width: 36rem"><h1 class="text-h5">{{ t('account.authorize') }}</h1><p role="status">{{ t(`account.${result}`) }}</p><q-btn to="/account/cloud" color="primary" :label="t('account.cloud')" /></q-card></q-page>
</template>
