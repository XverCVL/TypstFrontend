<!-- src/views/CollaborativeEditorView.vue -->
<script setup lang="ts">
import TextEditor from '@/components/editor/TextEditor.vue';
</script>

<template>
  <TextEditor :socket="null" current-file="main.typ" />
</template>
