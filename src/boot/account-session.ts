import { boot } from 'quasar/wrappers';
import { useAccountStore } from 'stores/account';

export default boot(() => {
  // This checkout previously persisted every Pinia store automatically. Keep
  // presentation settings only; remove obsolete website authentication state.
  for (const storage of [localStorage, sessionStorage]) {
    storage.removeItem('26f-studio.player');
    for (const key of Object.keys(storage)) {
      if (key.startsWith('26F-Studio.26F-Studio.') && key !== '26F-Studio.26F-Studio.settings') storage.removeItem(key);
    }
  }
  const account = useAccountStore();
  window.addEventListener('pageshow', event => { if (event.persisted) account.clear(); });
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel('26f-account-session');
    channel.onmessage = event => { if (event.data === 'logout') account.clear(); };
    window.addEventListener('pagehide', event => { if (!event.persisted) channel.close(); });
  }
});
