import { defineStore } from 'pinia';
import { ref } from 'vue';
import { createAuthClient } from 'better-auth/vue';
import { emailOTPClient } from 'better-auth/client/plugins';
import { accountApi } from 'boot/axios';
import { tesseraBase } from 'utils/service-origins';
import { enforceAccountRetryDelay, observeAccountRateLimit } from 'utils/account-rate-limit';

export const authClient = createAuthClient({ baseURL: tesseraBase, basePath: '/api/auth', plugins: [emailOTPClient()], fetchOptions: {
  credentials: 'include',
  cache: 'no-store',
  onRequest({ url }) { enforceAccountRetryDelay(url); },
  onError({ response }) { observeAccountRateLimit(response); },
} });
export interface PublicProfile {
  id: string;
  name: string;
  motto: string;
  region: string;
  avatarUrl: string | null;
  avatarVersion: number;
}
export interface OwnProfile extends PublicProfile {
  email: string;
  emailVerified?: boolean;
  isAccountAdmin: boolean;
}
export function requireAuthResult<T extends { error: { message?: string } | null }>(result: T): T {
  if (result.error) throw new Error(result.error.message || 'The account request was rejected.');
  return result;
}

export const useAccountStore = defineStore('account', () => {
  const profile = ref<OwnProfile | null>(null);
  const loading = ref(false);
  const sessionId = ref<string | null>(null);
  let generation = 0;

  function clear() {
    generation++;
    profile.value = null;
    sessionId.value = null;
    window.dispatchEvent(new Event('account-session-cleared'));
  }

  async function load() {
    const requestGeneration = ++generation;
    loading.value = true;
    try {
      const session = requireAuthResult(await authClient.getSession({ fetchOptions: { cache: 'no-store' } }));
      if (requestGeneration !== generation) return;
      if (!session.data) { clear(); return; }
      const { data } = await accountApi.get<OwnProfile>('/v1/profile', { headers: { 'Cache-Control': 'no-store' } });
      if (requestGeneration !== generation) return;
      profile.value = data;
      sessionId.value = session.data.session.id;
    } catch (error) {
      if (requestGeneration === generation) clear();
      throw error;
    } finally {
      if (requestGeneration === generation) loading.value = false;
      else if (!profile.value) loading.value = false;
    }
  }

  async function logout(allDevices = false) {
    if (allDevices) await accountApi.post('/v1/account/logout-all');
    else requireAuthResult(await authClient.signOut());
    clear();
    const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('26f-account-session');
    channel?.postMessage('logout');
    channel?.close();
  }

  return { profile, sessionId, loading, load, clear, logout };
}, { persist: false });
