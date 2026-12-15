<!-- src/views/ProjectEditorView.vue -->
<script setup lang="ts">
import FileTreeNode from '@/components/editor/FileTreeNode.vue';
import { useProjectWorkspace } from '@/composables/useProjectWorkspace';

const {
  projectId, projectName, treeNodes, expandedDirs, selectedFile, fileContent,
  loadingTree, treeError, loadingFile, fileError, wsConnected,
  loadTree, selectFile, toggleDirectory,
} = useProjectWorkspace();
</script>

<template>
  <div class="editor-layout">
    <aside class="sidebar">
      <div class="sidebar-header">
        <button type="button" class="small-btn" @click="$router.push('/project-list')">← Projets</button>
        <span class="ws-status" :class="{ online: wsConnected }">
          {{ wsConnected ? 'Room ouverte' : 'Hors room' }}
        </span>
      </div>

      <div class="tree-title-row">
        <h2>{{ projectName || `Projet #${projectId}` }}</h2>
        <button type="button" class="small-btn" :disabled="loadingTree || !projectId" @click="loadTree()">↻</button>
      </div>

      <p v-if="loadingTree" class="info-text">Chargement de l'arborescence...</p>
      <p v-else-if="treeError" class="error-text">{{ treeError }}</p>
      <p v-else-if="treeNodes.length === 0" class="info-text">Aucun élément dans le projet.</p>
      <ul v-else class="tree-list">
        <FileTreeNode
          v-for="node in treeNodes"
          :key="node.id"
          :node="node"
          :expanded-dirs="expandedDirs"
          :selected-id="selectedFile?.id"
          @toggle="toggleDirectory"
          @select="selectFile"
        />
      </ul>
    </aside>

    <main class="main-pane">
      <header class="main-header">{{ selectedFile?.path ?? 'Aucun fichier sélectionné' }}</header>

      <section class="content-area">
        <p v-if="loadingFile" class="info-text">Chargement du fichier...</p>
        <p v-else-if="fileError" class="error-text">{{ fileError }}</p>
        <pre v-else-if="selectedFile" class="code-box">{{ fileContent }}</pre>
        <p v-else class="info-text">Cliquez sur un fichier dans la barre latérale pour afficher son contenu.</p>
      </section>
    </main>
  </div>
</template>

<style scoped>
.editor-layout {
  display: flex; min-height: 100vh; background-color: #f4f6f8;
  font-family: system-ui, -apple-system, sans-serif; color: #1f2937;
}
.sidebar {
  width: 280px; background-color: #ffffff; border-right: 1px solid #e5e7eb; padding: 1rem;
  display: flex; flex-direction: column; gap: 0.75rem;
}
.sidebar-header, .tree-title-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
.small-btn {
  padding: 0.35rem 0.65rem; border: 1px solid #d1d5db; border-radius: 6px; background-color: #ffffff;
  font-size: 0.85rem; cursor: pointer;
}
.ws-status {
  font-size: 0.75rem; font-weight: 600; padding: 0.2rem 0.5rem; border-radius: 999px;
  background-color: #f3f4f6; color: #6b7280;
}
.ws-status.online { background-color: #dcfce7; color: #166534; }
.tree-title-row h2 { margin: 0; font-size: 1rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tree-list { list-style: none; margin: 0; padding: 0; }
.main-pane { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.main-header {
  background-color: #ffffff; border-bottom: 1px solid #e5e7eb; padding: 0.85rem 1.5rem;
  font-size: 0.92rem; font-weight: 600;
}
.content-area { flex: 1; padding: 1.5rem; overflow: auto; }
.code-box {
  margin: 0; padding: 1.25rem; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.88rem;
  line-height: 1.5; white-space: pre-wrap; word-break: break-word;
}
.info-text, .error-text { margin: 0; font-size: 0.88rem; color: #6b7280; }
.error-text { color: #b91c1c; }
</style>
