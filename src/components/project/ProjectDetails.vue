<!-- src/components/project/ProjectDetails.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import { deleteProject, revokeAccess, setAccess } from '@/api';
import type { Collaborator, FoundUser, Project, Role } from '@/types';
import CollaboratorRoleRow from './CollaboratorRoleRow.vue';
import CollaboratorSearchPanel from './CollaboratorSearchPanel.vue';

const props = defineProps<{ project: Project | null; loadingUsers?: boolean; usersError?: string }>();
const emit = defineEmits<{ open: [project: Project]; deleted: []}>();

const isAdding = ref(false);
const error = ref('');
const busyIds = ref(new Set<number>()); // collaborators with a request in flight
const isDeleting = ref(false);

watch(() => props.project?.id, () => {
  isAdding.value = false;
  error.value = '';
  isDeleting.value = false;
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

const removeProject = async () => {
  const project = props.project;
  if (!project || isDeleting.value) return;
  if (!window.confirm(`Supprimer le projet « ${project.name} » ? Cette action est irréversible.`)) return; // X
  isDeleting.value = true;
  error.value = '';
  try {
    await deleteProject(project.id);
    emit('deleted');
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'Impossible de supprimer ce projet.'; // X
  } finally {
    isDeleting.value = false;
  }
};
</script>

<template>
  <main class="project-content">
    <div v-if="project" class="card project-details">
      <div class="project-title-row">
        <h2>{{ project.name }}</h2>
        <button type="button" class="btn btn--outline btn--sm" :disabled="isDeleting" @click="removeProject">
          {{ isDeleting ? 'Suppression...' : 'Supprimer' }} <!-- X -->
        </button>
      </div>
      <div class="collaborators-section">
        <div class="collaborators-header">
          <h3>Collaborateurs ({{ project.collaborators.length }}) :</h3>
          <button type="button" class="btn btn--outline btn--sm" @click="toggleAdding">
            {{ isAdding ? '× Fermer' : '+ Ajouter' }}
          </button>
        </div>

        <CollaboratorSearchPanel v-if="isAdding" :project-id="project.id" @added="onAdded" />

        <p v-if="loadingUsers" class="text-muted">Chargement des collaborateurs...</p>
        <p v-else-if="usersError" class="text-error">{{ usersError }}</p>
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
        <p v-else class="text-muted">Aucun collaborateur pour ce projet.</p>
        <p v-if="error" class="text-error">{{ error }}</p>
      </div>

      <button type="button" class="btn" @click="emit('open', project)">Ouvrir dans l'éditeur</button>
    </div>

    <div v-else class="text-muted">Sélectionnez un projet dans la liste à gauche.</div>
  </main>
</template>

<style scoped>
.project-content { flex: 1; display: flex; align-items: flex-start; padding: 2rem; }
.project-details { max-width: 600px; }
.project-title-row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 0.4rem; }
.project-details h2 { margin: 0 0 0.4rem; }
.collaborators-section { margin-bottom: 1.5rem; }
.collaborators-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.65rem; }
.collaborators-header h3 { margin: 0; font-size: 1rem; }
.collaborator-list { display: flex; flex-direction: column; gap: 0.45rem; }
.collaborator-item {
  display: flex; align-items: center; padding: 0.55rem 0.75rem; background: var(--tint);
  border: 1px solid var(--line); border-radius: var(--radius); font-size: 0.9rem;
}
</style>
