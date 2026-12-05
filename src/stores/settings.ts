import { defineStore } from 'pinia';
import type { Dark } from 'quasar';
import { ref } from 'vue';

export type Locale = 'en-US' | 'zh-CN';

/** Labels are in their own language so every visitor can find theirs. */
export const locales: readonly { value: Locale; label: string }[] = [
  { value: 'en-US', label: 'English' },
  { value: 'zh-CN', label: '简体中文' },
];

export const themeModes = [
  { key: 'light', value: false, icon: 'light_mode' },
  { key: 'auto', value: 'auto', icon: 'brightness_auto' },
  { key: 'dark', value: true, icon: 'dark_mode' },
] as const satisfies readonly { key: string; value: Dark['mode']; icon: string }[];

export const useSettingsStore = defineStore('settings', () => {
  const darkMode = ref<Dark['mode']>('auto');
  const locale = ref<Locale>(/^zh\b/i.test(navigator.language) ? 'zh-CN' : 'en-US');
  return { darkMode, locale };
}, { persist: { paths: ['darkMode', 'locale'] } });
