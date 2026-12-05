/* eslint-env node */

// Configuration for your app
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-js

import { configure } from 'quasar/wrappers';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'fs';
import { sync } from 'globby';
import { resolve } from 'path';
import type { HttpProxy } from 'vite';

// noinspection JSUnusedGlobalSymbols
export default configure((ctx) => {
  return {
    // https://v2.quasar.dev/quasar-cli-vite/prefetch-feature
    // preFetch: true,

    // app boot file (/src/boot)
    // → boot files are part of "main.js"
    // https://v2.quasar.dev/quasar-cli-vite/boot-files
    boot: ['axios', 'bus', 'i18n', 'settings', 'account-session'],

    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#css
    css: ['app.scss'],

    // https://github.com/quasarframework/quasar/tree/dev/extras
    extras: [
      // 'ionicons-v4',
      'mdi-v7',
      // 'fontawesome-v6',
      // 'eva-icons',
      // 'themify',
      // 'line-awesome',
      // 'roboto-font-latin-ext', // this or either 'roboto-font', NEVER both!

      'material-icons',
      'material-icons-round',
    ],

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#build
    build: {
      afterBuild(params) {
        const distDir = params.quasarConf.build?.distDir;
        if (distDir && process.env.DEPLOY_GITHUB_PAGE) {
          const indexHtml = readFileSync(
            resolve(distDir, 'index.html'),
          ).toString();
          const newHtml = indexHtml.replace(
            'href="/manifest.json"',
            'href="manifest.json"',
          );
          writeFileSync(resolve(distDir, 'index.html'), newHtml);

          const paths = sync([resolve(distDir, '**/*.js').replace(/\\/g, '/')]);
          paths.forEach((path) => {
            const content = readFileSync(path).toString();
            if (content.includes('/sw.js')) {
              const newContent = content.replace('/sw.js', 'sw.js');
              writeFileSync(path, newContent);
            }
          });
        }
      },

      alias: {
        css: fileURLToPath(new URL('./src/css', import.meta.url)),
        constants: fileURLToPath(new URL('./src/constants', import.meta.url)),
        types: fileURLToPath(new URL('./src/types', import.meta.url)),
        utils: fileURLToPath(new URL('./src/utils', import.meta.url)),
      },

      target: {
        browser: ['es2022', 'firefox115', 'chrome115', 'safari14'],
        node: 'node20',
      },

      vueRouterMode: 'history', // available values: 'hash', 'history'
      // vueRouterBase,
      // vueDevtools,
      // vueOptionsAPI: false,

      // rebuildCache: true, // rebuilds Vite/linter/etc cache on startup

      // publicPath: '/',
      // analyze: true,
      env: {
        TESSERA_ORIGIN: process.env.TESSERA_ORIGIN || '',
        CADENCE_ORIGIN: process.env.CADENCE_ORIGIN || '',
        TESSERA_ISSUER: process.env.TESSERA_ISSUER || '',
      },
      // rawDefine: {}
      // ignorePublicFolder: true,
      // minify: false,
      // polyfillModulePreload: true,
      // distDir

      // extendViteConf(viteConf) {
      //   viteConf.base = process.env.DEPLOY_GITHUB_PAGE ? '/26F-Studio/' : '/';
      // },
      // viteVuePluginOptions: {},

      vitePlugins: [
        [
          '@intlify/unplugin-vue-i18n/vite',
          {
            // if you want to use Vue I18n Legacy API, you need to set `compositionOnly: false`
            // compositionOnly: false,

            ssr: ctx.modeName === 'ssr',

            // Compile message modules, not the index files that import and compose them.
            include: fileURLToPath(new URL('./src/i18n/*/!(index).ts', import.meta.url)),
          },
        ],
        [
          'vite-plugin-checker',
          {
            vueTsc: {
              tsconfigPath: 'tsconfig.vue-tsc.json',
            },
            eslint: {
              lintCommand: 'eslint "./**/*.{js,ts,mjs,cjs,vue}"',
            },
          },
          { server: false },
        ],
      ],
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#devServer
    devServer: {
      host: '127.0.0.1',
      // https: true
      open: false, // opens a browser window automatically
      proxy: {
        ...(process.env.TESSERA_PROXY_TARGET ? {
          '/api/auth': { target: process.env.TESSERA_PROXY_TARGET, changeOrigin: false },
          '/v1': { target: process.env.TESSERA_PROXY_TARGET, changeOrigin: false },
        } : {}),
        ...(process.env.CADENCE_PROXY_TARGET ? {
          '/cadence': {
            target: process.env.CADENCE_PROXY_TARGET,
            changeOrigin: false,
            ws: true,
            rewrite: (path: string) => path.replace(/^\/cadence/, ''),
            configure(proxy: HttpProxy.Server) {
              proxy.on('proxyReq', request => request.removeHeader('cookie'));
              proxy.on('proxyReqWs', request => request.removeHeader('cookie'));
            },
          },
        } : {}),
      },
    },

    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#framework
    framework: {
      // The settings boot file applies the visitor's saved choice.
      config: { dark: 'auto' },

      // iconSet: 'material-icons', // Quasar icon set
      // lang: 'en-US', // Quasar language pack

      // For special cases outside where the auto-import strategy can have an impact
      // (like functional components as one of the examples),
      // you can manually specify Quasar components/directives to be available everywhere:
      //
      // components: [],
      // directives: [],

      // Quasar plugins
      plugins: ['Dialog'],
    },

    // animations: 'all', // --- includes all animations
    // https://v2.quasar.dev/options/animations
    animations: [],

    // https://v2.quasar.dev/quasar-cli-vite/quasar-config-js#sourcefiles
    // sourceFiles: {
    //   rootComponent: 'src/App.vue',
    //   router: 'src/router/index',
    //   store: 'src/store/index',
    //   pwaRegisterServiceWorker: 'src-pwa/register-service-worker',
    //   pwaServiceWorker: 'src-pwa/custom-service-worker',
    //   pwaManifestFile: 'src-pwa/manifest.json',
    //   electronMain: 'src-electron/electron-main',
    //   electronPreload: 'src-electron/electron-preload'
    //   bexManifestFile: 'src-bex/manifest.json
    // },

    // https://v2.quasar.dev/quasar-cli-vite/developing-pwa/configuring-pwa
    pwa: {
      workboxMode: 'InjectManifest',
      // swFilename: 'sw.js',
      // manifestFilename: 'manifest.json'
      // extendManifestJson (json) {},
      useCredentialsForManifestTag: false,
      injectPwaMetaTags: true,
      // extendPWACustomSWConf (esbuildConf) {},
      // extendGenerateSWOptions (cfg) {},
      extendInjectManifestOptions(options) {
        options.globPatterns = ['**/*.{js,css,html,png,ico,svg,webp,woff2,ttf}'];
        // Gallery screenshots and videos load on demand instead of with every install.
        options.globIgnores = ['**/api/**', '**/v1/**', '**/cadence/**', '**/media/**'];
      },
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-capacitor-apps/configuring-capacitor
    capacitor: {
      hideSplashscreen: true,
    },

    // Full list of options: https://v2.quasar.dev/quasar-cli-vite/developing-electron-apps/configuring-electron
    electron: {
      // extendElectronMainConf (esbuildConf) {},
      // extendElectronPreloadConf (esbuildConf) {},

      // extendPackageJson (json) {},

      // Electron preload scripts (if any) from /src-electron, WITHOUT a file extension
      preloadScripts: ['electron-preload'],

      // specify the debugging port to use for the Electron app when running in development mode
      inspectPort: 5858,

      bundler: 'packager', // 'packager' or 'builder'

      packager: {
        // https://github.com/electron-userland/electron-packager/blob/master/docs/api.md#options
        // OS X / Mac App Store
        // appBundleId: '',
        // appCategoryType: '',
        // osxSign: '',
        // protocol: 'myapp://path',
        // Windows only
        // win32metadata: { ... }
      },

      builder: {
        // https://www.electron.build/configuration/configuration

        appId: '26f-studio',
      },
    },
  };
});
