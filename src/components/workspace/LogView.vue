<script setup lang="ts">
import { useLog } from '@/composables/useLog';
import type { useSignal } from '@/composables/useSignal';
import { onBeforeUnmount, ref, watch } from 'vue';

const props = defineProps<{
    newLog: ReturnType<typeof useSignal<boolean>>,
}>();

const emits = defineEmits<{
  'ask-log': [cursor: number ];
}>();

const {cursor, logContent, logError, logLoading, getLog} = useLog(); 

props.newLog.on(async (hasNewer) => {
    if (!hasNewer || logLoading.value) return;
    await getLog();
    console.log('loaded log')
    if (!logContent.value) return; // échec : on réessaiera au prochain tour
});

let askDelay = ref(2000);
const timer = setInterval(() => emits('ask-log', cursor.value), askDelay.value);
onBeforeUnmount(() => clearInterval(timer));

const box = ref<HTMLElement | null>(null);
watch(logContent, () => {
  if (box.value) box.value.scrollTop = box.value.scrollHeight;
}, { flush: 'post' });

</script>
<template>
<div class="log-wrapper">
    <h3 class="log-title">LOG</h3>
    <div ref="box" class="log-panel">
      <p v-if="logError" class="error">{{ logError }}</p>
      <p v-if="!logContent">Aucun log.</p>
      <div v-for="(line, i) in logContent.split('\n')" :key="i" :class="{ error: line.includes('error') }">
        {{ line }}
      </div>
    </div>
  </div>

</template>

<style scoped>
.log-panel {
  height: 85%; overflow: auto; padding: 3% 5%;
  border-top: 1px solid #e5e7eb; background: #f9fafb;
  font: 0.8rem/1.5 monospace; white-space: pre-wrap;
}
.log-panel p { margin: 0; }
.error { color: #b91c1c; }
.log-wrapper { height: 100%; overflow: hidden; }
.log-title {
  margin: 0 0 3%; font-size: 0.75rem; font-weight: 600; color: #6b7280;
  text-transform: uppercase; letter-spacing: 0.05em;
}
/* .log-panel {
  height: 160px; flex-shrink: 0; overflow: auto; padding: 8px 12px;
  border-top: 1px solid #e5e7eb; background: #f9fafb;
  font: 0.8rem/1.5 monospace; white-space: pre-wrap;
}
.log-panel p { margin: 0; }
.error { color: #b91c1c; }
.log-wrapper { flex-shrink: 0; }
.log-title {
  margin: 0 0 0.5rem; font-size: 0.75rem; font-weight: 600; color: #6b7280;
  text-transform: uppercase; letter-spacing: 0.05em;
} */
</style>