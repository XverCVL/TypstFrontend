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
import { ElSplitter, ElSplitterPanel } from 'element-plus';
import 'element-plus/dist/index.css';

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
  <el-splitter class="editor-layout">
    <el-splitter-panel size="18%" min="10%" max="40%">
      <div class="sidebar">
        <div class="sidebar-header">
          <button type="button" class="small-btn" @click="$router.push('/project-list')">← Projets</button>
          <span class="ws-status" :class="{ online: wsConnected }">
            {{ wsConnected ? 'Room ouverte' : 'Hors room' }}
          </span>
        </div>

        <div class="tree-title-row">
          <h2>{{ projectName || `Projet #${projectId}` }}</h2>
        </div>

        <!-- Arborescence / log -->
        <el-splitter layout="vertical" class="side-splitter">
          <el-splitter-panel min="20%">
            <div class="tree-zone">
              <FileTreeNode
              :tree-change="treeChange"
                @select="onSelectFile"
              />
            </div>
          </el-splitter-panel>
          <el-splitter-panel size="30%" min="10%">
            <LogView
              :new-log="logRespReceived"
              @ask-log="askNewLog"
            />
          </el-splitter-panel>
        </el-splitter>
      </div>
    </el-splitter-panel>

    <!-- Édition -->
    <el-splitter-panel min="15%">
      <div class="pane">
        <FileView 
        :diff-received="diffReceived"
        :selected-file="selectedFile"
        @notif-diff="sendDiff" />
      </div>
    </el-splitter-panel>

    <!-- Rendu -->
    <el-splitter-panel min="15%">
      <div class="pane">
        <RenderView 
        :new-render="renderRespReceived"
        @ask-new-render="askNewRender" />
      </div>
    </el-splitter-panel>

  </el-splitter>
</template>

<style scoped>
.sidebar {
  background-color: #ffffff; border-right: 1px solid #e5e7eb; padding: 1rem;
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

.editor-layout {
  height: 100vh;
  background-color: #f4f6f8;
  font-family: system-ui, -apple-system, sans-serif;
  color: #1f2937;
}
.sidebar {
  width: 100% !important;
  max-width: none !important;
  min-width: 0;
  height: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1rem;
  background-color: #ffffff;
  overflow: hidden;
}
.side-splitter { flex: 1; min-height: 0; }
.tree-zone { height: 100%; overflow: auto; }

.pane {
  height: 100%;
  width: 100%;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
</style>
