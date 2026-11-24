# Account and product integration

The active Vue 3/Quasar website uses Tessera for account operations and Cadence for Techmino cloud saves. It is not an OAuth/OIDC client. The existing README and unrelated work are preserved.

## Configuration and builds

Use the public HTTPS issuer in `TESSERA_ISSUER`; the HTTP request base and the issuer are separate settings. Do not derive the issuer from callback data. See `.env.example` for the exact public settings. The default deployment serves the website, `/api/auth/*`, and Tessera `/v1/*` on the same origin. Cadence uses its own configured origin, or the development `/cadence` proxy. The proxy strips Cookie from both HTTP and WebSocket requests to Cadence.

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm run lint
pnpm run build
```

`typecheck` checks the Vue/DOM application and the separately typed WebWorker. Production output is `dist/pwa`. The observed local build used Vite 5.4.21, TypeScript 5.9.3 and vue-tsc 3.1.8. Node 26 emitted the checkout's existing engine-range warning; it is not a claim that every listed Node version was exercised.

The production bundle uses runtime-only Vue I18n. Keep parameterized messages
in the locale's message modules (such as `src/i18n/en-US/account.ts`), not its
`index.ts` aggregator. The build plugin precompiles those modules so quota
counts, provider errors and retry countdowns interpolate without a browser
message compiler.

For local HTTP development only:

```sh
TESSERA_PROXY_TARGET=http://127.0.0.1:17436 \
CADENCE_PROXY_TARGET=http://127.0.0.1:17437 \
pnpm run dev --port 17435
```

The development listener is explicitly loopback-bound. Public native and Web game builds still require configured HTTPS origins.

## User surfaces and boundaries

- `/account/sign-up`, `/account/sign-in`, `/account/verify`, `/account/recover`, and `/account/reset-password`: real registration, verified password/email-code login, and email recovery.
- `/account`: own profile and decoded raw-image avatar upload; email/password operations; browser sessions; product/device grants; withdrawal; browser/all-device logout; self-disable. Account administration appears only for an operator-configured account administrator.
- `/profiles/:userId`: public identity, motto, region and validated avatar, not private email or account permissions.
- `/authorize/:requestId`: fixed product, capabilities, device and registered callback; approve or deny the actual proof-bound request. The account cookie never becomes a game credential.
- `/account/cloud`: an independent HttpOnly Techmino product session; memory-only access; revision-conditional cloud writes and explicit conflict selection. Restoring a retained cloud version first downloads the current cloud version. This updates cloud data, not files in a running native game.
- `/account/product-callback`: exact original popup/source/origin/state/issuer binding, with authorization data removed from the address bar.

Pinia account/product credentials are not persisted. Only presentation settings use the established settings prefix. Startup removes the observed legacy website token stores. Account requests use no-store; Cadence requests omit credentials. Product browser sessions are stable independent HttpOnly cookies, not native-style rotating refresh tokens.

## PWA and game hosting

Account/consent/profile/product/cloud endpoints never use cached API responses or app-shell navigation fallback. `/play/` is owned by the separately packaged real game runtime and is excluded from website navigation fallback; otherwise the root website worker would replace a game page with the website 404.

The first cutover from an active legacy worker without this scope's cutover marker activates automatically because the legacy page has no usable update prompt. Subsequent updates wait for the visible reload action. Activation removes obsolete website caches and sensitive API entries. Do not serve sensitive callbacks or APIs from a generic cached HTML fallback.

## Observed scope

The actual local HTTPS website and Elysia listener, isolated PostgreSQL and real SMTP were used for browser registration, verification, login, profile editing, PNG avatar upload, public-profile email isolation, recovery/reset, password change, and secure HttpOnly account-cookie inspection. App/worker type checking, lint and a production PWA build passed. A real active worker contained static website assets and no private API responses.

These observations do not imply completed cloud/game authorization, legacy-worker cutover, integrated Cadence withdrawal deadlines, actual gameplay, resource targets, or unexecuted platform/device acceptance. Those remain part of the root implementation plan until their real scenarios pass.
