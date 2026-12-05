import { boot } from 'quasar/wrappers';
import { AddressbarColor, Dark, Lang } from 'quasar';
import { watch } from 'vue';

import { i18n } from 'boot/i18n';
import { Locale, locales, useSettingsStore } from 'stores/settings';

// Quasar's own component strings (dialog buttons and the like).
const quasarLanguages = {
  'en-US': () => import('quasar/lang/en-US'),
  'zh-CN': () => import('quasar/lang/zh-CN'),
} satisfies Record<Locale, unknown>;

export default boot(() => {
  const settings = useSettingsStore();
  // A locale persisted by an older release may no longer be offered.
  if (!locales.some(({ value }) => value === settings.locale)) settings.locale = 'en-US';

  watch(() => settings.darkMode, mode => Dark.set(mode), { immediate: true });
  // 'auto' follows the system, so track the resolved theme rather than the setting.
  watch(() => Dark.isActive, active => AddressbarColor.set(active ? '#18181b' : '#f4f4f5'), { immediate: true });
  watch(() => settings.locale, async locale => {
    i18n.global.locale.value = locale;
    // The packs ship expand/collapse labels that their QuasarLanguage typings omit.
    Lang.set((await quasarLanguages[locale]()).default as unknown as Parameters<typeof Lang.set>[0]);
  }, { immediate: true });
});
