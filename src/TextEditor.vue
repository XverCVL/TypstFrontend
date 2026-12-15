<!-- TextEditor.vue -->
<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { Codemirror } from 'vue-codemirror'
import { json } from '@codemirror/lang-json'
import { markdown } from '@codemirror/lang-markdown'
import { cpp } from '@codemirror/lang-cpp'
import * as StructDiff from 'diff'

const props = defineProps<{
  socket: WebSocket | null
  currentFile: string
}>()

const emit = defineEmits<{
  (e: 'log', message: string): void
}>()

const localContent = ref('')
const serverContent = ref('')
const isProcessingIncomingPatch = ref(false)

// 🚀 Réinitialisation des réactifs lors d'un changement de fichier actif
const setContent = (content: string) => {
  serverContent.value = content
  localContent.value = content
}

const applyIncomingPatch = async (newPatch: string) => {
  if (!newPatch) return
  isProcessingIncomingPatch.value = true

  const uncommittedLocalChanges = StructDiff.createTwoFilesPatch(
    props.currentFile,
    props.currentFile,
    serverContent.value,
    localContent.value,
    '',
    '',
    { context: 0 }
  )

  const newServerVersion = StructDiff.applyPatch(serverContent.value, newPatch)

  if (newServerVersion !== false) {
    serverContent.value = newServerVersion

    if (!uncommittedLocalChanges || !uncommittedLocalChanges.includes('@@')) {
      localContent.value = newServerVersion
    } else {
      const mergedLocal = StructDiff.applyPatch(newServerVersion, uncommittedLocalChanges)
      localContent.value = (mergedLocal !== false) ? mergedLocal : newServerVersion
    }
  }

  await nextTick()
  isProcessingIncomingPatch.value = false
}

const languageExtension = computed(() => {
  const ext = props.currentFile.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'json': return [json()]
    case 'cpp': case 'cc': case 'h': case 'hpp': return [cpp()]
    case 'typ': case 'typst': case 'md': return [markdown()]
    default: return []
  }
})

const sendDiff = () => {
  if (!props.socket || props.socket.readyState !== WebSocket.OPEN || isProcessingIncomingPatch.value) {
    return
  }

  if (localContent.value === serverContent.value) return

  const patchText = StructDiff.createTwoFilesPatch(
    props.currentFile,
    props.currentFile,
    serverContent.value,
    localContent.value,
    '',
    '',
    { context: 0 }
  )

  if (patchText && patchText.includes('@@')) {
    const jsonMsg = {
      action: 'diff',
      patch: patchText
    }
    props.socket.send(JSON.stringify(jsonMsg))
    serverContent.value = localContent.value
  }
}

// ⚠️ On expose setContent et applyIncomingPatch
defineExpose({
  setContent,
  applyIncomingPatch
})
</script>

<template>
  <div class="editor-child">
    <div class="editor-header">
      <h3>Fichier actif : <code>{{ currentFile }}</code></h3>
      <button class="btn-send" :disabled="isProcessingIncomingPatch" @click="sendDiff">
        Envoyer les modifications (Diff)
      </button>
    </div>

    <div class="codemirror-wrapper">
      <codemirror
        v-model="localContent"
        placeholder="Fichier vide... Saisissez votre texte Typst"
        :style="{ height: '450px' }"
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
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 16px;
  background-color: #ffffff;
  margin-top: 15px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}
.editor-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.editor-header code {
  background-color: #f4f4f5;
  padding: 2px 6px;
  border-radius: 4px;
  color: #0969da;
}
.codemirror-wrapper {
  border: 1px solid #ccc;
  border-radius: 4px;
  overflow: hidden;
}
.btn-send {
  background-color: #2da44e;
  color: white;
  border: none;
  padding: 8px 14px;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.btn-send:disabled {
  background-color: #94d3a2;
  cursor: not-allowed;
}
</style>