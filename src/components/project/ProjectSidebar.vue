<script setup lang="ts">
import { ref } from 'vue';
import { createProject } from '@/api';
import type { Project } from '@/types';
import { isObject } from '@/utils/payload';

const props = defineProps<{ projects: Project[]; selectedId?: number }>();
const emit = defineEmits<{ logout: []; select: [project: Project]; created: [project: Project] }>();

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
    const ownerId = Number(data.id_owner ?? NaN);

    emit('created', {
      id: Number.isFinite(id) ? id : Math.max(0, ...props.projects.map((p) => p.id)) + 1,
      name: typeof data.projectName === 'string' ? data.projectName : typeof data.name === 'string' ? data.name : name,
      owner: 'Moi',
      ownerId: Number.isFinite(ownerId) ? ownerId : null,
      canWrite: true,
      collaborators: [],
    });
    isAdding.value = false;
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Erreur réseau lors de la création.';
  } finally {
    isCreating.value = false;
  }
};
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <h2>Liste des Projets</h2>
      <button type="button" class="logout-btn" @click="emit('logout')">Déconnexion</button>
    </div>

    <div class="list-toolbar">
      <button type="button" class="add-btn" title="Ajouter un projet" aria-label="Ajouter un projet" @click="open">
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
      <p v-if="error" class="create-error">{{ error }}</p>
      <div class="new-project-actions">
        <button type="submit" class="save-project-btn" :disabled="isCreating">
          {{ isCreating ? 'Ajout...' : 'Ajouter' }}
        </button>
        <button type="button" class="cancel-project-btn" :disabled="isCreating" @click="isAdding = false">Annuler</button>
      </div>
    </form>

    <ul class="project-list">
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
.sidebar {
  width: 300px; background-color: #ffffff; border-right: 1px solid #e5e7eb; padding: 1.25rem;
  display: flex; flex-direction: column;
}
.sidebar-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; }
.sidebar-header h2 { margin: 0; font-size: 1.2rem; color: #1f2937; }
.logout-btn {
  padding: 0.35rem 0.65rem; border: 1px solid #d1d5db; border-radius: 4px; background-color: transparent;
  color: #4b5563; font-size: 0.85rem; cursor: pointer;
}
.logout-btn:hover { background-color: #f9fafb; color: #111827; }
.list-toolbar { display: flex; justify-content: flex-start; margin-bottom: 1.25rem; }
.add-btn {
  width: 28px; height: 28px; border: 1px solid #d1d5db; border-radius: 6px; background-color: #f9fafb;
  color: #1f2937; font-size: 1.1rem; line-height: 1; font-weight: 600; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
}
.add-btn:hover { background-color: #eff6ff; border-color: #3b82f6; color: #2563eb; }
.new-project-form {
  display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 0.75rem; padding: 0.65rem;
  background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px;
}
.new-project-input { padding: 0.45rem 0.6rem; border: 1px solid #d1d5db; border-radius: 4px; font-size: 0.9rem; }
.create-error { margin: 0; font-size: 0.8rem; color: #b91c1c; }
.new-project-actions { display: flex; gap: 0.4rem; }
.save-project-btn {
  padding: 0.35rem 0.7rem; border: none; border-radius: 4px; background-color: #3b82f6; color: #ffffff;
  font-size: 0.82rem; font-weight: 600; cursor: pointer;
}
.save-project-btn:hover { background-color: #2563eb; }
.cancel-project-btn {
  padding: 0.35rem 0.7rem; border: 1px solid #d1d5db; border-radius: 4px; background-color: #ffffff;
  color: #4b5563; font-size: 0.82rem; cursor: pointer;
}
.cancel-project-btn:hover { background-color: #f3f4f6; }
.project-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
.project-item {
  padding: 0.75rem 0.9rem; border-radius: 6px; border: 1px solid transparent; cursor: pointer;
  display: flex; flex-direction: column; gap: 0.2rem;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.project-item:hover { background-color: #f3f4f6; }
.project-item.active { background-color: #eff6ff; border-color: #3b82f6; }
.project-name { font-weight: 600; color: #1f2937; font-size: 0.95rem; }
.project-meta { font-size: 0.8rem; color: #6b7280; }
</style>
