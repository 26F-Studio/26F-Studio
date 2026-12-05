<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { accountApi } from 'boot/axios';
import { useAccountStore } from 'stores/account';
import { useAccountFeedback } from 'utils/account-feedback';
import AccountShell from 'components/AccountShell.vue';
import FeedbackBanners from 'components/FeedbackBanners.vue';
import LogoText from 'components/LogoText.vue';
import { games } from 'constants/games';

interface AuthorizationRequest { requestId: string; product: { id: string; name: string; capabilities: string[] }; deviceLabel: string; redirectUri: string; status: string; expiresAt: string }
const route = useRoute();
const account = useAccountStore();
const { t, locale } = useI18n();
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

const productIcon = computed(() => games.find(game => game.id === request.value?.product.id)?.icon);
const title = computed(() => request.value ? t('site.authorize.title', { product: request.value.product.name }) : t('site.authorize.titlePending'));
</script>

<template>
  <AccountShell :title="title">
    <div class="consent">
      <FeedbackBanners :error="error" :busy="busy" />
      <q-btn v-if="!account.profile && !busy" class="f-btn self-center" color="primary" unelevated no-caps :label="t('account.authorizationLogin')" :to="{ path: '/account/sign-in', query: { next: route.fullPath } }" />
      <template v-if="request">
        <div class="consent__pair" aria-hidden="true">
          <span class="consent__app">
            <img v-if="productIcon" :src="productIcon" alt="" />
            <q-icon v-else name="mdi-controller" size="40px" />
          </span>
          <q-icon name="sync_alt" size="56px" class="f-muted" />
          <span class="consent__app consent__app--studio"><LogoText :rem="3" /></span>
        </div>
        <p class="f-text text-center q-ma-none">
          {{ t('site.authorize.question', { product: request.product.name }) }}<br />
          {{ t('site.authorize.consequence', { product: request.product.name }) }}
        </p>
        <dl class="consent__details">
          <dt>{{ t('account.capabilities') }}</dt>
          <dd>{{ request.product.capabilities.join(', ') }}</dd>
          <dt>{{ t('account.device') }}</dt>
          <dd>{{ request.deviceLabel }}</dd>
          <dt>{{ t('account.callback') }}</dt>
          <dd class="text-break">{{ request.redirectUri }}</dd>
          <dt>{{ t('account.expires') }}</dt>
          <dd>{{ new Date(request.expiresAt).toLocaleString(locale) }}</dd>
        </dl>
        <p class="f-small f-muted text-center q-ma-none">{{ t('account.authorizationNotice') }}</p>
        <q-banner class="f-banner f-banner--note text-center" role="status">{{ t(`account.${status || 'authorizationMissing'}`) }}</q-banner>
        <div v-if="status === 'pending'" class="row justify-center q-gutter-lg">
          <q-btn class="f-btn f-btn--zinc" unelevated no-caps :label="t('account.deny')" :disable="busy" @click="decide(false)" />
          <q-btn class="f-btn" color="primary" unelevated no-caps :label="t('account.approve')" :loading="busy" @click="decide(true)" />
        </div>
        <q-btn v-if="returnUri" class="f-btn self-center" color="primary" unelevated no-caps :href="returnUri" :label="t('account.returnProduct')" />
      </template>
      <q-btn v-else-if="account.profile && !busy" class="f-btn f-btn--zinc self-center" unelevated no-caps :label="t('account.retry')" @click="load" />
    </div>
  </AccountShell>
</template>

<style scoped lang="scss">
.consent {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 22px;
  max-width: 34rem;
  min-height: 100%;
  margin: 0 auto;

  &__pair {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 28px;
  }

  &__app {
    display: grid;
    place-items: center;
    width: 76px;
    height: 76px;
    overflow: hidden;
    border-radius: 22%;
    background: #fff;
    box-shadow: 0 18px 50px rgba(18, 20, 34, 0.25);

    img {
      width: 100%;
    }

    &--studio {
      color: var(--f-blue);
    }
  }

  &__details {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 8px 18px;
    margin: 0;
    padding: 18px 22px;
    border-radius: 20px;
    background: var(--f-tint);
    font-size: 1rem;

    dt {
      font-weight: 900;
    }

    dd {
      margin: 0;
    }
  }
}
</style>
