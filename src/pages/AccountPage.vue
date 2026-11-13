<script setup lang="ts">
import { onMounted, onUnmounted, reactive, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useQuasar } from 'quasar';
import { accountApi } from 'boot/axios';
import { authClient, requireAuthResult, useAccountStore } from 'stores/account';
import { avatarUrl, accountUrl } from 'utils/service-origins';
import { useAccountFeedback } from 'utils/account-feedback';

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
const { t } = useI18n();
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
function date(value: string | Date | null) { return value ? new Date(value).toLocaleString() : '—'; }
</script>

<template>
  <q-page padding class="q-mx-auto" style="max-width: 64rem">
    <div class="row items-center q-mb-md"><h1 class="text-h4 col">{{ t('account.title') }}</h1><q-btn flat icon="refresh" :label="t('account.refresh')" :loading="busy" @click="load" /></div>
    <q-banner v-if="error" role="alert" class="bg-negative text-white q-mb-md">{{ error }}</q-banner>
    <q-banner v-if="message" role="status" class="bg-positive text-white q-mb-md">{{ message }}</q-banner>
    <q-linear-progress v-if="busy || account.loading" indeterminate class="q-mb-md" />
    <template v-if="account.profile">
      <q-card flat bordered class="q-mb-lg"><q-card-section>
        <div class="row items-center q-gutter-md"><q-avatar size="72px"><img v-if="account.profile.avatarUrl" :src="avatarUrl(account.profile.avatarUrl)" alt="" /><q-icon v-else name="person" /></q-avatar><div><h2 class="text-h6 q-ma-none">{{ t('account.profile') }}</h2><div>{{ account.profile.email }}</div></div><q-space /><q-btn flat :to="`/profiles/${account.profile.id}`" :label="t('account.publicProfile')" /></div>
        <q-form class="q-gutter-md q-mt-md" @submit="saveProfile"><q-input v-model="profileForm.name" :label="t('account.name')" minlength="2" maxlength="32" required outlined /><q-input v-model="profileForm.motto" :label="t('account.motto')" maxlength="512" outlined /><q-input v-model="profileForm.region" :label="t('account.region')" maxlength="64" outlined /><q-btn color="primary" type="submit" :label="t('account.save')" :loading="busy" /></q-form>
        <q-form class="q-gutter-md q-mt-lg" @submit="uploadAvatar"><q-file v-model="avatar" accept="image/png,image/jpeg,image/webp" :max-file-size="262144" :label="t('account.avatar')" outlined /><q-btn outline type="submit" :label="t('account.save')" :disable="!avatar" :loading="busy" /></q-form>
      </q-card-section></q-card>
      <q-card flat bordered class="q-mb-lg"><q-card-section><h2 class="text-h6 q-mt-none">{{ t('account.security') }}</h2>
        <q-form class="q-gutter-md q-mb-lg" @submit="changeEmail"><q-input v-model="newEmail" type="email" autocomplete="email" :label="t('account.email')" required outlined /><q-btn outline type="submit" :label="t('account.changeEmail')" :loading="busy" /></q-form>
        <q-form class="q-gutter-md" @submit="changePassword"><q-input v-model="currentPassword" type="password" autocomplete="current-password" :label="t('account.currentPassword')" required outlined /><q-input v-model="newPassword" type="password" autocomplete="new-password" :label="t('account.newPassword')" minlength="8" maxlength="128" required outlined /><q-input v-model="confirmation" type="password" autocomplete="new-password" :label="t('account.confirmPassword')" required outlined /><q-btn outline type="submit" :label="t('account.changePassword')" :loading="busy" /></q-form>
      </q-card-section></q-card>
      <q-card flat bordered class="q-mb-lg"><q-card-section><h2 class="text-h6 q-mt-none">{{ t('account.browserSessions') }}</h2><p>{{ t('account.browserSessionNotice') }}</p><q-banner v-if="browserSessionError" role="alert" class="bg-warning text-black q-mb-md">{{ browserSessionError }}<template v-if="sessionsRequireSignIn" #action><q-btn flat :label="t('account.signIn')" :to="{ path: '/account/sign-in', query: { next: '/account' } }" /></template></q-banner><p v-else-if="!busy && !sessions.length">{{ t('account.noSessions') }}</p><q-list separator><q-item v-for="session in sessions" :key="session.id"><q-item-section><q-item-label>{{ session.userAgent || session.id }} <q-badge v-if="session.id === account.sessionId">{{ t('account.currentSession') }}</q-badge></q-item-label><q-item-label caption>{{ session.ipAddress }} · {{ t('account.expires') }}: {{ date(session.expiresAt) }}</q-item-label></q-item-section><q-item-section side><q-btn flat color="negative" :label="t('account.revoke')" :disable="busy" @click="revokeSession(session)" /></q-item-section></q-item></q-list></q-card-section></q-card>
      <q-card flat bordered class="q-mb-lg"><q-card-section><h2 class="text-h6 q-mt-none">{{ t('account.grants') }}</h2><p v-if="grantsLoaded && !grants.length">{{ t('account.noGrants') }}</p><q-list separator><q-item v-for="grant in grants" :key="grant.id"><q-item-section><q-item-label>{{ products.find(product => product.id === grant.productId)?.name || grant.productId }} · {{ grant.deviceLabel }}</q-item-label><q-item-label caption>{{ t('account.created') }}: {{ date(grant.createdAt) }} · {{ t('account.lastUsed') }}: {{ date(grant.lastUsedAt) }} · {{ t('account.expires') }}: {{ date(grant.expiresAt) }}</q-item-label></q-item-section><q-item-section side><q-btn flat color="negative" :label="t('account.revoke')" :disable="busy" @click="revokeGrant(grant)" /></q-item-section></q-item></q-list><div v-for="product in products" :key="product.id" class="row items-center q-mt-md"><span class="col">{{ product.name }}</span><q-btn outline color="negative" :label="t('account.withdraw')" :disable="busy" @click="withdraw(product)" /></div></q-card-section></q-card>
      <q-card flat bordered class="q-mb-lg"><q-card-section><p>{{ t('account.logoutNotice') }}</p><div class="row q-gutter-sm"><q-btn outline :label="t('account.logout')" :disable="busy" @click="logout(false)" /><q-btn color="negative" :label="t('account.allLogout')" :disable="busy" @click="logout(true)" /></div><q-separator class="q-my-lg" /><h2 class="text-h6">{{ t('account.deactivate') }}</h2><p>{{ t('account.deactivateNotice') }}</p><q-form class="q-gutter-md" @submit="deactivate"><q-input v-model="deactivationPassword" type="password" autocomplete="current-password" :label="t('account.currentPassword')" required outlined /><q-btn outline color="negative" type="submit" :label="t('account.deactivate')" :loading="busy" /></q-form></q-card-section></q-card>
      <q-card v-if="account.profile.isAccountAdmin" flat bordered><q-card-section><h2 class="text-h6 q-mt-none">{{ t('account.admin') }}</h2><q-form class="q-gutter-md" @submit="disableAccount"><q-input v-model="adminTarget" :label="t('account.adminTarget')" required outlined /><q-btn color="negative" type="submit" :label="t('account.adminDisable')" :loading="busy" /></q-form></q-card-section></q-card>
      <q-card v-if="account.profile.isAccountAdmin && mailStatus" flat bordered class="q-mt-lg"><q-card-section>
        <h2 class="text-h6 q-mt-none">{{ t('account.mail') }}</h2>
        <q-banner v-if="mailStatus.storedUnreadable" role="alert" class="bg-warning text-black q-mb-md">{{ t('account.mailStoredUnreadable') }}</q-banner>
        <div v-if="mailStatus.quota.status === 'available'">
          <div class="text-subtitle1">{{ t('account.mailRemaining', { count: mailStatus.quota.remaining }) }}</div>
          <div class="text-caption">{{ mailStatus.quota.plans.map(plan => `${plan.type}: ${plan.credits}`).join(' · ') }} · {{ t(mailStatus.quota.relayEnabled ? 'account.mailRelayEnabled' : 'account.mailRelayDisabled') }} · {{ t('account.mailCheckedAt') }}: {{ date(mailStatus.quota.checkedAt) }}</div>
        </div>
        <p v-else-if="mailStatus.quota.status === 'unavailable'" class="text-negative">{{ t('account.mailQuotaUnavailable', { reason: mailStatus.quota.reason }) }}</p>
        <p v-else>{{ t('account.mailQuotaUnconfigured') }}</p>
        <p class="text-caption">{{ t(mailStatus.source === 'database' ? 'account.mailSourceDatabase' : 'account.mailSourceEnvironment') }}<template v-if="mailStatus.updatedAt"> · {{ date(mailStatus.updatedAt) }} · {{ mailStatus.updatedBy }}</template><template v-if="mailStatus.smtp.requireTLS"> · {{ t('account.mailRequireTls') }}</template></p>
        <q-form class="q-gutter-md" autocomplete="off" @submit="saveMail">
          <q-input v-model="mailForm.host" :label="t('account.mailHost')" required outlined />
          <q-input v-model.number="mailForm.port" type="number" min="1" max="65535" :label="t('account.mailPort')" required outlined />
          <q-toggle v-model="mailForm.secure" :label="t('account.mailSecure')" />
          <q-input v-model="mailForm.user" :label="t('account.mailUser')" outlined />
          <q-input v-model="mailForm.password" type="password" autocomplete="new-password" :label="t('account.mailPassword')" :hint="t(mailStatus.smtp.passwordConfigured ? 'account.mailSecretKept' : 'account.mailSecretMissing')" outlined />
          <q-input v-model="mailForm.from" :label="t('account.mailFrom')" required outlined />
          <q-input v-model="mailForm.brevoApiKey" type="password" autocomplete="new-password" :disable="mailForm.removeApiKey" :label="t('account.mailApiKey')" :hint="t(mailStatus.quotaApiKeyConfigured ? 'account.mailSecretKept' : 'account.mailApiKeyMissing')" outlined />
          <q-checkbox v-if="mailStatus.quotaApiKeyConfigured" v-model="mailForm.removeApiKey" :label="t('account.mailRemoveApiKey')" />
          <q-input v-model.number="mailForm.quotaReserve" type="number" min="0" max="1000" :label="t('account.mailReserve')" :hint="t('account.mailReserveHint')" required outlined />
          <div class="row q-gutter-sm"><q-btn color="primary" type="submit" :label="t('account.save')" :loading="busy" /><q-btn v-if="mailStatus.source === 'database'" outline color="negative" :label="t('account.mailReset')" :disable="busy" @click="resetMail" /></div>
        </q-form>
        <h3 class="text-subtitle1 q-mb-sm">{{ t('account.mailAudit') }}</h3>
        <p v-if="!mailStatus.audit.length">{{ t('account.mailAuditEmpty') }}</p>
        <q-list dense separator><q-item v-for="entry in mailStatus.audit" :key="entry.createdAt + entry.actorId"><q-item-section><q-item-label>{{ entry.action === 'reset' ? t('account.mailReset') : entry.changedFields.join(', ') || '—' }}</q-item-label><q-item-label caption>{{ date(entry.createdAt) }} · {{ entry.actorId }}</q-item-label></q-item-section></q-item></q-list>
      </q-card-section></q-card>
    </template>
    <q-btn v-else-if="!busy" color="primary" to="/account/sign-in" :label="t('account.signIn')" />
  </q-page>
</template>
