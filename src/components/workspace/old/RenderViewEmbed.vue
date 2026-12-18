<script setup lang="ts">
import { useRender } from '@/composables/useRender';
import type { useSignal } from '@/composables/useSignal';
import { formatTimestamp } from '@/utils/time';
import { computed, onBeforeUnmount, ref } from 'vue';

const props = defineProps<{
  newRender: ReturnType<typeof useSignal<{ hasNewer: boolean; timestamp: number }>>,
}>();

const emits = defineEmits<{
  'ask-new-render': [timestamp: number ];
}>();

const {renderBlob,loadingRender,renderError,loadRender} = useRender();
const actualTs = ref<number>(0);
let askDelay = ref<number>(250);

props.newRender.on(async ({ hasNewer, timestamp }) => {
  if (!hasNewer || loadingRender.value) return;
  await loadRender();
  console.log('loaded', formatTimestamp())
  if (!renderBlob.value) return; // échec : on réessaiera au prochain tour
  setRenderUrl(renderBlob.value, 'application/pdf');
  actualTs.value = timestamp;
});

const renderUrls = ref<(string | null)[]>([null, null]);
const activeIndex = ref<0 | 1>(0);
const hasAnyUrl = computed(() => Boolean(renderUrls.value[0] || renderUrls.value[1]));



const timer = setInterval(() => {
    emits('ask-new-render', actualTs.value )
}, askDelay.value);

function clearRenderUrl() {
  renderUrls.value.forEach((url) => {
    if (url) URL.revokeObjectURL(url);
  });
  renderUrls.value = [null, null];
}

function setRenderUrl(blob: Blob | null, mimeType?: string) {
  if (!blob) return;

  const nextIndex: 0 | 1 = activeIndex.value === 0 ? 1 : 0;
  const previousUrl = renderUrls.value[nextIndex];
  const targetBlob = mimeType ? new Blob([blob], { type: mimeType }) : blob;
  const nextUrl = URL.createObjectURL(targetBlob);

  renderUrls.value[nextIndex] = nextUrl;

  setTimeout(() => {
    activeIndex.value = nextIndex;
    if (previousUrl) URL.revokeObjectURL(previousUrl);
  }, 150);
}

onBeforeUnmount(() => {
  clearInterval(timer);
  clearRenderUrl();
});
</script>
<template>
  <div class="render-header">
    <p v-if="loadingRender && !hasAnyUrl">Chargement du rendu...</p>
    <p v-else-if="renderError" class="error-text">{{ renderError }}</p>
    <p v-else-if="!hasAnyUrl" class="info-text">Aucun rendu disponible.</p>
  </div>

  <div class="render-body" v-if="hasAnyUrl">
    <embed
      v-for="(url, idx) in renderUrls"
      :key="idx"
      v-show="Boolean(url)"
      :src="url ?? undefined"
      type="application/pdf"
      class="pdf-preview"
      :class="{ active: activeIndex === idx }"
    />
  </div>
</template>
<style scoped>
.render-body { flex: 1; min-height: 0; }
.pdf-preview { width: 100%; height: 100%; border: 0; }
.error-text { color: red; }
.info-text { color: gray; }
.render-body {
  position: relative;
  flex: 1;
  min-height: 0;
}
.pdf-preview {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  opacity: 0;
  pointer-events: none;
  z-index: 0;
}
.pdf-preview.active {
  opacity: 1;
  pointer-events: auto;
  z-index: 1;
}
</style>
