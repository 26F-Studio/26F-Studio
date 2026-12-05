<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { accountApi } from 'boot/axios';
import { authClient, requireAuthResult, useAccountStore } from 'stores/account';
import { avatarUrl, accountUrl } from 'utils/service-origins';
import { useAccountFeedback } from 'utils/account-feedback';
import AccountShell from 'components/AccountShell.vue';
import FeedbackBanners from 'components/FeedbackBanners.vue';
import FField from 'components/FField.vue';

interface BrowserSession { id: string; token: string; createdAt: string | Date; expiresAt: string | Date; userAgent?: string | null; ipAddress?: string | null }
interface Grant { id: string; productId: string; deviceLabel: string; createdAt: string; expiresAt: string; lastUsedAt: string | null }
interface Product { id: string; name: string; capabilities: string[] }
type Quota = { status: 'unconfigured' } | { status: 'available'; remaining: number; plans: { type: string; credits: number }[]; relayEnabled: boolean; checkedAt: string } | { status: 'unavailable'; reason: string };
interface MailStatus {
  source: 'environment' | 'database'; storedUnreadable: boolean; updatedAt: string | null; updatedBy: string | null;
  smtp: { host: string; port: number; secure: boolean; user: string; from: string; passwordConfigured: boolean; requireTLS: boolean };
  quotaApiKeyConfigured: boolean; quotaReserve: number; quota: Quota;
  audit: { actorId: string; action: 'update' | 'reset'; changedFields: string[]; createdAt: string }[];
}
const account = useAccountStore();
const router = useRouter();
const { t, locale } = useI18n();
const $q = useQuasar();
const { busy, error, message, run } = useAccountFeedback();
const profileForm = reactive({ name: '', motto: '', region: '' });
const avatar = ref<File | null>(null);
const sessions = ref<BrowserSession[]>([]);
const browserSessionError = ref('');
const sessionsRequireSignIn = ref(false);
const grants = ref<Grant[]>([]);
const products = ref<Product[]>([]);
const grantsLoaded = ref(false);
const newEmail = ref('');
const currentPassword = ref('');
const newPassword = ref('');
const confirmation = ref('');
const deactivationPassword = ref('');
const adminTarget = ref('');
const mailStatus = ref<MailStatus | null>(null);
const mailForm = reactive({ host: '', port: 587, secure: false, user: '', password: '', from: '', brevoApiKey: '', removeApiKey: false, quotaReserve: 0 });
function showMail(status: MailStatus) {
  mailStatus.value = status;
  const { host, port, secure, user, from } = status.smtp;
  Object.assign(mailForm, { host, port, secure, user, from, password: '', brevoApiKey: '', removeApiKey: false, quotaReserve: status.quotaReserve });
}
function clearPrivateState() {
  sessions.value = []; grants.value = []; products.value = []; avatar.value = null;
  browserSessionError.value = ''; sessionsRequireSignIn.value = false; grantsLoaded.value = false;
  Object.assign(profileForm, { name: '', motto: '', region: '' });
  newEmail.value = ''; currentPassword.value = ''; newPassword.value = ''; confirmation.value = ''; deactivationPassword.value = '';
  mailStatus.value = null; mailForm.password = ''; mailForm.brevoApiKey = '';
}
window.addEventListener('account-session-cleared', clearPrivateState);
onUnmounted(() => { window.removeEventListener('account-session-cleared', clearPrivateState); clearPrivateState(); });

function confirm(text: string): Promise<boolean> {
  return new Promise(resolve => {
    $q.dialog({ title: t('account.confirmAction'), message: text, cancel: true, persistent: true })
      .onOk(() => resolve(true)).onCancel(() => resolve(false)).onDismiss(() => resolve(false));
  });
}

async function load() {
  await run(async () => {
    await account.load();
    if (!account.profile) { await router.replace('/account/sign-in'); return; }
    Object.assign(profileForm, { name: account.profile.name, motto: account.profile.motto, region: account.profile.region });
    const [devices, registered] = await Promise.all([accountApi.get<{ grants: Grant[] }>('/v1/grants'), accountApi.get<{ products: Product[] }>('/v1/products')]);
    grants.value = devices.data.grants;
    products.value = registered.data.products;
    grantsLoaded.value = true;
    if (account.profile.isAccountAdmin) showMail((await accountApi.get<MailStatus>('/v1/admin/mail')).data);
    sessions.value = [];
    browserSessionError.value = '';
    sessionsRequireSignIn.value = false;
    try {
      const browser = await authClient.listSessions();
      if (browser.error) {
        sessionsRequireSignIn.value = browser.error.code === 'SESSION_NOT_FRESH';
        browserSessionError.value = sessionsRequireSignIn.value ? t('account.sessionsReauthenticationRequired') : (browser.error.message || t('account.sessionsUnavailable'));
      } else {
        sessions.value = (browser.data || []) as BrowserSession[];
      }
    } catch (cause) {
      browserSessionError.value = cause instanceof Error ? cause.message : t('account.sessionsUnavailable');
    }
  });
}
onMounted(load);

async function saveProfile() {
  await run(async () => {
    await accountApi.patch('/v1/profile', profileForm);
    await account.load();
    message.value = t('account.profileSaved');
  });
}
async function uploadAvatar() {
  await run(async () => {
    const file = avatar.value;
    if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 256 * 1024) throw new Error(t('account.avatarInvalid'));
    const image = await createImageBitmap(file);
    const valid = image.width <= 512 && image.height <= 512;
    image.close();
    if (!valid) throw new Error(t('account.avatarInvalid'));
    await accountApi.put('/v1/profile/avatar', file, { headers: { 'Content-Type': file.type } });
    avatar.value = null;
    await account.load();
    message.value = t('account.avatarSaved');
  });
}
async function changeEmail() {
  await run(async () => {
    requireAuthResult(await authClient.changeEmail({ newEmail: newEmail.value, callbackURL: accountUrl('/account/verify?flow=email-change') }));
    newEmail.value = '';
    message.value = t('account.changeEmailSent');
  });
}
async function changePassword() {
  await run(async () => {
    try {
      if (newPassword.value !== confirmation.value) throw new Error(t('account.mismatch'));
      requireAuthResult(await authClient.changePassword({ currentPassword: currentPassword.value, newPassword: newPassword.value, revokeOtherSessions: true }));
      grants.value = [];
      sessions.value = [];
      await account.load();
      if (!account.profile) { await router.replace('/account/sign-in'); return; }
      const browser = requireAuthResult(await authClient.listSessions());
      sessions.value = (browser.data || []) as BrowserSession[];
      browserSessionError.value = '';
      sessionsRequireSignIn.value = false;
      message.value = t('account.passwordChanged');
    } finally { currentPassword.value = ''; newPassword.value = ''; confirmation.value = ''; }
  });
}
async function revokeSession(session: BrowserSession) {
  await run(async () => {
    requireAuthResult(await authClient.revokeSession({ token: session.token }));
    sessions.value = sessions.value.filter(item => item.id !== session.id);
    if (session.id === account.sessionId) { account.clear(); await router.replace('/account/sign-in'); }
  });
}
async function revokeGrant(grant: Grant) {
  if (!await confirm(t('account.revokeConfirm'))) return;
  await run(async () => { await accountApi.post(`/v1/grants/${encodeURIComponent(grant.id)}/revoke`); grants.value = grants.value.filter(item => item.id !== grant.id); });
}
async function withdraw(product: Product) {
  if (!await confirm(t('account.withdrawConfirm'))) return;
  await run(async () => { await accountApi.post(`/v1/products/${encodeURIComponent(product.id)}/withdraw`); grants.value = grants.value.filter(item => item.productId !== product.id); });
}
async function logout(all = false) {
  if (all && !await confirm(t('account.allLogoutConfirm'))) return;
  await run(async () => { await account.logout(all); sessions.value = []; grants.value = []; await router.replace('/account/sign-in'); });
}
async function deactivate() {
  if (!account.profile || !await confirm(t('account.deactivateConfirm'))) return;
  await run(async () => {
    const email = account.profile!.email;
    const password = deactivationPassword.value;
    try {
      requireAuthResult(await authClient.signOut());
      account.clear();
      requireAuthResult(await authClient.signIn.email({ email, password }));
      await account.load();
      await accountApi.post('/v1/account/deactivate');
      account.clear(); sessions.value = []; grants.value = [];
      await router.replace('/account/sign-in');
    } finally { deactivationPassword.value = ''; }
  });
}
async function disableAccount() {
  if (!await confirm(t('account.adminConfirm'))) return;
  await run(async () => {
    await accountApi.post(`/v1/admin/accounts/${encodeURIComponent(adminTarget.value)}/disable`);
    if (adminTarget.value === account.profile?.id) { account.clear(); await router.replace('/account/sign-in'); }
    adminTarget.value = ''; message.value = t('account.success');
  });
}
async function saveMail() {
  if (!await confirm(t('account.mailSaveConfirm'))) return;
  await run(async () => {
    const { password, brevoApiKey, removeApiKey, ...settings } = mailForm;
    const body = { ...settings, ...(password ? { password } : {}), ...(removeApiKey ? { brevoApiKey: '' } : brevoApiKey ? { brevoApiKey } : {}) };
    showMail((await accountApi.put<MailStatus>('/v1/admin/mail', body)).data);
    message.value = t('account.mailSaved');
  });
}
async function resetMail() {
  if (!await confirm(t('account.mailResetConfirm'))) return;
  await run(async () => {
    showMail((await accountApi.delete<MailStatus>('/v1/admin/mail')).data);
    message.value = t('account.mailSaved');
  });
}
function date(value: string | Date | null) { return value ? new Date(value).toLocaleString(locale.value) : '—'; }

const tab = ref('profile');
const tabs = computed(() => ['profile', 'security', 'devices', 'danger', ...(account.profile?.isAccountAdmin ? ['admin'] : [])]);
</script>

<template>
  <AccountShell :title="t('account.title')" flush>
    <template #actions>
      <q-btn flat round icon="refresh" :loading="busy" :aria-label="t('account.refresh')" @click="load"><q-tooltip>{{ t('account.refresh') }}</q-tooltip></q-btn>
    </template>

    <template v-if="account.profile">
      <div class="acct__banner" />
      <div class="acct__head">
        <q-avatar rounded size="160px" class="acct__avatar">
          <img v-if="account.profile.avatarUrl" :src="avatarUrl(account.profile.avatarUrl)" alt="" />
          <q-icon v-else name="person" />
        </q-avatar>
        <h2 class="f-h3 text-break">{{ account.profile.name }}</h2>
        <div class="f-text f-muted text-break">
          {{ account.profile.email }}
          <q-badge v-if="account.profile.emailVerified !== undefined" rounded :color="account.profile.emailVerified ? 'positive' : 'warning'" :text-color="account.profile.emailVerified ? 'white' : 'black'" class="q-ml-xs">
            {{ t(account.profile.emailVerified ? 'site.account.emailVerified' : 'site.account.emailUnverified') }}
          </q-badge>
        </div>
        <p v-if="account.profile.motto" class="f-text text-pre-wrap text-break q-ma-none">{{ account.profile.motto }}</p>
      </div>
      <div class="acct__content">
        <FeedbackBanners :error="error" :message="message" :busy="busy || account.loading" />
        <q-tabs v-model="tab" no-caps inline-label outside-arrows mobile-arrows align="left" active-color="primary" indicator-color="primary" class="acct__tabs">
          <q-tab v-for="name in tabs" :key="name" :name="name" :label="t(`site.account.tabs.${name}`)" />
        </q-tabs>
        <q-tab-panels v-model="tab" animated class="bg-transparent acct__panels">
          <q-tab-panel name="profile">
            <q-form class="acct__form" @submit="saveProfile">
              <FField v-model="profileForm.name" :label="t('account.name')" minlength="2" maxlength="32" required />
              <FField v-model="profileForm.motto" :label="t('account.motto')" type="textarea" autogrow maxlength="512" counter />
              <FField v-model="profileForm.region" :label="t('account.region')" maxlength="64" />
              <div class="f-small f-muted text-break">{{ t('site.account.userId') }}: {{ account.profile.id }}</div>
              <q-btn class="f-btn self-start" color="primary" unelevated no-caps type="submit" :label="t('account.save')" :loading="busy" />
            </q-form>
            <q-separator class="q-my-lg" />
            <q-form class="acct__form" @submit="uploadAvatar">
              <h3 class="f-title">{{ t('site.account.changeAvatar') }}</h3>
              <q-file v-model="avatar" accept="image/png,image/jpeg,image/webp" :max-file-size="262144" :label="t('account.avatar')" outlined rounded>
                <template #prepend><q-icon name="add_a_photo" /></template>
              </q-file>
              <q-btn class="f-btn f-btn--zinc self-start" unelevated no-caps type="submit" :label="t('account.save')" :disable="!avatar" :loading="busy" />
            </q-form>
          </q-tab-panel>

          <q-tab-panel name="security">
            <q-form class="acct__form" @submit="changeEmail">
              <h3 class="f-title">{{ t('account.changeEmail') }}</h3>
              <FField v-model="newEmail" type="email" autocomplete="email" :label="t('account.email')" required />
              <q-btn class="f-btn f-btn--zinc self-start" unelevated no-caps type="submit" :label="t('account.changeEmail')" :loading="busy" />
            </q-form>
            <q-separator class="q-my-lg" />
            <q-form class="acct__form" @submit="changePassword">
              <h3 class="f-title">{{ t('account.changePassword') }}</h3>
              <FField v-model="currentPassword" type="password" autocomplete="current-password" :label="t('account.currentPassword')" required />
              <FField v-model="newPassword" type="password" autocomplete="new-password" :label="t('account.newPassword')" :hint="t('account.passwordHelp')" minlength="8" maxlength="128" required />
              <FField v-model="confirmation" type="password" autocomplete="new-password" :label="t('account.confirmPassword')" required />
              <q-btn class="f-btn f-btn--zinc self-start" unelevated no-caps type="submit" :label="t('account.changePassword')" :loading="busy" />
            </q-form>
          </q-tab-panel>

          <q-tab-panel name="devices">
            <h3 class="f-title">{{ t('account.browserSessions') }}</h3>
            <p class="f-small f-muted">{{ t('account.browserSessionNotice') }}</p>
            <q-banner v-if="browserSessionError" role="alert" class="f-banner bg-warning text-black q-mb-md">
              {{ browserSessionError }}
              <template v-if="sessionsRequireSignIn" #action><q-btn flat no-caps :label="t('account.signIn')" :to="{ path: '/account/sign-in', query: { next: '/account' } }" /></template>
            </q-banner>
            <p v-else-if="!busy && !sessions.length" class="f-text">{{ t('account.noSessions') }}</p>
            <div v-for="session in sessions" :key="session.id" class="acct__row">
              <q-icon name="mdi-web" size="28px" class="f-muted" />
              <div class="acct__row-body">
                <div class="f-small text-weight-bold text-break">
                  {{ session.userAgent || session.id }}
                  <q-badge v-if="session.id === account.sessionId" rounded color="primary">{{ t('account.currentSession') }}</q-badge>
                </div>
                <div class="f-small f-muted">{{ session.ipAddress }} · {{ t('account.expires') }}: {{ date(session.expiresAt) }}</div>
              </div>
              <q-btn class="f-btn f-btn--sm" flat no-caps color="negative" :label="t('account.revoke')" :disable="busy" @click="revokeSession(session)" />
            </div>

            <q-separator class="q-my-lg" />
            <h3 class="f-title">{{ t('account.grants') }}</h3>
            <p v-if="grantsLoaded && !grants.length" class="f-text">{{ t('account.noGrants') }}</p>
            <div v-for="grant in grants" :key="grant.id" class="acct__row">
              <q-icon name="mdi-controller" size="28px" class="f-muted" />
              <div class="acct__row-body">
                <div class="f-small text-weight-bold text-break">{{ products.find(product => product.id === grant.productId)?.name || grant.productId }} · {{ grant.deviceLabel }}</div>
                <div class="f-small f-muted">{{ t('account.created') }}: {{ date(grant.createdAt) }} · {{ t('account.lastUsed') }}: {{ date(grant.lastUsedAt) }} · {{ t('account.expires') }}: {{ date(grant.expiresAt) }}</div>
              </div>
              <q-btn class="f-btn f-btn--sm" flat no-caps color="negative" :label="t('account.revoke')" :disable="busy" @click="revokeGrant(grant)" />
            </div>
            <div v-for="product in products" :key="product.id" class="acct__row">
              <div class="acct__row-body f-small text-weight-bold">{{ product.name }}</div>
              <q-btn class="f-btn f-btn--sm" outline no-caps color="negative" :label="t('account.withdraw')" :disable="busy" @click="withdraw(product)" />
            </div>
          </q-tab-panel>

          <q-tab-panel name="danger">
            <p class="f-text">{{ t('account.logoutNotice') }}</p>
            <div class="row q-gutter-md">
              <q-btn class="f-btn f-btn--zinc" unelevated no-caps :label="t('account.logout')" :disable="busy" @click="logout(false)" />
              <q-btn class="f-btn" unelevated no-caps color="negative" :label="t('account.allLogout')" :disable="busy" @click="logout(true)" />
            </div>
            <q-separator class="q-my-lg" />
            <q-form class="acct__form" @submit="deactivate">
              <h3 class="f-title">{{ t('account.deactivate') }}</h3>
              <p class="f-text q-ma-none">{{ t('account.deactivateNotice') }}</p>
              <FField v-model="deactivationPassword" type="password" autocomplete="current-password" :label="t('account.currentPassword')" required />
              <q-btn class="f-btn self-start" unelevated no-caps color="negative" type="submit" :label="t('account.deactivate')" :loading="busy" />
            </q-form>
          </q-tab-panel>

          <q-tab-panel v-if="account.profile.isAccountAdmin" name="admin">
            <q-form class="acct__form" @submit="disableAccount">
              <h3 class="f-title">{{ t('account.admin') }}</h3>
              <FField v-model="adminTarget" :label="t('account.adminTarget')" required />
              <q-btn class="f-btn self-start" unelevated no-caps color="negative" type="submit" :label="t('account.adminDisable')" :loading="busy" />
            </q-form>
            <template v-if="mailStatus">
              <q-separator class="q-my-lg" />
              <h3 class="f-title">{{ t('account.mail') }}</h3>
              <q-banner v-if="mailStatus.storedUnreadable" role="alert" class="f-banner bg-warning text-black q-my-md">{{ t('account.mailStoredUnreadable') }}</q-banner>
              <div v-if="mailStatus.quota.status === 'available'" class="q-my-md">
                <div class="f-strong">{{ t('account.mailRemaining', { count: mailStatus.quota.remaining }) }}</div>
                <div class="f-small f-muted">{{ mailStatus.quota.plans.map(plan => `${plan.type}: ${plan.credits}`).join(' · ') }} · {{ t(mailStatus.quota.relayEnabled ? 'account.mailRelayEnabled' : 'account.mailRelayDisabled') }} · {{ t('account.mailCheckedAt') }}: {{ date(mailStatus.quota.checkedAt) }}</div>
              </div>
              <p v-else-if="mailStatus.quota.status === 'unavailable'" class="f-text text-negative">{{ t('account.mailQuotaUnavailable', { reason: mailStatus.quota.reason }) }}</p>
              <p v-else class="f-text">{{ t('account.mailQuotaUnconfigured') }}</p>
              <p class="f-small f-muted">{{ t(mailStatus.source === 'database' ? 'account.mailSourceDatabase' : 'account.mailSourceEnvironment') }}<template v-if="mailStatus.updatedAt"> · {{ date(mailStatus.updatedAt) }} · {{ mailStatus.updatedBy }}</template><template v-if="mailStatus.smtp.requireTLS"> · {{ t('account.mailRequireTls') }}</template></p>
              <q-form class="acct__form" autocomplete="off" @submit="saveMail">
                <FField v-model="mailForm.host" :label="t('account.mailHost')" required />
                <q-input v-model.number="mailForm.port" type="number" min="1" max="65535" :label="t('account.mailPort')" required outlined rounded />
                <q-toggle v-model="mailForm.secure" :label="t('account.mailSecure')" />
                <FField v-model="mailForm.user" :label="t('account.mailUser')" />
                <FField v-model="mailForm.password" type="password" autocomplete="new-password" :label="t('account.mailPassword')" :hint="t(mailStatus.smtp.passwordConfigured ? 'account.mailSecretKept' : 'account.mailSecretMissing')" />
                <FField v-model="mailForm.from" :label="t('account.mailFrom')" required />
                <FField v-model="mailForm.brevoApiKey" type="password" autocomplete="new-password" :disable="mailForm.removeApiKey" :label="t('account.mailApiKey')" :hint="t(mailStatus.quotaApiKeyConfigured ? 'account.mailSecretKept' : 'account.mailApiKeyMissing')" />
                <q-checkbox v-if="mailStatus.quotaApiKeyConfigured" v-model="mailForm.removeApiKey" :label="t('account.mailRemoveApiKey')" />
                <q-input v-model.number="mailForm.quotaReserve" type="number" min="0" max="1000" :label="t('account.mailReserve')" :hint="t('account.mailReserveHint')" required outlined rounded />
                <div class="row q-gutter-md">
                  <q-btn class="f-btn" unelevated no-caps color="primary" type="submit" :label="t('account.save')" :loading="busy" />
                  <q-btn v-if="mailStatus.source === 'database'" class="f-btn" outline no-caps color="negative" :label="t('account.mailReset')" :disable="busy" @click="resetMail" />
                </div>
              </q-form>
              <h4 class="f-strong q-mt-lg q-mb-sm">{{ t('account.mailAudit') }}</h4>
              <p v-if="!mailStatus.audit.length" class="f-text">{{ t('account.mailAuditEmpty') }}</p>
              <div v-for="entry in mailStatus.audit" :key="entry.createdAt + entry.actorId" class="acct__row">
                <div class="acct__row-body">
                  <div class="f-small text-weight-bold">{{ entry.action === 'reset' ? t('account.mailReset') : entry.changedFields.join(', ') || '—' }}</div>
                  <div class="f-small f-muted text-break">{{ date(entry.createdAt) }} · {{ entry.actorId }}</div>
                </div>
              </div>
            </template>
          </q-tab-panel>
        </q-tab-panels>
      </div>
    </template>
    <div v-else class="acct__content acct__content--center">
      <FeedbackBanners :error="error" :message="message" :busy="busy || account.loading" />
      <template v-if="!busy">
        <p class="f-text text-center q-ma-none">{{ t('account.signedOut') }}</p>
        <q-btn class="f-btn self-center" color="primary" unelevated no-caps to="/account/sign-in" :label="t('account.signIn')" />
      </template>
    </div>

    <template v-if="account.profile" #aside>
      <router-link to="/account/cloud" class="f-card f-card--sky f-card--link acct__tile acct__tile--grow">
        <q-icon class="f-card__art acct__tile-art" name="mdi-cloud-sync" />
        <span class="f-card__label f-h4">{{ t('account.cloud') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
      </router-link>
      <router-link :to="`/profiles/${account.profile.id}`" class="f-card f-card--purple f-card--link acct__tile">
        <q-icon class="f-card__art acct__tile-art" name="mdi-card-account-details" />
        <span class="f-card__label f-h4">{{ t('account.publicProfile') }} <q-icon name="r_arrow_outward" class="f-arrow" /></span>
      </router-link>
      <div class="acct__stats">
        <button type="button" class="f-card f-card--blue-soft f-card--link acct__stat" @click="tab = 'devices'">
          <span class="f-h2">{{ sessions.length }}</span>
          <span class="f-strong">{{ t('site.account.sessions') }}</span>
        </button>
        <button type="button" class="f-card f-card--blue-soft f-card--link acct__stat" @click="tab = 'devices'">
          <span class="f-h2">{{ grants.length }}</span>
          <span class="f-strong">{{ t('site.account.grants') }}</span>
        </button>
      </div>
    </template>
  </AccountShell>
</template>

<style scoped lang="scss">
.acct {
  &__banner {
    height: 130px;
    background: var(--f-blue);
  }

  &__head {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 0 clamp(20px, 5vw, 50px);
    margin-top: -80px;
  }

  &__avatar {
    border-radius: var(--f-radius);
    background: #bbb;
    color: var(--f-ink);
    margin-bottom: 14px;
  }

  &__content {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 24px clamp(20px, 5vw, 50px) clamp(24px, 5vw, 50px);

    &--center {
      justify-content: center;
      min-height: 100%;
    }
  }

  &__tabs {
    border-bottom: 1px solid var(--f-line);
  }

  &__panels .q-tab-panel {
    padding: 16px 0 0;
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 30rem;
  }

  &__row {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px solid var(--f-line);
  }

  &__row-body {
    flex: 1;
    min-width: 0;
  }

  &__tile {
    min-height: 150px;

    &--grow {
      flex: 1;
      min-height: 220px;
    }
  }

  &__tile-art {
    right: -24px;
    top: -24px;
    font-size: 220px;
    color: #fff;
    opacity: 0.45;
  }

  &__stats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--f-gap);
  }

  &__stat {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-height: 150px;
    border: 0;
    font-family: inherit;
    text-align: left;
  }
}
</style>
