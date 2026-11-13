# syntax=docker/dockerfile:1.7
# Static account-website PWA. The public origins are compiled into the bundle at
# build time, exactly like the documented `pnpm run build`; TESSERA_ORIGIN stays
# empty because the website, /api/auth/* and Tessera /v1/* share one origin.
FROM node:24-bookworm-slim AS build

ARG ACCOUNT_HOST
ARG ACCOUNT_PORT=443
ARG GAME_HOST
ARG GAME_PORT=443

RUN npm install --global --no-fund --no-audit pnpm@9.7.1

WORKDIR /src
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .

RUN set -eu; \
    if [ "${ACCOUNT_PORT}" = "443" ]; then issuer="https://${ACCOUNT_HOST}"; else issuer="https://${ACCOUNT_HOST}:${ACCOUNT_PORT}"; fi; \
    if [ "${GAME_PORT}" = "443" ]; then cadence="https://${GAME_HOST}"; else cadence="https://${GAME_HOST}:${GAME_PORT}"; fi; \
    TESSERA_ORIGIN= CADENCE_ORIGIN="${cadence}" TESSERA_ISSUER="${issuer}" pnpm run build

FROM caddy:2.10-alpine

COPY --from=build /src/dist/pwa /srv/pwa
COPY deploy/Caddyfile /etc/caddy/Caddyfile

EXPOSE 8080
