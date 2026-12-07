# 26F Studio

The official website of 26F Studio. This repository contains the current Vue and Quasar implementation, packaged as a progressive web app (PWA).

## Current status and features

The application is under active development at version `0.0.1`. It ships the studio home page, the game catalogue with gameplay galleries and per-platform downloads, the resource, utility, about and brand pages, and the 26F account, authorization and Techmino cloud-save flows described in [`ONLINE.md`](./ONLINE.md). The package defines a placeholder test command rather than an automated test suite.

## Website design: bento

The implemented interface follows the "Webpage" Figma file: 30 px rounded cards in blue, purple and sky, content panels for forms, and Red Hat Display. Visitors choose a light, dark or system-following appearance and English or Simplified Chinese from the header; both choices are remembered in the browser. Each theme has its own colour recipe: light mode uses the Figma brand values (with a slightly deeper sky so tiles separate from the light page), while dark mode lowers the lightness of the card fills so large saturated blocks do not glare. Page, panel, text, line and card colours are CSS variables switched by Quasar's `body--light` / `body--dark` classes. The tokens and shared classes (`f-card`, `f-btn`, `f-field`, typography, `f-spotlight`) live in `src/css/app.scss`.

Game pages show screenshots and videos listed in `src/constants/games.ts`. The files live in `public/media/games/<game>/` as WebP and WebM and are excluded from the service-worker precache, so they load only when a game page is opened. Gameplay clips and screenshots are recorded from the real games (run with LÖVE) with bots playing.

To add gallery media, put the WebP or WebM file in `public/media/games/<game>/`, list it in that game's `media` in `src/constants/games.ts`, and add its caption under `site.games.media` in both locales.

Downloads come from each packaged game's latest GitHub release: Windows (x64 and x86), macOS (dmg and installer), Linux and Android, each with a gh-proxy.com mirror link. The visitor's own platform is listed first and marked as recommended. There is no iOS build, so iPhone and iPad visitors get no recommendation and the home tile links to the releases page. Platforms and standard release asset names are defined in `src/utils/downloads.ts`; a game whose release uses other names lists them in `releaseFiles`, as Techmino Bootcamp does for its Windows x64 zip.

Techmino Galaxy is hidden with `hidden: true` in `src/constants/games.ts`: it has no game page, listing or menu entry, and Techmino Bootcamp takes its place. Its catalogue entry, text and media stay in the code, and its Web build at `/play/techmino-galaxy/` still runs. Removing the flag brings everything back.

## Website design: Field Manual

Open the [interactive design proof](./design/index.html) directly in a browser; it includes its fonts and works offline. Use the page and size selectors to compare the desktop and mobile layouts. Sign-in opens the official website; the proof does not collect credentials.

Import the [editable Figma file](./design/26F-Field-Manual.fig) from Figma's file browser. Start with **01 / Desktop** or **02 / Mobile**; **03 / Typecase** holds the logo masters, colour palette, type specimens, and action and input variants. This is a design proposal, separate from the deployed PWA.

## Architecture

- `src/pages/`, `src/layouts/`, and `src/components/` contain the user interface.
- `src/router/` defines client-side navigation.
- `src/stores/` contains Pinia state; `src/i18n/` contains localization resources.
- `src/constants/` holds the navigation map (header, drawer, footer, section pages and site search) and the game catalogue.
- `src/boot/` and `src/utils/` hold application setup and shared helpers.
- `src-pwa/` contains the manifest, service-worker registration, and custom service worker.
- `public/media/games/` holds the gallery screenshots and videos.
- `Dockerfile` and `deploy/Caddyfile` build and serve the production container (see [Deployment](#deployment)).
- `design/` holds the Field Manual design proposal.
- `quasar.config.ts` is the central Quasar/Vite build configuration.

## Technology stack

TypeScript, Vue 3, Quasar 2, Vite, Pinia, Vue Router, Vue I18n, Axios, the Better Auth client, and Workbox. The repository is pinned to pnpm 9, while `package.json` also declares compatible Node.js and npm/yarn versions.

## Install dependencies

```bash
pnpm install
```

## Development and build

```bash
pnpm dev
pnpm typecheck
pnpm build
```

The scripts run Quasar in PWA mode. `pnpm typecheck` checks the application with `vue-tsc` and the service worker with `tsc`. `pnpm build` type-checks the service worker, then runs `quasar build -m pwa`, which also runs `vue-tsc` and ESLint through `vite-plugin-checker`; the output is `dist/pwa`. Additional repository scripts are:

```bash
pnpm lint
pnpm format
pnpm test
```

`pnpm test` reports that no tests are specified and exits successfully; it does not execute application tests.

## Deployment

- **GitHub Pages**: pushes to `main` or a `ci-*` branch, and pull requests against `main`, run `.github/workflows/main.yml`. It builds with `DEPLOY_GITHUB_PAGE=true` and publishes `dist/pwa` to the `pages` branch. That build sets no service origins, so its account and cloud-save requests go to the Pages origin, which has no account API.
- **Production** (`https://studio26f.org`): the `Dockerfile` compiles the account and game hosts into the bundle and serves it with Caddy. The image runs as the `website` service of the Tessera deployment stack, behind that stack's edge proxy. Build and release steps are in [`ONLINE.md`](./ONLINE.md#production-image).

## Configuration

See [`quasar.config.ts`](./quasar.config.ts) and the [Quasar configuration documentation](https://v2.quasar.dev/quasar-cli-vite/quasar-config-js).

## Contributing

Keep changes within the existing Vue/Quasar architecture, update both locales when user-visible text changes, and verify the affected PWA behavior. Do not treat the placeholder test script as functional coverage. Run `pnpm typecheck`, `pnpm lint` and `pnpm build` locally before proposing a change.

## Attribution

The package metadata credits ParticleG as the author.
