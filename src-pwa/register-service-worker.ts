import { register } from 'register-service-worker';
import { offerWebsiteUpdate } from '../src/utils/pwa-update';

register(process.env.SERVICE_WORKER_FILE, {
  registered(registration) {
    if (!registration) return;
    if (registration.waiting) offerWebsiteUpdate(registration);
    void registration.update().catch(() => undefined);
    // Browser update checks are throttled; explicitly check on return to the app.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void registration.update().catch(() => undefined);
    });
  },
  updated(registration) { if (registration) offerWebsiteUpdate(registration); },
  error(error) { console.error('Website service-worker registration failed:', error); },
});
