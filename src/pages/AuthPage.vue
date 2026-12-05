<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import AccountShell from 'components/AccountShell.vue';
import FeedbackBanners from 'components/FeedbackBanners.vue';
import FField from 'components/FField.vue';
import { authClient, requireAuthResult, useAccountStore } from 'stores/account';
import { accountUrl } from 'utils/service-origins';
import { useAccountFeedback } from 'utils/account-feedback';

type AuthMode = 'signIn' | 'signUp' | 'recovery' | 'reset' | 'verification';

const route = useRoute();
const router = useRouter();
const account = useAccountStore();
const { t } = useI18n();
const { busy, error, message, run } = useAccountFeedback();
const mode = computed(() => String(route.meta.authMode || 'signIn') as AuthMode);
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
const hasResetToken = computed(() => typeof route.query.token === 'string' && Boolean(route.query.token) && !route.query.error);
const showForm = computed(() => !completed.value && (mode.value !== 'reset' || hasResetToken.value));
const choosesPassword = computed(() => mode.value === 'signUp' || mode.value === 'reset');
const awaitingCode = computed(() => mode.value === 'signIn' && codeLogin.value && !otpSent.value);
const intro = computed(() => t(`site.auth.intro.${mode.value === 'signIn' && codeLogin.value ? 'signInCode' : mode.value}`));

// Only the length is enforced by the account service; the rest is guidance.
const requirements = computed(() => ({
  length: password.value.length >= 8,
  mixed: /[a-z]/.test(password.value) && /[A-Z]/.test(password.value),
  number: /\d/.test(password.value),
  symbol: /[^A-Za-z0-9\s]/.test(password.value),
}));
const strength = computed(() => Object.values(requirements.value).filter(Boolean).length);

const links = computed(() => {
  const to = (path: string) => ({ path: `/account/${path}`, query: { next: nextPath.value } });
  const signIn = { label: t('site.auth.haveAccount'), to: to('sign-in') };
  switch (mode.value) {
    case 'signIn': return [{ label: t('site.auth.forgot'), to: to('recover') }, { label: t('site.auth.create'), to: to('sign-up') }];
    case 'signUp': return [signIn, { label: t('site.auth.resend'), to: to('verify') }];
    case 'verification': return [signIn, { label: t('site.auth.create'), to: to('sign-up') }];
    default: return [signIn];
  }
});

watch(mode, () => {
  error.value = ''; message.value = ''; password.value = ''; confirmation.value = ''; otp.value = ''; otpSent.value = false;
  completed.value = false;
  if (mode.value === 'reset' && !hasResetToken.value) error.value = t('account.invalidLink');
  if (mode.value === 'verification') void verify();
}, { immediate: true });

function toggleCodeLogin() {
  codeLogin.value = !codeLogin.value;
  error.value = ''; message.value = ''; password.value = ''; otp.value = ''; otpSent.value = false;
}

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
  if (awaitingCode.value) return sendCode();
  await run(async () => {
    if (choosesPassword.value && password.value !== confirmation.value) throw new Error(t('account.mismatch'));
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
  <AccountShell :title="t(`site.auth.titles.${mode}`)">
    <div class="auth">
      <FeedbackBanners :error="error" :message="message" />
      <q-banner v-if="verificationFlow === 'email-change' && account.profile" class="f-banner f-banner--note" role="status">
        {{ t('account.currentEmail') }}: {{ account.profile.email }}
        <div>{{ t(account.profile.emailVerified ? 'account.emailIsVerified' : 'account.emailVerificationPending') }}</div>
      </q-banner>
      <template v-if="showForm">
        <p class="f-text text-center q-ma-none">{{ intro }}</p>
        <div v-if="choosesPassword" class="auth__requirements">
          <div class="f-text">{{ t('site.auth.requirementsTitle') }}</div>
          <div v-for="(met, key) in requirements" :key="key" class="f-small" :class="{ 'text-positive': met }">
            <q-icon :name="met ? 'check_circle' : 'radio_button_unchecked'" /> {{ t(`site.auth.requirements.${key}`) }}
          </div>
        </div>
        <q-form class="auth__form" @submit="submit">
          <FField v-if="mode === 'signUp'" v-model="name" :label="t('account.name')" autocomplete="nickname" minlength="2" maxlength="32" required />
          <FField v-if="mode !== 'reset'" v-model="email" :label="t('account.email')" type="email" autocomplete="email" maxlength="254" required :readonly="mode === 'signIn' && codeLogin && otpSent" />
          <FField v-if="mode === 'signIn' && codeLogin && otpSent" v-model="otp" :label="t('account.code')" autocomplete="one-time-code" inputmode="numeric" maxlength="12" required autofocus />
          <div v-if="(mode === 'signIn' && !codeLogin) || choosesPassword">
            <FField v-model="password" :label="t(mode === 'reset' ? 'account.newPassword' : 'account.password')" type="password" :autocomplete="mode === 'signIn' ? 'current-password' : 'new-password'" :minlength="mode === 'signIn' ? undefined : 8" maxlength="128" required />
            <div v-if="choosesPassword && password" class="f-small f-muted q-mt-xs q-ml-md" aria-live="polite">
              {{ t('site.auth.strength') }} <strong>{{ t(`site.auth.strengthLevels.l${strength}`) }}</strong>
            </div>
          </div>
          <FField v-if="choosesPassword" v-model="confirmation" :label="t('account.confirmPassword')" type="password" autocomplete="new-password" maxlength="128" required />
          <q-btn
            type="submit"
            class="f-btn self-center q-mt-sm"
            color="primary"
            unelevated
            no-caps
            :loading="busy"
            :label="t(awaitingCode ? 'account.sendCode' : mode === 'verification' ? 'account.verificationResend' : 'account.submit')"
          />
        </q-form>
      </template>
      <nav class="auth__links">
        <template v-if="mode === 'signIn' && showForm">
          <button v-if="codeLogin && otpSent" type="button" class="f-link" :disabled="busy" @click="sendCode">{{ t('account.sendCode') }}</button>
          <button type="button" class="f-link" :disabled="busy" @click="toggleCodeLogin">{{ t(codeLogin ? 'site.auth.withPassword' : 'site.auth.withoutPassword') }}</button>
        </template>
        <router-link v-for="link in links" :key="link.to.path" class="f-link" :to="link.to">{{ link.label }}</router-link>
      </nav>
    </div>
  </AccountShell>
</template>

<style scoped lang="scss">
.auth {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 24px;
  max-width: 34rem;
  min-height: 100%;
  margin: 0 auto;

  &__requirements {
    align-self: center;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: 18px;
    width: 100%;
    max-width: 25rem;
    margin: 0 auto;
  }

  &__links {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    font-size: 1.125rem;
  }
}
</style>
