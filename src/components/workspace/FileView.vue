<!-- src/views/CollaborativeEditorView.vue -->
<script setup lang="ts">
import TextEditor from '@/components/workspace/TextEditor.vue';
import { useFileContent } from '@/composables/useFileContent';
import type { TreeNode } from '@/types/workspace';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import * as StructDiff from 'diff';
import type { useSignal } from '@/composables/useSignal';
import { formatTimestamp } from '@/utils/time';

const props = defineProps<{
  selectedFile : TreeNode | null;
  diffReceived: ReturnType<typeof useSignal<string>>
}>();

const emit = defineEmits<{
  notifDiff: [diff: string];
}>();

const {fileContent, loadingFile, fileError, selectFile} = useFileContent();
const textContent = ref<string>('');
const localContent = ref<string>('');
const isProcessingIncomingPatch = ref(false);



/* Gestion du type d'affichage selon type du fichier */
type PreviewKind = 'text' | 'image' | 'pdf' | 'other';

const TEXT_EXT = new Set([
  'typ', 'typst', 'md', 'txt', 'json', 'cpp', 'cc', 'h', 'hpp', 'py', 'java',
]);

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  svg: 'image/svg+xml',
  gif: 'image/gif',
  webp: 'image/webp',
};

const getExtension = (fileName: string | undefined): string =>
  fileName?.split('.').pop()?.toLowerCase() ?? '';

const previewKind = computed<PreviewKind>(() => {
  const blob = fileContent.value;
  if (!props.selectedFile || !blob) return 'other';

  const ext = getExtension(props.selectedFile.name);
  const rawMime = blob.type || IMAGE_MIME_BY_EXT[ext] || (ext === 'pdf' ? 'application/pdf' : '');

  if (TEXT_EXT.has(ext) || rawMime.startsWith('text/') || rawMime === 'application/json') {
    return 'text';
  }
  if (rawMime.startsWith('image/')) {
    return 'image';
  }
  if (rawMime === 'application/pdf') {
    return 'pdf';
  }
  return 'other';
});

const isTextFile = (): boolean => previewKind.value === 'text';
const isImageFile = (): boolean => previewKind.value === 'image';
const isPdfFile = (): boolean => previewKind.value === 'pdf';
const isOtherFile = (): boolean => previewKind.value === 'other';


const mediaUrl = ref<string | null>(null);

function clearMediaUrl() {
  if (mediaUrl.value) {
    URL.revokeObjectURL(mediaUrl.value);
    mediaUrl.value = null;
  }
}

function setMediaUrl(blob: Blob | null, mimeType?: string) {
  clearMediaUrl();
  if (!blob) return;

  const targetBlob = mimeType ? new Blob([blob], { type: mimeType }) : blob;
  mediaUrl.value = URL.createObjectURL(targetBlob);
}

onBeforeUnmount(() => {
  clearMediaUrl();
});

/* Affichage du contenu du fichier */
watch(
  () => props.selectedFile?.id,
  async (id) => {
    if (id === undefined){
      clearMediaUrl();
      fileContent.value = null;
      localContent.value = '';  
      textContent.value = ''
      return;
    }
    await selectFile(id);
    await majContent();
  },
  { immediate: true }
)

const majContent = async () => {
  const blob = fileContent.value;
  const ext = getExtension(props.selectedFile?.name);

  if (blob && isTextFile()) {
    clearMediaUrl();
    const text = await blob.text();
    textContent.value = text;
    localContent.value = text;
  } else if (blob && isImageFile()) {
    textContent.value = '';
    localContent.value = '';
    setMediaUrl(blob, blob.type || IMAGE_MIME_BY_EXT[ext]);
  } else if (blob && isPdfFile()) {
    textContent.value = '';
    localContent.value = '';
    setMediaUrl(blob, blob.type || 'application/pdf');
  } else {
    clearMediaUrl();
    textContent.value = '';
    localContent.value = '';
  }
};

const makePatch = () : string => {
  if(!isTextFile()) return '';

  const filename = props.selectedFile?.path ?? '';
  return StructDiff.createTwoFilesPatch(filename, filename, textContent.value, localContent.value, '', '', {
    context: 0,});
}


/* Gestion des patchs */
const applyIncomingPatch = async (newPatch: string) => {
  if (!newPatch || !isTextFile()) return;
  isProcessingIncomingPatch.value = true;

  const uncommittedLocalChanges = makePatch();
  const newServerVersion = StructDiff.applyPatch(textContent?.value ?? '', newPatch);

  if (newServerVersion !== false) {
    textContent.value = newServerVersion;

    if (!uncommittedLocalChanges || !uncommittedLocalChanges.includes('@@')) {
      localContent.value = newServerVersion;
    } else {
      const mergedLocal = StructDiff.applyPatch(newServerVersion, uncommittedLocalChanges);
      localContent.value = mergedLocal !== false ? mergedLocal : newServerVersion;
    }
  }

  isProcessingIncomingPatch.value = false;
};
props.diffReceived.on(applyIncomingPatch);


/* Gestion de l'envoi */
const sendDiff = () => {
  if (localContent.value === textContent.value || !isTextFile()) return;

  const patchText = makePatch();
  if (patchText && patchText.includes('@@')) {
    emit('notifDiff', patchText);
    console.log('senddiff', formatTimestamp())
    textContent.value = localContent.value;
  }
};

let sendTimer: ReturnType<typeof setTimeout> | undefined;
let sendDelay = ref<number>(250); // délai en ms avant d'envoyer le diff après la dernière frappe
// chaque frappe relance le délai
watch(localContent, () => {
  clearTimeout(sendTimer);
  sendTimer = setTimeout(sendDiff, sendDelay.value);
});
// en changeant de fichier, on annule l'envoi en attente
watch(() => props.selectedFile?.id, () => clearTimeout(sendTimer), { flush: 'sync' });

onBeforeUnmount(() => clearTimeout(sendTimer));
</script>

<template>
  <section class="content-area">
    <p v-if="loadingFile" class="info-text">Chargement du fichier...</p>
    <p v-else-if="fileError" class="error-text">{{ fileError }}</p>
    <div v-else-if="selectedFile" class="viewer-box">
      <TextEditor
      v-if="isTextFile()"
      v-model:localContent="localContent"
      v-model:delay="sendDelay"
      :isProcessingIncomingPatch="isProcessingIncomingPatch"
      :currentFile="selectedFile?.name ?? ''"
      @notifDiff="sendDiff"
      />
      <img v-else-if="isImageFile() && mediaUrl" :src="mediaUrl?? undefined" alt="Image" class="image-preview" />
      <embed v-else-if="isPdfFile() && mediaUrl" :src="mediaUrl ?? undefined" type="application/pdf" class="pdf-preview" />
      <pre v-else>
        {{ fileContent }}
      </pre>
    </div>
    <p v-else class="info-text">Cliquez sur un fichier dans la barre latérale pour afficher son contenu.</p>
  </section>
</template>
<style scoped>
.content-area {
  height: calc(100vh - 48px); /* ajuste 48px selon la hauteur de ton header */
  padding: 12px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.viewer-box {
  flex: 1;
  min-height: 0; /* indispensable en flex pour que l'enfant ne dépasse pas */
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* L'éditeur texte prend toute la place */
.viewer-box > :first-child {
  width: 100%;
  height: 100%;
}

/* Le PDF prend toute la largeur et toute la hauteur dispo */
.pdf-preview {
  width: 100%;
  height: 100%;
  border: none;
  display: block;
}

/* L'image tient dans l'espace dispo sans déformer ni couper */
.image-preview {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  display: block;
}
</style>