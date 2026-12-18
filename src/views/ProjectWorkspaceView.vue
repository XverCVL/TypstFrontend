<!-- src/views/ProjectEditorView.vue -->
<script setup lang="ts">
import FileTreeNode from '@/components/workspace/FileTree.vue';
import { useProjectWorkspace } from '@/composables/useProjectWorkspace';
import FileTree from '@/components/workspace/FileTree.vue';
import FileView from '@/components/workspace/FileView.vue';
import { ref } from 'vue';
import type { TreeNode } from '@/types/workspace';
import RenderView from '@/components/workspace/RenderView.vue';
import LogView from '@/components/workspace/LogView.vue';


const {
  projectId, projectName, selectedFile, wsConnected, selectFile, treeChange, sendDiff, diffReceived, askNewRender, renderRespReceived, askNewLog, logRespReceived
} = useProjectWorkspace();

const fileTree = ref<InstanceType<typeof FileTree> | null>(null);

function onRefreshTree() {
  fileTree.value?.loadTree();
}

function onSelectFile(file: TreeNode) {
  selectFile(file);
}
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
      </div>
      <div class="tree-zone">
        <FileTreeNode
        :tree-change="treeChange"
          @select="onSelectFile"
        />
      </div>
      <div class="log-zone">
        <LogView
          :new-log="logRespReceived"
          @ask-log="askNewLog"
        />
      </div>
    </aside>

    <main class="main-pane">
      <div class="pane">
        <FileView 
        :diff-received="diffReceived"
        :selected-file="selectedFile"
        @notif-diff="sendDiff" />
      </div>
      <div class="pane">
        <RenderView 
        :new-render="renderRespReceived"
        @ask-new-render="askNewRender" />
      </div>
    </main>

  </div>
</template>

<style scoped>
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

.editor-layout {
  display: flex; height: 100vh; overflow: hidden; background-color: #f4f6f8;
  font-family: system-ui, -apple-system, sans-serif; color: #1f2937;
}
.sidebar { flex-shrink: 0; overflow: auto; } /* en plus de ta règle existante */
.main-pane { flex: 1; min-width: 0; display: flex; }
.pane { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.pane + .pane { border-left: 1px solid #e5e7eb; }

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
.tree-zone { flex: 1; min-height: 0; overflow: auto; }
/* barre latérale */
.sidebar { resize: horizontal; min-width: 220px; max-width: 500px; }

/* séparation éditeur / PDF */
.pane:first-child {
  flex: 0 0 auto; width: 50%; min-width: 250px; max-width: 80%;
  overflow: hidden; resize: horizontal;
}

.log-zone {resize: vertical; min-height: 80px; flex-shrink: 0; overflow: auto;}
</style>
