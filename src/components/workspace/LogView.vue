<script setup lang="ts">
import { useLog } from '@/composables/useLog';
import type { useSignal } from '@/composables/useSignal';
import { onBeforeUnmount, ref, watch } from 'vue';
import TimerSelect from './TimerSelect.vue';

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
    <div class="log-header">
      <h3 class="log-title">LOG</h3>
      <TimerSelect
        v-model:delay="askDelay"
      />
    </div>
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
.log-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;      /* indispensable : sans ça, un enfant flex ne peut pas rétrécir */
  overflow: hidden;
}

.log-title {
  flex: 0 0 auto;
  margin: 0 0 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.log-panel {
  flex: 1 1 0;        /* prend l'espace restant, jamais plus */
  min-height: 0;      /* autorise le scroll interne au lieu de grandir */
  overflow: auto;
  padding: 8px 12px;
  border-top: 1px solid #e5e7eb;
  background: #f9fafb;
  font: 0.8rem/1.5 monospace;
  white-space: pre-wrap;
  overflow-wrap: anywhere;  /* les longues lignes passent à la ligne */
}

.log-panel p { margin: 0; }
.error { color: #b91c1c; }
.log-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  flex: 0 0 auto;
}

.log-header .log-title {
  margin: 0;   /* remplace le margin-bottom du titre, déjà porté par .log-header */
}

/* Réduit le TimerSelect (voir ci-dessous) */
.log-header :deep(.timer-select),
.log-header :deep(input),
.log-header :deep(select) {
  font-size: 0.75rem;
}
.log-header :deep(input),
.log-header :deep(select) {
  width: 4.5rem;
  padding: 2px 4px;
}
</style>