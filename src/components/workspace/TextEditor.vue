<!-- src/components/editor/TextEditor.vue -->
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue';
import { Codemirror } from 'vue-codemirror';
import { json } from '@codemirror/lang-json';
import { markdown } from '@codemirror/lang-markdown';
import { cpp } from '@codemirror/lang-cpp';
import { typst } from 'codemirror-typst';
import { python } from '@codemirror/lang-python';
import { java } from '@codemirror/lang-java';
import { syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
import TimerSelect from '@/components/workspace/TimerSelect.vue';

const props = defineProps<{
  currentFile: string;
  isProcessingIncomingPatch: boolean;
}>();

const localContent = defineModel<string>('localContent', { required: true });
const delay = defineModel<number>('delay', { required: true });
// Reset the reactive state when the active file changes


const languageExtension = computed(() => {
  const ext = props.currentFile.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'json':
      return [json(), syntaxHighlighting(defaultHighlightStyle)];
    case 'cpp':
    case 'cc':
    case 'h':
    case 'hpp':
      return [cpp(), syntaxHighlighting(defaultHighlightStyle)];
    case 'py':
      return [python(), syntaxHighlighting(defaultHighlightStyle)];
    case 'java':
      return [java(), syntaxHighlighting(defaultHighlightStyle)];
    case 'typ':
    case 'typst':
      return [typst(), syntaxHighlighting(defaultHighlightStyle)];
    case 'md':
      return [markdown(), syntaxHighlighting(defaultHighlightStyle)];
    default:
      return [];
  }
});


const emit = defineEmits<{ notifDiff: [] }>();
</script>

<template>
  <div class="editor-child">
    <div class="editor-header">
      <h3>Fichier actif : <code>{{ currentFile }}</code></h3>
      <TimerSelect
        v-model:delay="delay"
        :disabled="isProcessingIncomingPatch"
      />
    </div>

    <div class="codemirror-wrapper">
      <codemirror
        v-model="localContent"
        placeholder="Fichier vide... Saisissez votre texte Typst"
        :autofocus="true"
        :indent-with-tab="true"
        :tab-size="2"
        :extensions="languageExtension"
      />
    </div>
  </div>
</template>

<style scoped>
.editor-child {
  border: 1px solid #ddd; border-radius: 8px; padding: 16px; background-color: #ffffff;
  margin-top: 15px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}
.editor-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.editor-header code { background-color: #f4f4f5; padding: 2px 6px; border-radius: 4px; color: #0969da; }
.codemirror-wrapper { border: 1px solid #ccc; border-radius: 4px; overflow: hidden; }
.btn-send {
  background-color: #2da44e; color: white; border: none; padding: 8px 14px; border-radius: 6px;
  cursor: pointer; font-weight: 600;
}
.btn-send:disabled { background-color: #94d3a2; cursor: not-allowed; }

.editor-child {
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 16px;
  background-color: #ffffff;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
  box-sizing: border-box;
}

.editor-header {
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.codemirror-wrapper {
  flex: 1;
  min-height: 0;
  border: 1px solid #ccc;
  border-radius: 4px;
  overflow: hidden;
}

/* Force CodeMirror à remplir .codemirror-wrapper et à scroller dedans */
.codemirror-wrapper :deep(.cm-editor) {
  height: 100%;
}

.codemirror-wrapper :deep(.cm-scroller) {
  overflow: auto;
}
</style>
