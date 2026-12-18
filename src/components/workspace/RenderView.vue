<script setup lang="ts">
import { useRender } from '@/composables/useRender';
import type { useSignal } from '@/composables/useSignal';
import { formatTimestamp } from '@/utils/time';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';
import { EventBus, PDFLinkService, PDFViewer } from 'pdfjs-dist/web/pdf_viewer.mjs';
import 'pdfjs-dist/web/pdf_viewer.css';
import { onBeforeUnmount, onMounted, ref } from 'vue';
import TimerSelect from './TimerSelect.vue';
import { Download } from '@element-plus/icons-vue';
import 'element-plus/es/components/button/style/css';
import { ElButton } from 'element-plus';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const props = defineProps<{
  newRender: ReturnType<typeof useSignal<{ hasNewer: boolean; timestamp: number }>>,
}>();

const emits = defineEmits<{
  'ask-new-render': [timestamp: number ];
}>();

const {renderBlob,loadingRender,renderError,loadRender} = useRender();
const actualTs = ref<number>(0);
let askDelay = ref<number>(250);


const hasPdf = ref(false);
const activeIndex = ref<0 | 1>(0);
const containers = ref<(HTMLDivElement | null)[]>([null, null]);
const viewers = ref<(HTMLDivElement | null)[]>([null, null]);

type Slot = {
  container: HTMLDivElement;
  eventBus: EventBus;
  viewer: PDFViewer;
  linkService: PDFLinkService;
  task: pdfjsLib.PDFDocumentLoadingTask | null;
};

const slots: Slot[] = [];
const sharedWorker = new pdfjsLib.PDFWorker();
let busy = false;


const timer = setInterval(() => {
    emits('ask-new-render', actualTs.value )
}, askDelay.value);


/* Affichage */

props.newRender.on(async ({ hasNewer, timestamp }) => {
  if (!hasNewer || busy || loadingRender.value) return;
  busy = true;
  try {
    await loadRender();
    console.log('loaded', formatTimestamp());
    if (!renderBlob.value) return;
    await applyPdfBlob(renderBlob.value);
    actualTs.value = timestamp;
  } catch (e) {
    console.error('Erreur PDF.js', e);
  } finally {
    busy = false;
  }
});

function createSlot(i: 0 | 1): Slot {
  const eventBus = new EventBus();
  const linkService = new PDFLinkService({ eventBus });
  const viewer = new PDFViewer({
    container: containers.value[i]!,
    viewer: viewers.value[i]!,
    eventBus,
    linkService,
    textLayerMode: 1,
    annotationMode: 0,
  });
  linkService.setViewer(viewer);
  return { container: containers.value[i]!, eventBus, viewer, linkService, task: null };
}

async function applyPdfBlob(blob: Blob) {
  const cur = slots[activeIndex.value];
  const nextIndex: 0 | 1 = activeIndex.value === 0 ? 1 : 0;
  const next = slots[nextIndex];

  const scale = hasPdf.value ? cur.viewer.currentScaleValue || 'page-width' : 'page-width';
  const scrollTop = hasPdf.value ? cur.container.scrollTop : 0;

  const data = new Uint8Array(await blob.arrayBuffer());
  const task = pdfjsLib.getDocument({ data, worker: sharedWorker });
  const doc = await task.promise;

  await new Promise<void>((resolve) => {
    next.eventBus.on('pagesinit', () => {
      next.viewer.currentScaleValue = scale;
    }, { once: true });
    next.eventBus.on('pagerendered', () => {
      next.container.scrollTop = scrollTop;
      resolve();
    }, { once: true });
    next.viewer.setDocument(doc);
    next.linkService.setDocument(doc, null);
  });

  activeIndex.value = nextIndex;
  hasPdf.value = true;

  const old = cur.task;
  next.task = task;
  cur.task = null;
  await old?.destroy();
}

/* Resize */
let resizeObserver: ResizeObserver | null = null;
let resizeRaf = 0;

function refitActive() {
  if (!hasPdf.value) return;
  const v = slots[activeIndex.value]?.viewer;
  if (!v || !v.pdfDocument) return;
  // ne touche pas au zoom si l'utilisateur est en zoom numérique
  if (v.currentScaleValue === 'page-width' || v.currentScaleValue === 'auto') {
    v.currentScaleValue = 'page-width';
  }
}

function setupResizeObserver() {
  const target = containers.value[0]?.parentElement; // .render-body
  if (!target) return;
  resizeObserver = new ResizeObserver(() => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(refitActive);
  });
  resizeObserver.observe(target);
}

/* Montage et démontage */
onMounted(() => {
  slots[0] = createSlot(0);
  slots[1] = createSlot(1);
  setupResizeObserver();
});

onBeforeUnmount(async () => {
  clearInterval(timer);
  for (const s of slots) {
    await s.task?.destroy();
    s.viewer.cleanup();
  }
  sharedWorker.destroy();
  resizeObserver?.disconnect();
  cancelAnimationFrame(resizeRaf);
});


/* Téléchargement */
function downloadPdf() {
  if (!renderBlob.value) return;
  const url = URL.createObjectURL(renderBlob.value);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'rendu.pdf';
  a.click();
  URL.revokeObjectURL(url);
}
</script>
<template>
  <div class="render-header">
    <div class="header-title">
      <h3>Rendu actif</h3>
      <el-button type="primary" size="small" :icon="Download" :disabled="!renderBlob" @click="downloadPdf">Télécharger</el-button>
      <TimerSelect
        v-model:delay="askDelay"
      />
    </div>
    <p v-if="loadingRender && !hasPdf">Chargement du rendu...</p>
    <p v-else-if="renderError" class="error-text">{{ renderError }}</p>
    <p v-else-if="!hasPdf" class="info-text">Aucun rendu disponible.</p>
  </div>

  <div class="render-body">
    <div
      v-for="i in [0, 1]"
      :key="i"
      :ref="(el) => (containers[i] = el as HTMLDivElement)"
      class="viewer-container"
      :class="{ active: activeIndex === i }"
    >
      <div :ref="(el) => (viewers[i] = el as HTMLDivElement)" class="pdfViewer" />
    </div>
  </div>
</template>
<style scoped>
.error-text { color: red; }
.info-text { color: gray; }
.render-body {
  position: relative;
  flex: 1;
  min-height: 0;
}
.viewer-container {
  position: absolute;
  inset: 0;
  overflow: auto;
  opacity: 0;
  pointer-events: none;
  z-index: 0;
}
.viewer-container.active {
  opacity: 1;
  pointer-events: auto;
  z-index: 1;
}
:deep(.pdfViewer .page) {
  margin: 8px auto;
  border: 0;
}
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