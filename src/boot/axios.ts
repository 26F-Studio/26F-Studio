import { boot } from 'quasar/wrappers';
import axios from 'axios';
import type { AxiosInstance } from 'axios';
import { tesseraBase } from 'utils/service-origins';

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $axios: AxiosInstance;
    $api: AxiosInstance;
  }
}

const accountApi = axios.create({ baseURL: tesseraBase, withCredentials: true, timeout: 15000 });

export default boot(({ app }) => {
  app.config.globalProperties.$axios = axios;
  app.config.globalProperties.$api = accountApi;
});

export { accountApi };
