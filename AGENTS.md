# Repository Guidelines

## Project Overview

This repository is a **Quasar 2 + Vue 3 + TypeScript + Vite PWA** app: the official website of 26F Studio. It serves the bento home page, the game catalogue and game pages (galleries, downloads, Web play links), the resource, utility, about and brand pages, and the 26F account, product authorization and Techmino cloud-save flows. Accounts are served by Tessera (Better Auth) and cloud saves by Cadence; see `ONLINE.md`.

## Architecture & Data Flow

- `src/App.vue` renders the router plus the global rate-limit, update and offline banners.
- `src/layouts/MainLayout.vue` hosts named `router-view`s (`header`, `leftDrawer`, `footer`, `default`) and loads the account session for the header.
- `src/router/routes.ts` defines a single route hierarchy under `/` with named child outlets; game and section routes are generated from `src/constants/`. Content pages get the footer; account flows fill the viewport without it.
- `src/pages/HomePage.vue` renders the bento grid from `src/constants/games.ts` and `src/constants/navigation.ts`.

Boot files, in the order listed in `quasar.config.ts` (`axios`, `bus`, `i18n`, `settings`, `account-session`):

1. `axios` creates `accountApi`, the credentialed Axios client for Tessera (`src/boot/axios.ts`).
2. `bus` provides the typed `EventBus` (`src/boot/bus.ts`).
3. `i18n` sets up Vue I18n (`src/boot/i18n.ts`).
4. `settings` applies the stored appearance and locale to Quasar Dark, Quasar's language pack and Vue I18n (`src/boot/settings.ts`).
5. `account-session` removes obsolete persisted auth state and clears the account on back-forward cache restore or a logout broadcast from another tab (`src/boot/account-session.ts`).

Runtime data:

- `src/stores/account.ts` uses the Better Auth Vue client and `accountApi` against Tessera.
- `src/stores/product.ts` runs the Techmino product authorization (PKCE popup) and the Cadence cloud-save requests; product credentials stay in memory.
- `src/stores/settings.ts` persists only the appearance (`darkMode`) and `locale`.
- `src/utils/service-origins.ts` derives the Tessera, Cadence and issuer origins from the build-time `TESSERA_ORIGIN`, `CADENCE_ORIGIN` and `TESSERA_ISSUER`, falling back to the browser origin (and `/cadence`).
- `src/utils/downloads.ts` builds the per-platform GitHub release links and fetches the latest release tag from the unauthenticated GitHub API; a failed or rate-limited request yields `null`, and the page omits the version line.

## Key Directories

- `src/boot/` – app bootstrappers (see above).
- `src/layouts/` – shell and regions (`MainLayout.vue`, `headers/`, `drawers/`, `footers/`).
- `src/pages/` – route pages (home, games, game, section, about, brand, account, auth, authorization, cloud, profile, product callback, `ErrorNotFound.vue`).
- `src/components/` – reusable UI components (`AccountShell`, `FField`, `FeedbackBanners`, `GameGallery`, `SearchDialog`, `LogoText`).
- `src/constants/` – navigation map and game catalogue (including each game's gallery `media`).
- `src/stores/` – Pinia stores + typings (`account.ts`, `product.ts`, `settings.ts`, `index.ts`, `store-flag.d.ts`).
- `src/router/` – router setup (`index.ts`) and route table (`routes.ts`).
- `src/i18n/` – localization messages (`en-US`, `zh-CN`); `zh-CN/index.ts` is typed against `en-US` so a missing key fails the type check.
- `src/utils/` – service origins, downloads, account feedback and rate-limit state, PWA update state.
- `src/css/` – global SCSS variables and app styles (`app.scss`).
- `src-pwa/` – PWA manifest, registration and custom service worker.
- `public/media/games/<game>/` – gallery WebP/WebM files, excluded from the service-worker precache.
- `deploy/` – the production container's Caddyfile; `Dockerfile` builds that image.
- `design/` – the Field Manual design proposal (not the deployed site).
- `.github/workflows/` – GitHub Pages build and deploy.

## Development Commands

Primary commands (from `package.json`):

```bash
pnpm install
pnpm run dev        # quasar dev -m pwa
pnpm run typecheck  # vue-tsc (app) + tsc (service worker)
pnpm run build      # worker typecheck, then quasar build -m pwa (also runs vue-tsc and ESLint via vite-plugin-checker)
pnpm run lint       # eslint --ext .js,.ts,.vue ./
pnpm run format     # prettier --write "**/*.{js,ts,vue,scss,html,md,json}" --ignore-path .gitignore
pnpm run test       # placeholder: no test suite configured
```

Local development against the account and game services uses `TESSERA_PROXY_TARGET` and `CADENCE_PROXY_TARGET` (see `ONLINE.md` and `.env.example`).

CI command path:

```bash
pnpm i
DEPLOY_GITHUB_PAGE=true pnpm run build
```

The production image is built from `Dockerfile` with the `ACCOUNT_HOST`/`GAME_HOST` build arguments; see `ONLINE.md`.

## Code Conventions & Common Patterns

- **Language/style baseline**: TypeScript + Vue `<script setup lang="ts">`.
- **Naming**: PascalCase for components (`AccountShell`, `MainLayout`), camelCase for composables/functions, kebab in templates.
- **State model**: Store-first for app concerns using Pinia; account and product credentials are never persisted, only presentation settings (`storage key prefix: 26F-Studio.26F-Studio.`).
- **Theming**: use the theme variables (`--f-page`, `--f-surface`, `--f-text`, `--f-muted`, `--f-line`, `--f-tint`) rather than fixed light or dark colours; do not pass `dark` to Quasar components.
- **Styling**: design tokens and the shared `f-*` classes in `src/css/app.scss`; prefer them and Quasar utility classes over one-off CSS.
- **Data fetching**: account requests go through `accountApi` (`boot/axios`) or the Better Auth client in `stores/account.ts`; keep the explicit credential and cache policies of the existing requests.
- **Event flow**: use `EventBus` for app-level UI events (`bus.ts`, `drawer` event type).
- **Game media**: add WebP/WebM files under `public/media/games/<game>/`, list them in the game's `media` in `src/constants/games.ts`, and add the caption key under `site.games.media` in both locales.
- **Downloads**: platforms and standard release asset names live in `src/utils/downloads.ts`; a game whose release uses other names lists them in its `releaseFiles` (only those platforms are offered). Only GitHub release assets are offered (no App Store or TestFlight), and iOS gets no recommended build.
- **Hidden games**: `hidden: true` in `src/constants/games.ts` drops a game's page, listings and menu entries (`listedGames`, filtered navigation) while keeping its data; Techmino Galaxy is hidden this way.
- **Routing conventions**:
  - history mode (`vueRouterMode: 'history'`)
  - centralized routes in `src/router/routes.ts`
  - add new named outlets carefully only if corresponding route components are defined.
- **i18n conventions**:

  - locales `en-US` (fallback) and `zh-CN`; the first visit follows the browser language
  - message modules per locale (`account.ts`, `site.ts`) must be `.ts` files matching `src/i18n/*/!(index).ts`, the only files the build precompiles; write them as plain `export default { … }` object literals without string concatenation, arrays or type syntax, and call `t('site.nav.home')` with the full key.
  - avoid `@` and `|` in message text: Vue I18n treats them as linked-message and plural syntax.

- **Error/lint style**:
  - ESLint Vue+TS essentials (`plugin:vue/vue3-essential`, `plugin:@typescript-eslint/recommended`)
  - `quotes: ['warn', 'single']`
  - `no-unused-vars` disabled in config
  - `no-debugger` is `error` in production.

## Important Files

- `package.json` — scripts, deps, package manager (`pnpm@9.7.1`), Node engines.
- `quasar.config.ts` — boot files, aliases, build-time service origins, build/typecheck plugins, PWA config (precache ignores), GitHub Pages rewrite hook.
- `tsconfig.json` / `tsconfig.vue-tsc.json` — path aliases and type-checking settings.
- `src/router/routes.ts` / `src/router/index.ts` — route table and history mode logic.
- `src/App.vue` — app bootstrap entry.
- `src/stores/index.ts` and `src/stores/settings.ts` — Pinia initialization and app settings.
- `src/constants/games.ts` — game catalogue, Web play links and gallery media.
- `src/utils/service-origins.ts` / `src/utils/downloads.ts` — service origins and download links.
- `src-pwa/register-service-worker.ts`, `src-pwa/custom-service-worker.ts`, `src-pwa/manifest.json` — PWA runtime artifacts.
- `Dockerfile`, `deploy/Caddyfile`, `.env.example` — production image and service-origin configuration.
- `README.md`, `ONLINE.md` — site overview, deployment, and account/product integration.
- `.github/workflows/main.yml` — deployment pipeline to GitHub Pages.
- `.eslintrc.cjs`, `.prettierrc`, `.vscode/settings.json` — local quality/tooling behavior.

## Runtime / Tooling Preferences

- Runtime is Node-based front-end build/dev workflow; Quasar CLI Vite mode (`@quasar/app-vite`).
- Effective package manager in repo is **pnpm**:
  - `packageManager: pnpm@9.7.1`
  - `.npmrc` contains pnpm options (`shamefully-hoist`, strict peer settings, etc.)
  - CI uses `pnpm/action-setup` and `cache: pnpm`.
- Node target for build artifacts: `node20`; browser target is modern (`es2022`, `firefox115`, `chrome115`, `safari14`).
- Tooling stack: `quasar`, `eslint`, `prettier`, `vue-tsc`, `vite-plugin-checker`, `workbox`.

## Testing & QA

- No test framework is currently configured.
- `pnpm run test` is currently:

```bash
echo "No test specified" && exit 0
```

- Existing QA gates:
  - `pnpm run typecheck`
  - `pnpm run lint`
  - `pnpm run build` (fails on `vue-tsc` or ESLint errors through `vite-plugin-checker`)
  - `pnpm run format`
  - CI build + deploy (`pnpm run build` with `DEPLOY_GITHUB_PAGE=true`) but no separate lint/test job.
