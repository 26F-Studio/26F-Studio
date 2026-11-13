import axios from 'axios';
import { ref } from 'vue';

export function useAccountFeedback() {
  const busy = ref(false);
  const error = ref('');
  const message = ref('');
  async function run(action: () => Promise<void>) {
    if (busy.value) return;
    busy.value = true;
    error.value = '';
    message.value = '';
    try { await action(); }
    catch (cause) {
      if (axios.isAxiosError(cause)) error.value = cause.response?.data?.error?.message || cause.message;
      else error.value = cause instanceof Error ? cause.message : 'The request could not be completed.';
    } finally { busy.value = false; }
  }
  return { busy, error, message, run };
}
