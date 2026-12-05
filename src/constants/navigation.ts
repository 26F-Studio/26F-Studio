import { githubOrg } from 'constants/games';

export interface NavItem {
  /** Key under `site.nav.<group>.items` in the locale messages. */
  key: string;
  icon: string;
  /** Router destination. */
  to?: string;
  /** External or separately hosted destination. */
  href?: string;
}

export interface NavGroup {
  key: 'games' | 'resources' | 'utilities' | 'about';
  to: string;
  items: NavItem[];
}

export const discordUrl = 'https://discord.gg/f9pUvkh';
export const giteeUrl = 'https://gitee.com/f26-studio';

/** Single source for the header, drawer, footer, section pages and site search. */
export const navigation: readonly NavGroup[] = [
  {
    key: 'games',
    to: '/games',
    items: [
      { key: 'techmino', icon: 'mdi-shape-plus', to: '/games/techmino' },
      { key: 'techminoGalaxy', icon: 'mdi-creation', to: '/games/techmino-galaxy' },
      { key: 'quatrack', icon: 'mdi-music-note', to: '/games/quatrack' },
      { key: 'all', icon: 'mdi-view-grid', to: '/games' },
    ],
  },
  {
    key: 'resources',
    to: '/resources',
    items: [
      { key: 'account', icon: 'mdi-account-circle', to: '/account' },
      { key: 'wiki', icon: 'mdi-book-open-variant', href: `${githubOrg}/Techmino/wiki` },
      { key: 'hub', icon: 'mdi-compass', href: 'https://techmino-hub.vercel.app/' },
    ],
  },
  {
    key: 'utilities',
    to: '/utilities',
    items: [
      { key: 'cloud', icon: 'mdi-cloud-sync', to: '/account/cloud' },
      { key: 'playTechmino', icon: 'mdi-play-circle', href: '/play/techmino/' },
      { key: 'playGalaxy', icon: 'mdi-play-circle-outline', href: '/play/techmino-galaxy/' },
      { key: 'playQuatrack', icon: 'mdi-music-circle', href: '/play/quatrack/' },
    ],
  },
  {
    key: 'about',
    to: '/about',
    items: [
      { key: 'who', icon: 'mdi-account-group', to: '/about' },
      { key: 'brand', icon: 'mdi-palette', to: '/about/brand' },
      { key: 'github', icon: 'mdi-github', href: githubOrg },
      { key: 'discord', icon: 'mdi-forum', href: discordUrl },
    ],
  },
];

/** Attributes for a <component :is> that is a router link or a plain anchor. */
export function linkProps(item: Pick<NavItem, 'to' | 'href'>) {
  if (item.to) return { to: item.to };
  const external = /^https?:/.test(item.href ?? '');
  return { href: item.href, ...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {}) };
}
