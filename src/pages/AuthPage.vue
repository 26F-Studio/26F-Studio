<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { authClient, requireAuthResult, useAccountStore } from 'stores/account';
import { accountUrl } from 'utils/service-origins';
import { useAccountFeedback } from 'utils/account-feedback';

const route = useRoute();
const router = useRouter();
const account = useAccountStore();
const { t } = useI18n();
const { busy, error, message, run } = useAccountFeedback();
const mode = computed(() => String(route.meta.authMode || 'signIn'));
const email = ref('');
const password = ref('');
const confirmation = ref('');
const name = ref('');
const otp = ref('');
const codeLogin = ref(false);
const otpSent = ref(false);
const completed = ref(false);
const verificationFlow = ref('');
const nextPath = computed(() => {
  const next = route.query.next;
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/account';
});

watch(mode, () => {
  error.value = ''; message.value = ''; password.value = ''; confirmation.value = ''; otp.value = ''; otpSent.value = false;
  completed.value = false;
  if (mode.value === 'reset' && (typeof route.query.token !== 'string' || !route.query.token || route.query.error)) error.value = t('account.invalidLink');
  if (mode.value === 'verification') void verify();
}, { immediate: true });

async function verify() {
  await run(async () => {
    if (route.query.error) throw new Error(t('account.invalidLink'));
    const token = route.query.token;
    if (typeof token !== 'string' || !token) {
      const flow = route.query.flow;
      if (flow === 'email-verification') {
        message.value = t('account.verificationLinkProcessed');
      } else if (flow === 'email-change') {
        await account.load();
        message.value = t('account.emailChangeLinkProcessed');
      } else return;
      verificationFlow.value = flow;
      completed.value = true;
      await router.replace({ path: '/account/verify', query: {} });
      return;
    }
    requireAuthResult(await authClient.verifyEmail({ query: { token } }));
    message.value = t('account.verified');
    completed.value = true;
    await router.replace({ path: '/account/verify', query: {} });
  });
}

async function sendCode() {
  await run(async () => {
    requireAuthResult(await authClient.emailOtp.sendVerificationOtp({ email: email.value, type: 'sign-in' }));
    otpSent.value = true;
    message.value = t('account.codeSent');
  });
}

async function submit() {
  await run(async () => {
    if ((mode.value === 'signUp' || mode.value === 'reset') && password.value !== confirmation.value) throw new Error(t('account.mismatch'));
    switch (mode.value) {
      case 'signUp':
        requireAuthResult(await authClient.signUp.email({ email: email.value, password: password.value, name: name.value, callbackURL: accountUrl('/account/verify?flow=email-verification') }));
        password.value = ''; confirmation.value = '';
        message.value = t('account.verificationSent');
        completed.value = true;
        break;
      case 'recovery':
        requireAuthResult(await authClient.requestPasswordReset({ email: email.value, redirectTo: accountUrl('/account/reset-password') }));
        message.value = t('account.recoverySent');
        completed.value = true;
        break;
      case 'reset': {
        const token = route.query.token;
        if (typeof token !== 'string' || !token || route.query.error) throw new Error(t('account.invalidLink'));
        requireAuthResult(await authClient.resetPassword({ newPassword: password.value, token }));
        account.clear(); password.value = ''; confirmation.value = '';
        message.value = t('account.resetDone');
        completed.value = true;
        await router.replace({ path: '/account/reset-password', query: {} });
        break;
      }
      case 'verification':
        requireAuthResult(await authClient.sendVerificationEmail({ email: email.value, callbackURL: accountUrl('/account/verify?flow=email-verification') }));
        message.value = t('account.verificationSent');
        break;
      default:
        if (codeLogin.value) requireAuthResult(await authClient.signIn.emailOtp({ email: email.value, otp: otp.value }));
        else requireAuthResult(await authClient.signIn.email({ email: email.value, password: password.value }));
        password.value = ''; otp.value = '';
        await account.load();
        await router.replace(nextPath.value);
    }
  });
}
</script>

<template>
  <q-page padding class="flex flex-center">
    <q-card bordered flat class="q-pa-lg full-width" style="max-width: 32rem">
      <h1 class="text-h5 q-mt-none">{{ t(`account.${mode}`) }}</h1>
      <q-banner v-if="error" role="alert" class="bg-negative text-white q-mb-md">{{ error }}</q-banner>
      <q-banner v-if="message" role="status" class="bg-positive text-white q-mb-md">{{ message }}</q-banner>
      <q-banner v-if="verificationFlow === 'email-change' && account.profile" class="q-my-md" role="status">
        {{ t('account.currentEmail') }}: {{ account.profile.email }}
        <div>{{ t(account.profile.emailVerified ? 'account.emailIsVerified' : 'account.emailVerificationPending') }}</div>
      </q-banner>
      <q-form v-if="!completed && (mode !== 'reset' || (typeof route.query.token === 'string' && !route.query.error))" class="q-gutter-md" @submit="submit">
        <q-input v-if="mode === 'signUp'" v-model="name" :label="t('account.name')" autocomplete="nickname" minlength="2" maxlength="32" required outlined />
        <q-input v-if="mode !== 'reset'" v-model="email" :label="t('account.email')" type="email" autocomplete="email" maxlength="254" required outlined />
        <q-toggle v-if="mode === 'signIn'" v-model="codeLogin" :label="t('account.codeLogin')" :disable="busy" />
        <template v-if="mode === 'signIn' && codeLogin">
          <q-btn outline :label="t('account.sendCode')" :loading="busy" :disable="!email" @click="sendCode" />
          <q-input v-model="otp" :label="t('account.code')" autocomplete="one-time-code" inputmode="numeric" maxlength="12" required outlined />
        </template>
        <q-input v-if="(mode === 'signIn' && !codeLogin) || mode === 'signUp' || mode === 'reset'" v-model="password" :label="t(mode === 'reset' ? 'account.newPassword' : 'account.password')" type="password" :autocomplete="mode === 'signIn' ? 'current-password' : 'new-password'" :minlength="mode === 'signIn' ? undefined : 8" maxlength="128" required outlined />
        <q-input v-if="mode === 'signUp' || mode === 'reset'" v-model="confirmation" :label="t('account.confirmPassword')" type="password" autocomplete="new-password" maxlength="128" required outlined />
        <q-btn type="submit" color="primary" :loading="busy" :disable="mode === 'signIn' && codeLogin && !otpSent" :label="t(mode === 'verification' ? 'account.verificationResend' : 'account.submit')" />
      </q-form>
      <q-separator class="q-my-lg" />
      <div class="row q-gutter-sm">
        <q-btn v-for="link in [{ path: 'sign-in', key: 'signIn' }, { path: 'sign-up', key: 'signUp' }, { path: 'recover', key: 'recovery' }, { path: 'verify', key: 'verification' }]" :key="link.path" flat no-caps :label="t(`account.${link.key}`)" :to="{ path: `/account/${link.path}`, query: { next: nextPath } }" />
      </div>
    </q-card>
  </q-page>
</template>
