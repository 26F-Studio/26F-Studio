<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useQuasar } from 'quasar';
import { useProductStore } from 'stores/product';
import { useAccountFeedback } from 'utils/account-feedback';
import AccountShell from 'components/AccountShell.vue';
import FeedbackBanners from 'components/FeedbackBanners.vue';

interface CloudVersion { id: string; revision: number; createdAt: string; bytes: number }
interface CloudPayload extends CloudVersion { data: unknown }
interface CloudState { revision: number; versions: CloudVersion[]; latest?: { id: string; revision: number; data: unknown } }
const product = useProductStore();
const { t, locale } = useI18n();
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
  <AccountShell :title="t('account.cloud')">
    <template v-if="cloud" #actions>
      <q-btn flat round icon="refresh" :disable="busy" :aria-label="t('account.refresh')" @click="refresh"><q-tooltip>{{ t('account.refresh') }}</q-tooltip></q-btn>
    </template>

    <div class="cloud">
      <p class="f-text q-ma-none">{{ t('account.cloudNotice') }}</p>
      <FeedbackBanners :error="error" :message="message" :busy="busy" />
      <div v-if="!cloud" class="row q-gutter-md">
        <q-btn class="f-btn" color="primary" unelevated no-caps icon="mdi-cloud-lock" :label="t('account.cloudConnect')" :disable="busy" @click="connect(false)" />
        <q-btn class="f-btn f-btn--zinc" unelevated no-caps :label="t('account.cloudReconnect')" :disable="busy" @click="connect(true)" />
      </div>
      <q-banner v-if="product.authorizing" class="f-banner f-banner--note" role="status">
        {{ t('account.consentRequired') }}
        <template #action><q-btn flat no-caps color="primary" :label="t('account.cancel')" @click="product.cancelAuthorization().catch(() => undefined)" /></template>
      </q-banner>
      <template v-if="cloud">
        <q-banner v-if="conflict" role="alert" class="f-banner bg-warning text-black">
          {{ t('account.cloudConflict') }}
          <template #action>
            <q-btn flat no-caps :label="t('account.cloudReplace')" :disable="busy" @click="retryPending" />
            <q-btn flat no-caps :label="t('account.cloudDiscard')" :disable="busy" @click="discard" />
          </template>
        </q-banner>
        <q-form class="cloud__upload" @submit="upload">
          <q-file v-model="file" class="col" accept=".json,application/json" :max-file-size="1048576" :label="t('account.cloudUpload')" :disable="busy || conflict" outlined rounded>
            <template #prepend><q-icon name="mdi-code-json" /></template>
          </q-file>
          <q-btn class="f-btn" type="submit" color="primary" unelevated no-caps icon="cloud_upload" :label="t('account.cloudUploadAction')" :loading="busy" :disable="!file || conflict" />
        </q-form>
        <q-separator />
        <h2 class="f-title">{{ t('account.cloudVersions') }}</h2>
        <p class="f-small f-muted q-ma-none">{{ t('account.cloudRestoreNotice') }}</p>
        <p v-if="!cloud.versions.length" class="f-text q-ma-none">{{ t('account.cloudEmpty') }}</p>
        <div v-for="version in cloud.versions" :key="version.id" class="cloud__row">
          <span class="cloud__revision f-h4" :class="{ 'cloud__revision--current': version.revision === cloud.revision }">{{ version.revision }}</span>
          <div class="cloud__row-body">
            <div class="f-small text-weight-bold">{{ t('site.cloud.revision', { revision: version.revision }) }}</div>
            <div class="f-small f-muted">{{ new Date(version.createdAt).toLocaleString(locale) }} · {{ version.bytes.toLocaleString(locale) }} B</div>
          </div>
          <q-btn flat round color="primary" icon="download" :aria-label="t('account.cloudDownload')" :disable="busy" @click="downloadVersion(version)"><q-tooltip>{{ t('account.cloudDownload') }}</q-tooltip></q-btn>
          <q-btn class="f-btn f-btn--sm" flat no-caps color="primary" icon="restore" :label="t('account.cloudRestore')" :disable="busy || conflict || version.revision === cloud.revision" @click="restore(version)" />
        </div>
      </template>
    </div>

    <template v-if="cloud" #aside>
      <div class="f-card f-card--sky cloud__stat cloud__stat--grow">
        <q-icon class="f-card__art cloud__art" name="mdi-cloud-check" />
        <span class="cloud__number">{{ cloud.revision }}</span>
        <span class="f-h4">{{ t('account.cloudRevision') }}</span>
      </div>
      <div class="f-card f-card--purple cloud__stat">
        <span class="f-strong">{{ t('account.cloudOwner') }}</span>
        <span class="f-h4 text-break">{{ identity?.name || product.session?.user.name }}</span>
        <span class="f-small text-break">{{ identity?.subject }}</span>
        <q-btn class="f-btn f-btn--sm f-btn--white self-start q-mt-md" unelevated no-caps icon="logout" :label="t('account.cloudDisconnect')" :disable="busy" @click="disconnect" />
      </div>
      <router-link to="/account" class="f-card f-card--blue-soft f-card--link cloud__back">
        <span class="f-card__label f-h4">{{ t('account.back') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
      </router-link>
    </template>
  </AccountShell>
</template>

<style scoped lang="scss">
.cloud {
  display: flex;
  flex-direction: column;
  gap: 18px;

  &__upload {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 14px;
  }

  &__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 14px;
    padding: 12px 0;
    border-bottom: 1px solid var(--f-line);
  }

  &__row-body {
    flex: 1;
    min-width: 10rem;
  }

  &__revision {
    min-width: 3.5rem;
    padding: 6px 12px;
    border-radius: 16px;
    background: var(--f-tint);
    text-align: center;

    &--current {
      background: var(--f-blue);
      color: #fff;
    }
  }

  &__stat {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 4px;
    min-height: 180px;
    padding: 24px;

    &--grow {
      flex: 1;
      min-height: 260px;
    }
  }

  &__number {
    font-size: clamp(4rem, 9vw, 8rem);
    font-weight: 900;
    line-height: 1;
  }

  &__art {
    right: -30px;
    top: -30px;
    font-size: 280px;
    color: #fff;
    opacity: 0.55;
  }

  &__back {
    min-height: 100px;
  }
}
</style>
