<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';
import { useProductStore } from 'stores/product';
import { useAccountFeedback } from 'utils/account-feedback';

interface CloudVersion { id: string; revision: number; createdAt: string; bytes: number }
interface CloudPayload extends CloudVersion { data: unknown }
interface CloudState { revision: number; versions: CloudVersion[]; latest?: { id: string; revision: number; data: unknown } }
const product = useProductStore();
const { t } = useI18n();
const $q = useQuasar();
const { busy, error, message, run } = useAccountFeedback();
const cloud = ref<CloudState | null>(null);
const file = ref<File | null>(null);
const pendingData = ref<unknown>(undefined);
const conflict = ref(false);
const identity = ref<{ subject: string; name?: string } | null>(null);

function clear() { cloud.value = null; file.value = null; pendingData.value = undefined; conflict.value = false; identity.value = null; }
window.addEventListener('product-session-cleared', clear);
onUnmounted(() => { window.removeEventListener('product-session-cleared', clear); void product.cancelAuthorization().catch(() => undefined); clear(); });

async function loadCloud() {
  const [owner, state] = await Promise.all([product.request<{ subject: string; name?: string }>('/identity'), product.request<CloudState>('/cloud')]);
  identity.value = owner; cloud.value = state;
}
async function connect(existing = false) {
  await run(async () => { if (existing) await product.refresh(); else await product.authorize(); await loadCloud(); });
}
async function disconnect() { await run(async () => { await product.logout(); clear(); }); }
async function refresh() { await run(loadCloud); }

function download(data: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; document.body.append(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}
async function downloadVersion(version: CloudVersion) {
  await run(async () => { const payload = await product.request<CloudPayload>(`/cloud/${encodeURIComponent(version.id)}`); download(payload.data, `techmino-cloud-revision-${version.revision}.json`); });
}

async function writeVersion(data: unknown) {
  if (!cloud.value) throw new Error(t('account.cloudNoSession'));
  try {
    await product.request('/cloud', { method: 'POST', body: { expectedRevision: cloud.value.revision, data } });
    pendingData.value = undefined; conflict.value = false; file.value = null;
    await loadCloud();
    message.value = t('account.cloudSaved');
  } catch (cause) {
    const failure = cause as Error & { status?: number; data?: { revision?: number; versions?: CloudVersion[]; error?: { code?: string } } };
    if (failure.status === 409 && failure.data?.error?.code === 'REVISION_CONFLICT') {
      pendingData.value = data;
      conflict.value = true;
      await loadCloud();
      return;
    }
    throw cause;
  }
}
async function upload() {
  await run(async () => {
    if (!file.value || file.value.size > 1024 * 1024) throw new Error(t('account.cloudInvalid'));
    let data: unknown;
    try { data = JSON.parse(await file.value.text()); } catch { throw new Error(t('account.cloudInvalid')); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(t('account.cloudInvalid'));
    await writeVersion(data);
  });
}
async function retryPending() {
  await run(async () => { if (pendingData.value === undefined) return; await writeVersion(pendingData.value); });
}
function discard() { pendingData.value = undefined; conflict.value = false; file.value = null; }
async function restore(version: CloudVersion) {
  const approved = await new Promise<boolean>(resolve => {
    $q.dialog({ title: t('account.confirmAction'), message: t('account.cloudRestoreConfirm'), cancel: true, persistent: true }).onOk(() => resolve(true)).onCancel(() => resolve(false)).onDismiss(() => resolve(false));
  });
  if (!approved) return;
  await run(async () => {
    if (cloud.value?.latest) download(cloud.value.latest.data, `techmino-before-cloud-restore-revision-${cloud.value.revision}.json`);
    const selected = await product.request<CloudPayload>(`/cloud/${encodeURIComponent(version.id)}`);
    await writeVersion(selected.data);
  });
}
</script>

<template>
  <q-page padding class="q-mx-auto" style="max-width: 64rem">
    <h1 class="text-h4">{{ t('account.cloud') }}</h1><p>{{ t('account.cloudNotice') }}</p>
    <q-banner v-if="error" role="alert" class="bg-negative text-white q-mb-md">{{ error }}</q-banner>
    <q-banner v-if="message" role="status" class="bg-positive text-white q-mb-md">{{ message }}</q-banner>
    <q-linear-progress v-if="busy" indeterminate class="q-mb-md" />
    <div v-if="!cloud" class="row q-gutter-md"><q-btn color="primary" :label="t('account.cloudConnect')" :disable="busy" @click="connect(false)" /><q-btn outline :label="t('account.cloudReconnect')" :disable="busy" @click="connect(true)" /></div>
    <div v-if="product.authorizing" class="q-my-md"><p>{{ t('account.consentRequired') }}</p><q-btn outline :label="t('account.cancel')" @click="product.cancelAuthorization().catch(() => undefined)" /></div>
    <template v-if="cloud">
      <q-card bordered flat class="q-mb-lg"><q-card-section><p>{{ t('account.cloudOwner') }}: {{ identity?.name || product.session?.user.name }} ({{ identity?.subject }})</p><p>{{ t('account.cloudRevision') }}: {{ cloud.revision }}</p><div class="row q-gutter-sm"><q-btn outline :label="t('account.refresh')" :disable="busy" @click="refresh" /><q-btn outline color="negative" :label="t('account.cloudDisconnect')" :disable="busy" @click="disconnect" /></div></q-card-section></q-card>
      <q-banner v-if="conflict" role="alert" class="bg-warning text-black q-mb-lg"><p>{{ t('account.cloudConflict') }}</p><div class="row q-gutter-sm"><q-btn outline :label="t('account.cloudReplace')" :disable="busy" @click="retryPending" /><q-btn flat :label="t('account.cloudDiscard')" :disable="busy" @click="discard" /></div></q-banner>
      <q-card bordered flat class="q-mb-lg"><q-card-section><q-form class="q-gutter-md" @submit="upload"><q-file v-model="file" accept=".json,application/json" :max-file-size="1048576" :label="t('account.cloudUpload')" :disable="busy || conflict" outlined /><q-btn type="submit" color="primary" :label="t('account.cloudUploadAction')" :loading="busy" :disable="!file || conflict" /></q-form></q-card-section></q-card>
      <q-card bordered flat><q-card-section><h2 class="text-h6 q-mt-none">{{ t('account.cloudVersions') }}</h2><p>{{ t('account.cloudRestoreNotice') }}</p><p v-if="!cloud.versions.length">{{ t('account.cloudEmpty') }}</p><q-list separator><q-item v-for="version in cloud.versions" :key="version.id"><q-item-section><q-item-label>{{ t('account.cloudRevision') }} {{ version.revision }}</q-item-label><q-item-label caption>{{ new Date(version.createdAt).toLocaleString() }} · {{ version.bytes.toLocaleString() }} B</q-item-label></q-item-section><q-item-section side><div class="row q-gutter-sm"><q-btn flat icon="download" :label="t('account.cloudDownload')" :disable="busy" @click="downloadVersion(version)" /><q-btn flat :label="t('account.cloudRestore')" :disable="busy || conflict || version.revision === cloud.revision" @click="restore(version)" /></div></q-item-section></q-item></q-list></q-card-section></q-card>
    </template>
  </q-page>
</template>
