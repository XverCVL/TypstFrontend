<script setup lang="ts">
import { useRender } from '@/composables/useRender';
import type { useSignal } from '@/composables/useSignal';
import { formatTimestamp } from '@/utils/time';
import { onBeforeUnmount, ref } from 'vue';
import TimerSelect from './TimerSelect.vue';

const props = defineProps<{
  newRender: ReturnType<typeof useSignal<{ hasNewer: boolean; timestamp: number }>>,
}>();

const emits = defineEmits<{
  'ask-new-render': [timestamp: number];
}>();

const { renderBlob, loadingRender, renderError, loadRender } = useRender();
const actualTs = ref<number>(0);
let askDelay = ref<number>(250);

const hasPdf = ref(false);
const frame = ref<HTMLIFrameElement | null>(null);
let appPromise: Promise<any> | null = null;
let busy = false;

// Charge le viewer une seule fois et renvoie son application
function getApp(): Promise<any> {
  if (!appPromise) {
    appPromise = new Promise((resolve) => {
      const iframe = frame.value!;
      iframe.addEventListener('load', async () => {
        const app = (iframe.contentWindow as any).PDFViewerApplication;
        await app.initializedPromise;
        resolve(app);
      }, { once: true });
      iframe.src = '/pdfjs/web/viewer.html';
    });
  }
  return appPromise;
}

async function showPdf(blob: Blob) {
  const app = await getApp();
  const page = app.page || 1;
  const scale = app.pdfViewer?.currentScaleValue;
  const data = new Uint8Array(await blob.arrayBuffer());

  app.eventBus.on('pagesloaded', () => {
    if (scale) app.pdfViewer.currentScaleValue = scale;
    app.page = Math.min(page, app.pagesCount);
  }, { once: true });

  await app.open({ data });
  hasPdf.value = true;
}

props.newRender.on(async ({ hasNewer, timestamp }) => {
  if (!hasNewer || busy || loadingRender.value) return;
  busy = true;
  try {
    await loadRender();
    console.log('loaded', formatTimestamp());
    if (!renderBlob.value) return;
    await showPdf(renderBlob.value);
    actualTs.value = timestamp;
  } catch (e) {
    console.error('Erreur viewer PDF', e);
  } finally {
    busy = false;
  }
});

const timer = setInterval(() => {
  emits('ask-new-render', actualTs.value);
}, askDelay.value);

onBeforeUnmount(() => {
  clearInterval(timer);
});
</script>

<template>
  <div class="render-header">
    <div class="header-title">
      <h3>Rendu actif</h3>
      <TimerSelect v-model:delay="askDelay" />
    </div>
    <p v-if="loadingRender && !hasPdf">Chargement du rendu...</p>
    <p v-else-if="renderError" class="error-text">{{ renderError }}</p>
    <p v-else-if="!hasPdf" class="info-text">Aucun rendu disponible.</p>
  </div>

  <div class="render-body">
    <iframe ref="frame" class="pdf-frame" :class="{ hidden: !hasPdf }" />
  </div>
</template>

<style scoped>
.render-body { position: relative; flex: 1; min-height: 0; }
.pdf-frame { width: 100%; height: 100%; border: 0; }
.pdf-frame.hidden { visibility: hidden; }
.error-text { color: red; }
.info-text { color: gray; }
.header-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.header-title h3 {
  margin: 0;
}
</style>