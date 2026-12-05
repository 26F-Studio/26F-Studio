<script setup lang="ts">
import { copyToClipboard } from 'quasar';
import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { accountApi } from 'boot/axios';
import AccountShell from 'components/AccountShell.vue';
import FeedbackBanners from 'components/FeedbackBanners.vue';
import { useAccountStore } from 'stores/account';
import type { PublicProfile } from 'stores/account';
import { avatarUrl } from 'utils/service-origins';
import { useAccountFeedback } from 'utils/account-feedback';

const route = useRoute();
const { t } = useI18n();
const account = useAccountStore();
const profile = ref<PublicProfile | null>(null);
const { busy, error, run } = useAccountFeedback();
async function load() {
  profile.value = null;
  await run(async () => {
    const { data } = await accountApi.get<PublicProfile>(`/v1/profiles/${encodeURIComponent(String(route.params.userId))}`);
    profile.value = data;
  });
}
onMounted(load);
watch(() => route.params.userId, load);
</script>

<template>
  <AccountShell :title="t('account.publicProfile')" flush>
    <div class="profile__banner" />
    <div class="profile__body">
      <template v-if="profile">
        <q-avatar rounded size="160px" class="profile__avatar">
          <img v-if="profile.avatarUrl" :src="avatarUrl(profile.avatarUrl)" alt="" />
          <q-icon v-else name="person" />
        </q-avatar>
        <h2 class="f-h3 text-break">{{ profile.name }}</h2>
        <button type="button" class="f-link f-small self-start text-break" :aria-label="t('site.account.userId')" @click="copyToClipboard(profile.id)">
          {{ profile.id }} <q-icon name="content_copy" />
        </button>
        <p v-if="profile.motto" class="f-text text-pre-wrap text-break q-ma-none">{{ profile.motto }}</p>
        <div class="f-text"><q-icon name="mdi-map-marker" class="f-muted" /> {{ t('account.region') }}: {{ profile.region || '—' }}</div>
        <q-btn v-if="account.profile?.id === profile.id" class="f-btn self-start q-mt-md" color="primary" unelevated no-caps to="/account" :label="t('account.back')" />
      </template>
      <FeedbackBanners :error="error" :busy="busy" />
      <q-btn v-if="error" class="f-btn f-btn--zinc self-start" unelevated no-caps :label="t('account.retry')" @click="load" />
    </div>
  </AccountShell>
</template>

<style scoped lang="scss">
.profile {
  &__banner {
    height: 130px;
    background: var(--f-blue);
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 0 clamp(20px, 5vw, 50px) clamp(24px, 5vw, 50px);
    margin-top: -80px;
  }

  &__avatar {
    border-radius: var(--f-radius);
    background: #bbb;
    color: var(--f-ink);
    margin-bottom: 14px;
  }
}
</style>
