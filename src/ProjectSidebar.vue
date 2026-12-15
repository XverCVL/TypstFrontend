<!-- src/ProjectSidebar.vue -->
<script setup lang="ts">
import { ref } from 'vue';

export interface Collaborator {
  id: number;
  name: string;
  role: 'Édition' | 'Lecture';
}

export interface Project {
  id: number;
  name: string;
  owner: string | number;
  canWrite?: boolean;
  collaborators: Collaborator[];
}

const projects = defineModel<Project[]>('projects', { required: true });
const selectedProject = defineModel<Project | null>('selectedProject', { default: null });

const emit = defineEmits<{
  back: [];
}>();

const isAddingProject = ref(false);
const newProjectName = ref('');
const isCreating = ref(false);
const createError = ref('');

const startAddingProject = () => {
  newProjectName.value = '';
  createError.value = '';
  isAddingProject.value = true;
};

const cancelAddingProject = () => {
  newProjectName.value = '';
  createError.value = '';
  isAddingProject.value = false;
};

const addProject = async (name: string) => {
isCreating.value = true;
  createError.value = '';

  try {
    const response = await fetch('/back/projects/create', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ projectName: name }),
    });

    const rawText = await response.text();
    let payload: Record<string, unknown> = {};
    if (rawText) {
      try {
        payload = JSON.parse(rawText);
      } catch {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${rawText}`);
        }
      }
    }

    if (!response.ok) {
      throw new Error(
        typeof payload.message === 'string'
          ? payload.message
          : `Erreur lors de la création (HTTP ${response.status})`,
      );
    }

    const nestedData =
      typeof payload.data === 'object' && payload.data !== null
        ? (payload.data as Record<string, unknown>)
        : payload;
    const rawId =
      nestedData.id ?? nestedData.idProject ?? nestedData.projectId ?? payload.id;
    const nextId =
      typeof rawId === 'number'
        ? rawId
        : typeof rawId === 'string' && Number.isFinite(Number(rawId))
          ? Number(rawId)
          : projects.value.length > 0
            ? Math.max(...projects.value.map((p) => p.id)) + 1
            : 1;
    const resolvedName =
      typeof nestedData.projectName === 'string'
        ? nestedData.projectName
        : typeof nestedData.name === 'string'
          ? nestedData.name
          : name;

    const created: Project = {
      id: nextId,
      name: resolvedName,
      owner:
        typeof nestedData.id_owner === 'number' || typeof nestedData.id_owner === 'string'
          ? nestedData.id_owner
          : 'Moi',
      canWrite: true,
      collaborators: [],
    };

    projects.value.push(created);
    selectedProject.value = created;
    newProjectName.value = '';
    isAddingProject.value = false;
  } catch (err) {
    createError.value =
      err instanceof Error ? err.message : 'Erreur réseau lors de la création.';
  } finally {
    isCreating.value = false;
  }
};

const submitNewProject = async () => {
  const trimmedName = newProjectName.value.trim();
  if (!trimmedName || isCreating.value) return;

  await addProject(trimmedName);
};
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <h2>Liste des Projets</h2>
      <button type="button" class="back-btn" @click="emit('back')">
        ← Retour
      </button>
    </div>

    <div class="list-toolbar">
      <button
        type="button"
        class="add-btn"
        title="Ajouter un projet"
        aria-label="Ajouter un projet"
        @click="startAddingProject"
      >
        +
      </button>
    </div>

    <form v-if="isAddingProject" class="new-project-form" @submit.prevent="submitNewProject">
      <input
        v-model="newProjectName"
        type="text"
        class="new-project-input"
        placeholder="Nom du projet..."
        :disabled="isCreating"
        required
        autofocus
      />
      <p v-if="createError" class="create-error">{{ createError }}</p>
      <div class="new-project-actions">
        <button type="submit" class="save-project-btn" :disabled="isCreating">
          {{ isCreating ? 'Ajout...' : 'Ajouter' }}
        </button>
        <button
          type="button"
          class="cancel-project-btn"
          :disabled="isCreating"
          @click="cancelAddingProject"
        >
          Annuler
        </button>
      </div>
    </form>

    <ul class="project-list">
      <li
        v-for="project in projects"
        :key="project.id"
        class="project-item"
        :class="{ active: selectedProject?.id === project.id }"
        @click="selectedProject = project"
      >
        <span class="project-name">{{ project.name }}</span>
        <span class="project-meta">Owner : {{ project.owner }}</span>
      </li>
    </ul>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 300px;
  background-color: #ffffff;
  border-right: 1px solid #e5e7eb;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
}

.sidebar-header h2 {
  margin: 0;
  font-size: 1.2rem;
  color: #1f2937;
}

.back-btn {
  padding: 0.35rem 0.65rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background-color: transparent;
  color: #4b5563;
  font-size: 0.85rem;
  cursor: pointer;
}

.back-btn:hover {
  background-color: #f9fafb;
  color: #111827;
}

.list-toolbar {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 1.25rem;
}

.add-btn {
  width: 28px;
  height: 28px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background-color: #f9fafb;
  color: #1f2937;
  font-size: 1.1rem;
  line-height: 1;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.add-btn:hover {
  background-color: #eff6ff;
  border-color: #3b82f6;
  color: #2563eb;
}

.new-project-form {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  padding: 0.65rem;
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
}

.new-project-input {
  padding: 0.45rem 0.6rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 0.9rem;
}

.create-error {
  margin: 0;
  font-size: 0.8rem;
  color: #b91c1c;
}

.new-project-actions {
  display: flex;
  gap: 0.4rem;
}

.save-project-btn {
  padding: 0.35rem 0.7rem;
  border: none;
  border-radius: 4px;
  background-color: #3b82f6;
  color: #ffffff;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.save-project-btn:hover {
  background-color: #2563eb;
}

.cancel-project-btn {
  padding: 0.35rem 0.7rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  background-color: #ffffff;
  color: #4b5563;
  font-size: 0.82rem;
  cursor: pointer;
}

.cancel-project-btn:hover {
  background-color: #f3f4f6;
}

.project-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.project-item {
  padding: 0.75rem 0.9rem;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}

.project-item:hover {
  background-color: #f3f4f6;
}

.project-item.active {
  background-color: #eff6ff;
  border-color: #3b82f6;
}

.project-name {
  font-weight: 600;
  color: #1f2937;
  font-size: 0.95rem;
}

.project-meta {
  font-size: 0.8rem;
  color: #6b7280;
}
</style>