<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { accountApi } from 'boot/axios';
import { useAccountStore } from 'stores/account';
import { useAccountFeedback } from 'utils/account-feedback';

interface AuthorizationRequest { requestId: string; product: { id: string; name: string; capabilities: string[] }; deviceLabel: string; redirectUri: string; status: string; expiresAt: string }
const route = useRoute();
const account = useAccountStore();
const { t } = useI18n();
const { busy, error, run } = useAccountFeedback();
const request = ref<AuthorizationRequest | null>(null);
const now = ref(Date.now());
const returnUri = ref('');
const status = computed(() => request.value?.status === 'pending' && new Date(request.value.expiresAt).getTime() <= now.value ? 'expired' : request.value?.status);
let timer: number | undefined;
let poll: number | undefined;

async function fetchRequest() {
  const { data } = await accountApi.get<AuthorizationRequest>(`/v1/authorization/requests/${encodeURIComponent(String(route.params.requestId))}`);
  request.value = data;
}
async function load() {
  await run(async () => { await account.load(); if (account.profile) await fetchRequest(); });
}
async function decide(approved: boolean) {
  await run(async () => {
    const { data } = await accountApi.post<{ redirectUri: string }>(`/v1/authorization/requests/${encodeURIComponent(String(route.params.requestId))}/decision`, { approved });
    returnUri.value = data.redirectUri;
    // Callback destination is supplied only by the server's registered request binding.
    const callback = new URL(data.redirectUri);
    const registered = new URL(request.value!.redirectUri);
    if (callback.protocol !== registered.protocol || callback.host !== registered.host || callback.pathname !== registered.pathname) throw new Error(t('account.authorizationError'));
    window.location.assign(callback.href);
  });
}
onMounted(async () => {
  await load();
  timer = window.setInterval(() => { now.value = Date.now(); }, 1000);
  poll = window.setInterval(() => {
    if (!busy.value && account.profile && status.value === 'pending') void run(fetchRequest);
  }, 3000);
});
watch(() => route.params.requestId, () => { request.value = null; returnUri.value = ''; void load(); });
onUnmounted(() => { clearInterval(timer); clearInterval(poll); });
</script>

<template>
  <q-page padding class="flex flex-center"><q-card flat bordered class="q-pa-lg full-width" style="max-width: 38rem">
    <h1 class="text-h5 q-mt-none">{{ t('account.authorize') }}</h1>
    <q-banner v-if="error" class="bg-negative text-white q-mb-md" role="alert">{{ error }}</q-banner>
    <q-linear-progress v-if="busy" indeterminate />
    <q-btn v-if="!account.profile && !busy" color="primary" :label="t('account.authorizationLogin')" :to="{ path: '/account/sign-in', query: { next: route.fullPath } }" />
    <template v-if="request">
      <p>{{ t('account.authorizationNotice') }}</p><h2 class="text-h6">{{ request.product.name }}</h2>
      <q-list><q-item><q-item-section><q-item-label>{{ t('account.device') }}</q-item-label><q-item-label caption>{{ request.deviceLabel }}</q-item-label></q-item-section></q-item><q-item><q-item-section><q-item-label>{{ t('account.capabilities') }}</q-item-label><q-item-label caption>{{ request.product.capabilities.join(', ') }}</q-item-label></q-item-section></q-item><q-item><q-item-section><q-item-label>{{ t('account.callback') }}</q-item-label><q-item-label caption class="text-break">{{ request.redirectUri }}</q-item-label></q-item-section></q-item><q-item><q-item-section><q-item-label>{{ t('account.expires') }}</q-item-label><q-item-label caption>{{ new Date(request.expiresAt).toLocaleString() }}</q-item-label></q-item-section></q-item></q-list>
      <q-banner class="q-my-md" role="status">{{ t(`account.${status || 'authorizationMissing'}`) }}</q-banner>
      <div v-if="status === 'pending'" class="row q-gutter-md"><q-btn color="primary" :label="t('account.approve')" :loading="busy" @click="decide(true)" /><q-btn outline color="negative" :label="t('account.deny')" :disable="busy" @click="decide(false)" /></div>
      <q-btn v-if="returnUri" :href="returnUri" :label="t('account.returnProduct')" color="primary" />
    </template>
    <q-btn v-else-if="account.profile && !busy" outline :label="t('account.retry')" @click="load" />
  </q-card></q-page>
</template>
