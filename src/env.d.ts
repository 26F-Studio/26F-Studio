/* eslint-disable */

declare namespace NodeJS {
  interface ProcessEnv {
    NODE_ENV: string;
    VUE_ROUTER_MODE: 'hash' | 'history' | 'abstract' | undefined;
    TESSERA_ORIGIN: string;
    CADENCE_ORIGIN: string;
    TESSERA_ISSUER: string;
    VUE_ROUTER_BASE: string | undefined;
  }
}
