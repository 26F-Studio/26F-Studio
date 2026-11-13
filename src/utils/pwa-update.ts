import { ref } from 'vue';

export const updateAvailable = ref(false);
let waitingRegistration: ServiceWorkerRegistration | null = null;

export function offerWebsiteUpdate(registration: ServiceWorkerRegistration) {
  waitingRegistration = registration;
  updateAvailable.value = Boolean(registration.waiting);
}

export function applyWebsiteUpdate() {
  const waiting = waitingRegistration?.waiting;
  if (!waiting) { window.location.reload(); return; }
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
  waiting.postMessage({ type: 'SKIP_WAITING' });
}
