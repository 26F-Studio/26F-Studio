<script setup lang="ts">
import { useQuasar } from 'quasar';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
const router = useRouter();
const { t } = useI18n();

const { screen } = useQuasar();

const panelWidth = computed(() => {
  switch (screen.name) {
    case 'xs':
      return '10rem';
    case 'sm':
      return '15rem';
    case 'md':
      return '20rem';
    case 'lg':
      return '25rem';
    case 'xl':
    default:
      return '20rem';
  }
});
</script>

<template>
  <q-card flat :style="{ borderRadius: '2rem', width: panelWidth }" class="cursor-pointer" role="link" tabindex="0" @click="router.push('/account/sign-in')" @keydown.enter="router.push('/account/sign-in')">
    <div class="absolute-bottom-left q-pl-sm">
      <div class="column">
        <div
          class="text-font-redhat-bolder q-pa-sm"
          style="font-size: 2.2rem; line-height: 3rem"
        >
          {{ t('account.signIn') }} / {{ t('account.signUp') }}
        </div>
      </div>
    </div>
  </q-card>
</template>

<style scoped lang="scss"></style>
