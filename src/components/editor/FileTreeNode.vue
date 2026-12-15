<!-- src/components/editor/FileTreeNode.vue (recursive) -->
<script setup lang="ts">
import type { TreeNode } from '@/types';

defineProps<{
  node: TreeNode;
  expandedDirs: Set<string>;
  selectedId?: number | string | null;
}>();

defineEmits<{
  toggle: [path: string];
  select: [file: TreeNode];
}>();
</script>

<template>
  <li class="tree-item">
    <template v-if="node.type === 'directory'">
      <button type="button" class="dir-btn" @click="$emit('toggle', node.path)">
        <span class="arrow">{{ expandedDirs.has(node.path) ? '▾' : '▸' }}</span>
        <span>📁</span>
        <span class="label">{{ node.name }}</span>
      </button>

      <ul v-if="expandedDirs.has(node.path)" class="tree-sublist">
        <FileTreeNode
          v-for="child in node.children"
          :key="child.id"
          :node="child"
          :expanded-dirs="expandedDirs"
          :selected-id="selectedId"
          @toggle="$emit('toggle', $event)"
          @select="$emit('select', $event)"
        />
      </ul>
    </template>

    <button
      v-else
      type="button"
      class="file-btn"
      :class="{ active: selectedId === node.id }"
      @click="$emit('select', node)"
    >
      <span>📄</span>
      <span class="label">{{ node.name }}</span>
    </button>
  </li>
</template>

<style scoped>
.tree-item { margin-bottom: 0.15rem; }
.tree-sublist { list-style: none; margin: 0.15rem 0 0; padding: 0 0 0 0.9rem; border-left: 1px solid #e5e7eb; }
.dir-btn, .file-btn {
  width: 100%; display: flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.5rem; border: none;
  border-radius: 6px; background: transparent; font-size: 0.88rem; text-align: left; cursor: pointer;
}
.dir-btn:hover, .file-btn:hover { background-color: #f3f4f6; }
.file-btn.active { background-color: #eff6ff; color: #1d4ed8; font-weight: 600; }
.arrow { width: 0.75rem; font-size: 0.75rem; color: #6b7280; }
.label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
