<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { createProject, deleteProject, searchTags } from '@/api';
import type { Project, Tag } from '@/types';
import { isObject } from '@/utils/payload';
import { ElTree } from 'element-plus';

const props = defineProps<{ projects: Project[]; selectedId?: number }>();
const emit = defineEmits<{ logout: []; select: [project: Project]; created: [id: number | null]; deleted: [] }>();

const isAdding = ref(false);
const newName = ref('');
const isCreating = ref(false);
const error = ref('');
const deletingId = ref<number | null>(null);
const deleteError = ref('');

const isFilteringByTag = ref(false);
const selectedTag = ref<Tag | null>(null);
const tagQuery = ref('');
const tagResults = ref<Tag[]>([]);
const isSearchingTags = ref(false);
const tagError = ref('');
let lastTagSearch = 0;
let tagTimer: ReturnType<typeof setTimeout> | undefined;

const open = () => {
  newName.value = '';
  error.value = '';
  isAdding.value = true;
};

const toggleTagFilter = () => {
  isAdding.value = false;
  isFilteringByTag.value = !isFilteringByTag.value;
  if (!isFilteringByTag.value) clearTagFilter();
};

const clearTagFilter = () => {
  selectedTag.value = null;
  tagQuery.value = '';
  tagResults.value = [];
  tagError.value = '';
};

const pickTag = (tag: Tag) => {
  selectedTag.value = tag;
  tagQuery.value = tag.name;
  tagResults.value = [];
};

watch(tagQuery, (value) => {
  clearTimeout(tagTimer);
  const pattern = value.trim();
  if (selectedTag.value && pattern !== selectedTag.value.name) {
    selectedTag.value = null;
  }
  if (selectedTag.value) return;
  tagError.value = '';
  if (!pattern) {
    lastTagSearch++;
    tagResults.value = [];
    isSearchingTags.value = false;
    return;
  }
  tagTimer = setTimeout(async () => {
    const current = ++lastTagSearch;
    isSearchingTags.value = true;
    try {
      const found = await searchTags(pattern);
      if (current === lastTagSearch) tagResults.value = found;
    } catch (err) {
      if (current === lastTagSearch) {
        tagResults.value = [];
        tagError.value = err instanceof Error ? err.message : 'Impossible de rechercher ce tag.';
      }
    } finally {
      if (current === lastTagSearch) isSearchingTags.value = false;
    }
  }, 250);
});

onBeforeUnmount(() => clearTimeout(tagTimer));

const filteredProjects = computed(() => {
  if (!selectedTag.value) return props.projects;
  const tagId = selectedTag.value.id;
  return props.projects.filter((project) => project.tagIds?.includes(tagId) ?? false);
});

const removeProject = async (project: Project) => {
  if (deletingId.value !== null) return;
  if (!window.confirm(`Supprimer le projet « ${project.name} » ? Cette action est irréversible.`)) return;
  deletingId.value = project.id;
  deleteError.value = '';
  try {
    await deleteProject(project.id);
    emit('deleted');
  } catch (err) {
    deleteError.value = err instanceof Error ? err.message : 'Impossible de supprimer ce projet.';
  } finally {
    deletingId.value = null;
  }
};

const submit = async () => {
  const name = newName.value.trim();
  if (!name || isCreating.value) return;

  isCreating.value = true;
  error.value = '';
  try {
    const payload = await createProject(name);
    const data = isObject(payload.data) ? payload.data : payload;
    const id = Number(data.id ?? data.idProject ?? data.projectId ?? payload.id ?? NaN);

    emit('created', Number.isFinite(id) ? id : null);
    isAdding.value = false;
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Erreur réseau lors de la création.';
  } finally {
    isCreating.value = false;
  }
};
</script>

<template>
  <aside class="app-sidebar projects-sidebar">
    <button type="button" class="btn btn--outline btn--sm" @click="emit('logout')">Déconnexion</button>

    <div class="list-toolbar">
      <h2>Liste des Projets</h2>

      <button type="button" class="btn btn--sm btn--icon" title="Ajouter un projet" aria-label="Ajouter un projet"
        @click="open">
        +
      </button>

      <button type="button" class="btn btn--outline btn--sm btn--icon"
        :class="{ active: isFilteringByTag || selectedTag !== null }" title="Rechercher un projet par tag"
        aria-label="Rechercher un projet par tag" @click="toggleTagFilter">
        #
      </button>
    </div>

    <form v-if="isAdding" class="new-project-form" @submit.prevent="submit">
      <input v-model="newName" type="text" class="new-project-input" placeholder="Nom du projet..."
        :disabled="isCreating" required autofocus />
      <p v-if="error" class="text-error">{{ error }}</p>
      <div class="new-project-actions">
        <button type="submit" class="btn btn--sm" :disabled="isCreating">
          {{ isCreating ? 'Ajout...' : 'Ajouter' }}
        </button>
        <button type="button" class="btn btn--outline btn--sm" :disabled="isCreating"
          @click="isAdding = false">Annuler</button>
      </div>
    </form>

    <div v-if="isFilteringByTag" class="tag-filter">
      <input v-model="tagQuery" type="search" class="input" placeholder="Filtrer par tag..."
        aria-label="Filtrer les projets par tag" autofocus />

      <p v-if="isSearchingTags" class="text-muted">Recherche en cours...</p>
      <ul v-else-if="tagResults.length > 0" class="list-reset tag-filter-results">
        <li v-for="tag in tagResults" :key="tag.id">
          <button type="button" class="btn btn--outline btn--sm tag-filter-option" @click="pickTag(tag)">
            {{ tag.name }}
          </button>
        </li>
      </ul>
      <p v-else-if="tagQuery.trim() && !selectedTag && !tagError" class="text-muted">Aucun tag trouvé.</p>
      <p v-if="tagError" class="text-error">{{ tagError }}</p>

      <p v-if="selectedTag" class="text-muted">
        « {{ selectedTag.name }} » :
        {{ filteredProjects.length > 0 ? `${filteredProjects.length} projet(s)` : 'aucun projet.' }}
      </p>
    </div>

    <el-tree class="project-list" :data="filteredProjects" node-key="id"
      :props="{ label: 'name', children: 'children' }" :expand-on-click-node="false" :icon="() => null"
      @node-click="(data) => emit('select', data)">
      <template #default="{ data }">
        <div class="project-item" :class="{ active: selectedId === data.id }">
          <div class="project-head">
            <span class="project-name">{{ data.name }}</span>
            <button type="button" class="btn btn--outline btn--sm btn--icon project-delete" title="Supprimer ce projet"
              :aria-label="`Supprimer le projet ${data.name}`" :disabled="deletingId !== null"
              @click.stop="removeProject(data)">
              ×
            </button>
          </div>
          <span class="project-meta">Owner : {{ data.owner }}</span>
        </div>
      </template>
    </el-tree>
  </aside>
</template>

<style scoped>
.list-toolbar {
  display: flex;
  gap: 0.5rem;
}

.list-toolbar .btn.active {
  background: var(--white);
  color: var(--primary);
}

.tag-filter {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.65rem;
  border: 1px solid var(--on-primary-line);
  border-radius: var(--radius);
  background: var(--on-primary-hover);
}

.tag-filter-results {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  max-height: 180px;
  overflow-y: auto;
}

.tag-filter-option {
  width: 100%;
  justify-content: flex-start;
  text-align: left;
  overflow-wrap: anywhere;
}

.projects-sidebar {
  width: 300px;
  height: 100vh;
  overflow: hidden;
}

.new-project-form {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.65rem;
  border: 1px solid var(--on-primary-line);
  border-radius: var(--radius);
  background: var(--on-primary-hover);
}

.new-project-actions {
  display: flex;
  gap: 0.4rem;
}

.project-list {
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

.project-list :deep(.el-tree-node__content) {
  width: 100%;
  min-width: 0;
  padding-right: 0;
}

.project-list :deep(.el-tree-node__content > .project-item) {
  flex: 1 1 auto;
  min-width: 0;
}

.project-item {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.2rem;
  padding: 0.7rem 0.9rem;
  border-radius: var(--radius);
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.project-item:hover {
  background: var(--on-primary-hover);
}

.project-item.active {
  background: var(--white);
  color: var(--primary);
}

.project-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-width: 0;
}

.project-delete {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  font-size: 1rem;
}

.project-item.active .project-delete {
  color: var(--primary);
  border-color: var(--primary);
}

.project-item.active .project-delete:hover:not(:disabled) {
  background: var(--tint);
  border-color: var(--primary);
}

.project-name {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 600;
  font-size: 0.95rem;
  overflow-wrap: anywhere;
}

.project-meta {
  font-size: 0.8rem;
  opacity: 0.85;
  overflow-wrap: anywhere;
}
</style>