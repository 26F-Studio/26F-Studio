import type { RouteRecordRaw } from 'vue-router';

import { listedGames } from 'constants/games';
import { navigation } from 'constants/navigation';

const shell = {
  leftDrawer: () => import('layouts/drawers/LeftMainDrawer.vue'),
  header: () => import('layouts/headers/MainHeader.vue'),
};
// Content pages end with the site footer; account flows fill the viewport instead.
const content = { ...shell, footer: () => import('layouts/footers/MainFooter.vue') };

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      { path: '', redirect: '/home' },
      { name: 'home', path: 'home', components: { ...content, default: () => import('pages/HomePage.vue') } },
      { name: 'games', path: 'games', components: { ...content, default: () => import('pages/GamesPage.vue') } },
      ...listedGames.map(({ id }) => ({ path: `games/${id}`, components: { ...content, default: () => import('pages/GamePage.vue') }, props: { default: { gameId: id } } })),
      ...navigation.filter(({ key }) => key === 'resources' || key === 'utilities').map(({ key, to }) => ({ path: to.slice(1), components: { ...content, default: () => import('pages/SectionPage.vue') }, props: { default: { section: key } } })),
      { name: 'about', path: 'about', components: { ...content, default: () => import('pages/AboutPage.vue') } },
      { name: 'brand', path: 'about/brand', components: { ...content, default: () => import('pages/BrandPage.vue') } },
      { name: 'account', path: 'account', components: { ...shell, default: () => import('pages/AccountPage.vue') } },
      ...[
        { path: 'sign-in', mode: 'signIn' },
        { path: 'sign-up', mode: 'signUp' },
        { path: 'recover', mode: 'recovery' },
        { path: 'reset-password', mode: 'reset' },
        { path: 'verify', mode: 'verification' },
      ].map(({ path, mode }) => ({ path: `account/${path}`, meta: { authMode: mode }, components: { ...shell, default: () => import('pages/AuthPage.vue') } })),
      { path: 'authorize/:requestId', components: { ...shell, default: () => import('pages/AuthorizationPage.vue') } },
      { path: 'profiles/:userId', components: { ...shell, default: () => import('pages/PublicProfilePage.vue') } },
      { name: 'cloud', path: 'account/cloud', components: { ...shell, default: () => import('pages/CloudPage.vue') } },
      { path: 'account/product-callback', components: { ...shell, default: () => import('pages/ProductCallbackPage.vue') } },
      { path: ':catchAll(.*)*', meta: { tone: 'blue' }, components: { ...shell, default: () => import('pages/ErrorNotFound.vue') } },
    ],
  },
];

export default routes;
