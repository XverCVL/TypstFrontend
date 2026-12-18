<!-- src/components/project/ProjectTags.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { useProjectTags } from '@/composables/useProjectTags';
import type { Project } from '@/types';
import type { Tag } from '@/types/tag';
import TagSearchPanel from './TagSearchPanel.vue';

const props = defineProps<{ project: Project }>();

const syncTagId = (tag: Tag, present: boolean) => {
    const ids = props.project.tagIds ?? [];
    props.project.tagIds = present ? [...ids.filter((id) => id !== tag.id), tag.id] : ids.filter((id) => id !== tag.id);
};

const { tags, loading, error, busyIds, add, remove } = useProjectTags(() => props.project.id, {
    added: (tag) => syncTagId(tag, true),
    removed: (tag) => syncTagId(tag, false),
});

const isAdding = ref(false);
watch(() => props.project.id, () => { isAdding.value = false; }); 
</script>

<template>
    <div class="tags-section">
        <div class="tags-header">
            <h3>Tags ({{ tags.length }}) :</h3>
            <button type="button" class="btn btn--outline btn--sm" @click="isAdding = !isAdding">
                {{ isAdding ? '× Fermer' : '+ Ajouter' }}
            </button>
        </div>

        <TagSearchPanel v-if="isAdding" :exclude-ids="tags.map((t) => t.id)" @picked="add" />

        <p v-if="loading" class="text-muted">Chargement des tags...</p>
        <ul v-else-if="tags.length > 0" class="list-reset tag-chips">
            <li v-for="tag in tags" :key="tag.id" class="tag-chip">
                <span class="tag-chip-name">{{ tag.name }}</span>
                <button type="button" class="tag-chip-remove" :disabled="busyIds.has(tag.id)"
                    :aria-label="`Retirer le tag ${tag.name}`" @click="remove(tag)">×</button>
            </li>
        </ul>
        <p v-else-if="!error" class="text-muted">Aucun tag sur ce projet.</p>
        <p v-if="error" class="text-error">{{ error }}</p>
    </div>
</template>

<style scoped>
.tags-section {
    margin-bottom: 1.5rem;
}

.tags-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.65rem;
}

.tags-header h3 {
    margin: 0;
    font-size: 1rem;
}

.tag-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
}

.tag-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    max-width: 100%;
    padding: 0.2rem 0.3rem 0.2rem 0.7rem;
    background: var(--tint);
    border: 1px solid var(--line);
    border-radius: 999px;
    font-size: 0.86rem;
}

.tag-chip-name {
    overflow-wrap: anywhere;
}

.tag-chip-remove {
    width: 22px;
    height: 22px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--primary);
    font-size: 1.1rem;
    line-height: 1;
    cursor: pointer;
}

.tag-chip-remove:hover:not(:disabled) {
    background: var(--line);
}

.tag-chip-remove:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}
</style>