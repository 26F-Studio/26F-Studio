const { resolve } = require('node:path');

module.exports = {
  parserOptions: {
    project: resolve(__dirname, '../tsconfig.vue-tsc.json'),
  },

  overrides: [
    {
      files: ['custom-service-worker.ts', 'pwa-env.d.ts'],
      parserOptions: {
        project: resolve(__dirname, './tsconfig.json'),
      },

      env: {
        serviceworker: true,
      },
    },
  ],
};
