<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import AccountShell from 'components/AccountShell.vue';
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
  <AccountShell :title="t('account.authorize')">
    <div class="callback">
      <q-icon :name="result === 'callbackComplete' ? 'check_circle' : 'info'" size="72px" :color="result === 'callbackComplete' ? 'positive' : 'primary'" />
      <p class="f-text q-ma-none" role="status">{{ t(`account.${result}`) }}</p>
      <q-btn class="f-btn" color="primary" unelevated no-caps to="/account/cloud" :label="t('account.cloud')" />
    </div>
  </AccountShell>
</template>

<style scoped lang="scss">
.callback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 22px;
  max-width: 30rem;
  min-height: 100%;
  margin: 0 auto;
  text-align: center;
}
</style>
