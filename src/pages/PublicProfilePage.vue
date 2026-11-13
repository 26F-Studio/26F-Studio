<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { accountApi } from 'boot/axios';
import type { PublicProfile } from 'stores/account';
import { avatarUrl } from 'utils/service-origins';
import { useAccountFeedback } from 'utils/account-feedback';

const route = useRoute();
const { t } = useI18n();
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
  <q-page padding class="flex flex-center"><q-card bordered flat class="q-pa-lg full-width" style="max-width: 36rem">
    <h1 class="text-h5 q-mt-none">{{ t('account.publicProfile') }}</h1>
    <q-linear-progress v-if="busy" indeterminate />
    <q-banner v-if="error" role="alert" class="bg-negative text-white">{{ error }}</q-banner>
    <template v-if="profile"><q-avatar size="96px"><img v-if="profile.avatarUrl" :src="avatarUrl(profile.avatarUrl)" alt="" /><q-icon v-else name="person" /></q-avatar><h2 class="text-h6">{{ profile.name }}</h2><p class="text-pre-wrap">{{ profile.motto }}</p><p>{{ t('account.region') }}: {{ profile.region || '—' }}</p></template>
    <q-btn v-if="error" flat :label="t('account.retry')" @click="load" />
  </q-card></q-page>
</template>
