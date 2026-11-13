import { ref } from 'vue';

export const accountRetrySeconds = ref(0);
const retryByPath = new Map<string, number>();
let timer: number | undefined;

function endpoint(url: string | URL) {
  return new URL(url, window.location.href).pathname.replace(/\/+$/, '');
}

function updateCountdown() {
  const now = Date.now();
  let remaining = 0;
  for (const [path, until] of retryByPath) {
    if (until <= now) retryByPath.delete(path);
    else remaining = Math.max(remaining, until - now);
  }
  accountRetrySeconds.value = Math.ceil(remaining / 1000);
  if (!remaining) { window.clearInterval(timer); timer = undefined; }
}

export function observeAccountRateLimit(response: Response) {
  if (response.status !== 429) return;
  const seconds = Number(response.headers.get('X-Retry-After'));
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  const path = endpoint(response.url);
  retryByPath.set(path, Math.max(retryByPath.get(path) ?? 0, Date.now() + seconds * 1000));
  updateCountdown();
  timer ??= window.setInterval(updateCountdown, 1000);
}

export function enforceAccountRetryDelay(url: string | URL) {
  if (Date.now() < (retryByPath.get(endpoint(url)) ?? 0)) throw new Error('This account endpoint is rate-limited. Wait for the displayed countdown before retrying.');
}
