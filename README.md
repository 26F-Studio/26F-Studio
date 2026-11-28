# 26F Studio

The official website of 26F Studio. This repository contains the current Vue and Quasar implementation, packaged as a progressive web app (PWA).

## Current status and features

The application is under active development at version `0.0.1`. The checked-in code includes routed pages and layouts, reusable Vue components, Pinia stores with persisted state, internationalization, HTTP integration, and a custom service worker. The package currently defines a placeholder test command rather than an automated test suite.

## Website design: Field Manual

Open the [interactive design proof](./design/index.html) directly in a browser; it includes its fonts and works offline. Use the page and size selectors to compare the desktop and mobile layouts. Sign-in opens the official website; the proof does not collect credentials.

Import the [editable Figma file](./design/26F-Field-Manual.fig) from Figma's file browser. Start with **01 / Desktop** or **02 / Mobile**; **03 / Typecase** holds the logo masters, colour palette, type specimens, and action and input variants. This is a design proposal, separate from the deployed PWA.

## Architecture

- `src/pages/`, `src/layouts/`, and `src/components/` contain the user interface.
- `src/router/` defines client-side navigation.
- `src/stores/` contains Pinia state; `src/i18n/` contains localization resources.
- `src/boot/` and `src/utils/` hold application setup and shared helpers.
- `src-pwa/` contains the manifest, service-worker registration, and custom service worker.
- `quasar.config.ts` is the central Quasar/Vite build configuration.

## Technology stack

TypeScript, Vue 3, Quasar 2, Vite, Pinia, Vue Router, Vue I18n, Axios, and Workbox. The repository is pinned to pnpm 9, while `package.json` also declares compatible Node.js and npm/yarn versions.

## Install dependencies

```bash
pnpm install
```

## Development and build

```bash
pnpm dev
pnpm build
```

The scripts run Quasar in PWA mode. Additional repository scripts are:

```bash
pnpm lint
pnpm format
pnpm test
```

`pnpm test` currently reports that no tests are specified and exits successfully; it does not execute application tests. No build, lint, formatter, or test command was run as part of this documentation update.

## Configuration

See [`quasar.config.ts`](./quasar.config.ts) and the [Quasar configuration documentation](https://v2.quasar.dev/quasar-cli-vite/quasar-config-js).

## Contributing

Keep changes within the existing Vue/Quasar architecture, update localization resources when user-visible text changes, and verify the affected PWA behavior. Do not treat the placeholder test script as functional coverage. Run the relevant scripts locally before proposing a change.

## Attribution

The package metadata credits ParticleG as the author.
