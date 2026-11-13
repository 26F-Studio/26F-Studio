import { defineStore } from 'pinia';
import { ref } from 'vue';
import { accountApi } from 'boot/axios';
import { accountUrl, cadenceBase, tesseraBase, tesseraIssuer } from 'utils/service-origins';

interface ProductSession { accessToken: string; expiresAt: string; grantId: string; productId: string; user: { id: string; name: string }; capabilities: string[] }
interface PendingAuthorization { state: string; verifier: string; expiresAt: string; requestId?: string; popup: Window; timer: number; resolve: () => void; reject: (error: Error) => void }
const callbackUri = accountUrl('/account/product-callback');

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export const useProductStore = defineStore('product', () => {
  const session = ref<ProductSession | null>(null);
  const authorizing = ref(false);
  let pending: PendingAuthorization | null = null;
  let refreshFlight: Promise<void> | null = null;
  let sessionGeneration = 0;

  async function refresh() {
    if (refreshFlight) return refreshFlight;
    const generation = sessionGeneration;
    refreshFlight = (async () => {
      try {
        const { data } = await accountApi.post<ProductSession>('/v1/products/techmino/session/refresh', {});
        if (data.productId !== 'techmino') throw new Error('The returned session belongs to a different product.');
        if (generation === sessionGeneration) session.value = data;
      } catch (error) { if (generation === sessionGeneration) clearMemory(); throw error; }
      finally { refreshFlight = null; }
    })();
    return refreshFlight;
  }

  function clearMemory() {
    sessionGeneration++;
    session.value = null;
    window.dispatchEvent(new Event('product-session-cleared'));
    if (pending) void cancelAuthorization().catch(() => undefined);
  }

  async function cancelAuthorization() {
    const active = pending;
    if (!active) return;
    pending = null;
    clearInterval(active.timer);
    authorizing.value = false;
    active.popup.close();
    try {
      if (active.requestId) await accountApi.post(`/v1/authorization/requests/${encodeURIComponent(active.requestId)}/cancel`, { codeVerifier: active.verifier });
    } finally { active.reject(new Error(Date.now() >= new Date(active.expiresAt).getTime() ? 'The authorization request expired. Start a new request.' : 'The authorization request was cancelled.')); }
  }

  async function receiveCallback(event: MessageEvent) {
    const active = pending;
    if (!active || event.origin !== window.location.origin || event.source !== active.popup || event.data?.type !== '26f-product-callback' || event.data.state !== active.state) return;
    pending = null;
    clearInterval(active.timer);
    authorizing.value = false;
    active.popup.close();
    const generation = sessionGeneration;
    try {
      if (event.data.issuer !== tesseraIssuer) throw new Error('The authorization issuer did not match the configured account service.');
      if (event.data.error || typeof event.data.code !== 'string') throw new Error(`Authorization ended: ${event.data.error || 'invalid callback'}`);
      const { data } = await accountApi.post<ProductSession>('/v1/authorization/exchange', { productId: 'techmino', code: event.data.code, codeVerifier: active.verifier, redirectUri: callbackUri });
      if (generation !== sessionGeneration) throw new Error('The account session changed during authorization. Reconnect explicitly.');
      if (data.productId !== 'techmino') throw new Error('The returned session belongs to a different product.');
      session.value = data;
      active.resolve();
    } catch (error) { active.reject(error instanceof Error ? error : new Error('Authorization failed.')); }
  }
  window.addEventListener('message', receiveCallback);
  window.addEventListener('account-session-cleared', clearMemory);

  async function authorize() {
    if (pending) throw new Error('An authorization request is already open.');
    const popup = window.open('about:blank', '26f-techmino-authorization', 'popup,width=640,height=760');
    if (!popup) throw new Error('Allow pop-ups to complete the product authorization.');
    authorizing.value = true;
    const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
    const state = base64url(crypto.getRandomValues(new Uint8Array(24)));
    try {
      const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
      const response = await fetch(`${tesseraBase}/v1/authorization/requests`, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: 'techmino', clientKind: 'web', redirectUri: callbackUri, codeChallenge: challenge, codeChallengeMethod: 'S256', state, deviceLabel: 'Techmino cloud website' }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || 'Could not start authorization.');
      const url = new URL(data.authorizationUrl);
      if (url.origin !== window.location.origin || url.pathname !== `/authorize/${data.requestId}`) throw new Error('Unexpected product authorization URL.');
      await new Promise<void>((resolve, reject) => {
        const timer = window.setInterval(() => {
          if (popup.closed || Date.now() >= new Date(data.expiresAt).getTime()) void cancelAuthorization().catch(() => undefined);
        }, 500);
        pending = { state, verifier, expiresAt: data.expiresAt, requestId: data.requestId, popup, timer, resolve, reject };
        popup.location.replace(url.href);
      });
    } catch (error) { popup.close(); throw error; }
    finally { authorizing.value = false; }
  }

  async function logout() {
    await accountApi.post('/v1/products/techmino/session/logout', {});
    clearMemory();
  }

  async function request<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
    if (!session.value || new Date(session.value.expiresAt).getTime() <= Date.now() + 10000) await refresh();
    if (!session.value) throw new Error('No independent Techmino session is connected.');
    const generation = sessionGeneration;
    const response = await fetch(`${cadenceBase}/v1/products/techmino${path}`, {
      method: options.method || 'GET', credentials: 'omit', cache: 'no-store', headers: { Authorization: `Bearer ${session.value.accessToken}`, ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    const data = await response.json();
    if (generation !== sessionGeneration) throw new Error('The product session changed while this request was running.');
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) clearMemory();
      const error = new Error(data.error?.message || `Product request failed (${response.status}).`) as Error & { status: number; data: unknown };
      error.status = response.status; error.data = data; throw error;
    }
    return data as T;
  }

  return { session, authorizing, refresh, authorize, cancelAuthorization, logout, clearMemory, request };
}, { persist: false });
