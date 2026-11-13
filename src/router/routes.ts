import type { RouteRecordRaw } from 'vue-router';

const shell = {
  leftDrawer: () => import('layouts/drawers/LeftMainDrawer.vue'),
  header: () => import('layouts/headers/MainHeader.vue'),
};

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      { path: '', redirect: '/home' },
      { name: 'home', path: 'home', components: { ...shell, default: () => import('pages/HomePage.vue') } },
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
    ],
  },
  { path: '/:catchAll(.*)*', component: () => import('pages/ErrorNotFound.vue') },
];

export default routes;
