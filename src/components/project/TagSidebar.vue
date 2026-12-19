<!-- src/components/project/TagSidebar.vue -->
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ElTree } from 'element-plus';
import { useTagList } from '@/composables/useTagList';
import type { Tag } from '@/types/tag';

const emit = defineEmits<{ deleted: [tagId: number] }>();

const { tags, loading, creating, deletingId, error, load, create, remove } = useTagList();

const isAdding = ref(false);
const newName = ref('');

onMounted(load);

const open = () => {
    newName.value = '';
    error.value = '';
    isAdding.value = true;
};

const close = () => {
    isAdding.value = false;
    error.value = '';
};

const submit = async () => {
    if (await create(newName.value)) isAdding.value = false;
};

const confirmDelete = async (tag: Tag) => {
    if (!window.confirm(`Supprimer le tag « ${tag.name} » ? Il sera retiré de tous les projets.`)) return;
    if (await remove(tag)) emit('deleted', tag.id);
};
</script>

<template>
    <aside class="app-sidebar tags-sidebar">
        <div class="app-sidebar-header">
            <h2>Mes tags</h2>
            <button type="button" class="btn btn--sm btn--icon" title="Ajouter un tag" aria-label="Ajouter un tag"
                @click="open">
                +
            </button>
        </div>

        <form v-if="isAdding" class="new-tag-form" @submit.prevent="submit">
            <input v-model="newName" type="text" class="input" maxlength="255" placeholder="Nom du tag..."
                aria-label="Nom du nouveau tag" :disabled="creating" required autofocus />
            <div class="new-tag-actions">
                <button type="submit" class="btn btn--sm" :disabled="creating || !newName.trim()">
                    {{ creating ? 'Ajout...' : 'Ajouter' }}
                </button>
                <button type="button" class="btn btn--outline btn--sm" :disabled="creating"
                    @click="close">Annuler</button>
            </div>
        </form>

        <p v-if="error" class="text-error">{{ error }}</p>
        <p v-if="loading" class="text-muted">Chargement des tags...</p>
        <p v-else-if="!tags.length && !error" class="text-muted">Aucun tag. Cliquez sur + pour en créer un.</p>

        <el-tree class="tag-list" :data="tags" node-key="id" :props="{ label: 'name', children: 'children' }"
            :expand-on-click-node="false" :icon="() => null">
            <template #default="{ data }">
                <div class="tag-item">
                    <span class="tag-name">{{ data.name }}</span>
                    <button type="button" class="btn btn--outline btn--sm btn--icon" title="Supprimer ce tag"
                        :aria-label="`Supprimer le tag ${data.name}`" :disabled="deletingId !== null"
                        @click.stop="confirmDelete(data)">
                        ×
                    </button>
                </div>
            </template>
        </el-tree>
    </aside>
</template>

<style scoped>
.tags-sidebar {
    width: 280px;
    height: 100vh;
    overflow: hidden;
}

.new-tag-form {
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.65rem;
    border: 1px solid var(--on-primary-line);
    border-radius: var(--radius);
    background: var(--on-primary-hover);
}

.new-tag-actions {
    display: flex;
    gap: 0.4rem;
}

.tag-list {
    --el-tree-node-hover-bg-color: transparent;
    --el-tree-node-content-height: auto;
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding-right: 0.25rem;
    background: transparent;
    color: inherit;
}

.tag-item {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-radius: var(--radius);
    transition: background-color 0.15s ease;
}

.tag-item:hover {
    background: var(--on-primary-hover);
}

.tag-name {
    font-weight: 500;
    font-size: 0.92rem;
    overflow-wrap: anywhere;
}

.tag-item .btn--icon {
    flex-shrink: 0;
}
</style>