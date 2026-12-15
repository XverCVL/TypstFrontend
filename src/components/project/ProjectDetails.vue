<!-- src/components/project/ProjectDetails.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { revokeAccess, setAccess } from '@/api';
import type { Collaborator, FoundUser, Project, Role } from '@/types';
import CollaboratorRoleRow from './CollaboratorRoleRow.vue';
import CollaboratorSearchPanel from './CollaboratorSearchPanel.vue';

const props = defineProps<{ project: Project | null; loadingUsers?: boolean; usersError?: string }>();
const emit = defineEmits<{ open: [project: Project] }>();

const isAdding = ref(false);
const error = ref('');
const busyIds = ref(new Set<number>()); // collaborators with a request in flight

watch(() => props.project?.id, () => {
  isAdding.value = false;
  error.value = '';
});

const toggleAdding = () => {
  isAdding.value = !isAdding.value;
  error.value = '';
};

const onAdded = (user: FoundUser, role: Role) => {
  const collaborators = props.project?.collaborators;
  const existing = collaborators?.find((c) => c.id === user.id);
  if (existing) existing.role = role;
  else collaborators?.push({ id: user.id, name: user.username, role });
  isAdding.value = false;
};

const changeRole = async (collab: Collaborator, role: Role) => {
  if (!props.project || busyIds.value.has(collab.id)) return;
  const previous = collab.role;
  collab.role = role; // optimistic update, rolled back on failure
  error.value = '';
  busyIds.value.add(collab.id);
  try {
    await setAccess(props.project.id, collab.id, role === 'Édition');
  } catch (err) {
    collab.role = previous;
    error.value = err instanceof Error ? err.message : 'Impossible de mettre à jour le rôle.';
  } finally {
    busyIds.value.delete(collab.id);
  }
};

const revoke = async (collab: Collaborator) => {
  const project = props.project;
  if (!project || busyIds.value.has(collab.id)) return;
  error.value = '';
  busyIds.value.add(collab.id);
  try {
    await revokeAccess(project.id, collab.id);
    project.collaborators = project.collaborators.filter((c) => c.id !== collab.id);
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Impossible de retirer l'accès à ce collaborateur.";
  } finally {
    busyIds.value.delete(collab.id);
  }
};
</script>

<template>
  <main class="project-content">
    <div v-if="project" class="project-details">
      <h2>{{ project.name }}</h2>

      <div class="collaborators-section">
        <div class="collaborators-header">
          <h3>Collaborateurs ({{ project.collaborators.length }}) :</h3>
          <button type="button" class="add-collab-btn" @click="toggleAdding">
            {{ isAdding ? '× Fermer' : '+ Ajouter' }}
          </button>
        </div>

        <CollaboratorSearchPanel v-if="isAdding" :project-id="project.id" @added="onAdded" />

        <p v-if="loadingUsers" class="no-collab">Chargement des collaborateurs...</p>
        <p v-else-if="usersError" class="users-error">{{ usersError }}</p>
        <ul v-else-if="project.collaborators.length > 0" class="collaborator-list">
          <li v-for="collab in project.collaborators" :key="collab.id" class="collaborator-item">
            <CollaboratorRoleRow
              :collaborator="collab"
              :disabled="busyIds.has(collab.id)"
              @change="changeRole"
              @revoke="revoke"
            />
          </li>
        </ul>
        <p v-else class="no-collab">Aucun collaborateur pour ce projet.</p>
        <p v-if="error" class="users-error">{{ error }}</p>
      </div>

      <button type="button" class="open-btn" @click="emit('open', project)">Ouvrir dans l'éditeur</button>
    </div>

    <div v-else class="empty-state">Sélectionnez un projet dans la liste à gauche.</div>
  </main>
</template>

<style scoped>
.project-content { flex: 1; padding: 2rem; display: flex; align-items: flex-start; }
.project-details {
  background: #ffffff; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  width: 100%; max-width: 600px;
}
.project-details h2 { margin-top: 0; margin-bottom: 0.4rem; color: #1f2937; }
.collaborators-section { margin-bottom: 1.5rem; }
.collaborators-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; }
.collaborators-section h3 { margin: 0; font-size: 1rem; color: #1f2937; }
.add-collab-btn {
  padding: 0.3rem 0.65rem; border: 1px solid #d1d5db; border-radius: 6px; background-color: #f9fafb;
  color: #1f2937; font-size: 0.82rem; font-weight: 500; cursor: pointer;
}
.add-collab-btn:hover { background-color: #eff6ff; border-color: #3b82f6; color: #2563eb; }
.collaborator-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.45rem; }
.collaborator-item {
  display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.55rem 0.75rem;
  background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; font-size: 0.9rem;
}
.no-collab { margin: 0; color: #6b7280; font-size: 0.9rem; }
.users-error { margin: 0; color: #b91c1c; font-size: 0.85rem; }
.open-btn {
  padding: 0.7rem 1.3rem; border: none; border-radius: 6px; background-color: #3b82f6; color: #ffffff;
  font-size: 0.95rem; font-weight: 600; cursor: pointer;
}
.open-btn:hover { background-color: #2563eb; }
.empty-state { color: #6b7280; font-size: 0.95rem; }
</style>
