<script setup lang="ts">
import { ref } from 'vue';
import { createProject } from '@/api';
import type { Project } from '@/types';
import { isObject } from '@/utils/payload';

const props = defineProps<{ projects: Project[]; selectedId?: number }>();
const emit = defineEmits<{ logout: []; select: [project: Project]; created: [id: number | null] }>();

const isAdding = ref(false);
const newName = ref('');
const isCreating = ref(false);
const error = ref('');

const open = () => {
  newName.value = '';
  error.value = '';
  isAdding.value = true;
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
  <aside class="sidebar projects-sidebar">
    <div class="sidebar-header">
      <h2>Liste des Projets</h2>
      <button type="button" class="btn btn--outline btn--sm" @click="emit('logout')">Déconnexion</button>
    </div>

    <div class="list-toolbar">
      <button type="button" class="btn btn--sm btn--icon" title="Ajouter un projet" aria-label="Ajouter un projet" @click="open">
        +
      </button>
    </div>

    <form v-if="isAdding" class="new-project-form" @submit.prevent="submit">
      <input
        v-model="newName"
        type="text"
        class="new-project-input"
        placeholder="Nom du projet..."
          :disabled="isCreating"
        required
        autofocus
      />
      <p v-if="error" class="text-error">{{ error }}</p>
      <div class="new-project-actions">
        <button type="submit" class="btn btn--sm" :disabled="isCreating">
          {{ isCreating ? 'Ajout...' : 'Ajouter' }}
        </button>
        <button type="button" class="btn btn--outline btn--sm" :disabled="isCreating" @click="isAdding = false">Annuler</button>
      </div>
    </form>

    <ul class="list-reset project-list">
      <li
        v-for="project in projects"
        :key="project.id"
        class="project-item"
        :class="{ active: selectedId === project.id }"
        @click="emit('select', project)"
      >
        <span class="project-name">{{ project.name }}</span>
        <span class="project-meta">Owner : {{ project.owner }}</span>
      </li>
    </ul>
  </aside>
</template>

<style scoped>
.projects-sidebar { width: 300px; }
.new-project-form {
  display: flex; flex-direction: column; gap: 0.5rem; padding: 0.65rem;
  border: 1px solid var(--on-primary-line); border-radius: var(--radius); background: var(--on-primary-hover);
}
.new-project-actions { display: flex; gap: 0.4rem; }
.project-list { display: flex; flex-direction: column; gap: 0.4rem; }
.project-item {
  display: flex; flex-direction: column; gap: 0.2rem; padding: 0.7rem 0.9rem; border-radius: var(--radius);
  cursor: pointer; transition: background-color 0.15s ease;
}
.project-item:hover { background: var(--on-primary-hover); }
.project-item.active { background: var(--white); color: var(--primary); }
.project-name { font-weight: 600; font-size: 0.95rem; }
.project-meta { font-size: 0.8rem; opacity: 0.85; }
</style>
