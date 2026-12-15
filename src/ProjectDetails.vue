<!-- src/ProjectDetails.vue -->
<script setup lang="ts">
import { ref, watch } from 'vue';
import type { Collaborator, Project } from './ProjectSidebar.vue';
import CollaboratorRoleRow from './CollaboratorRoleRow.vue';

interface FoundUser {
  id: number;
  username: string;
}

const props = defineProps<{
  project: Project | null;
  loadingUsers?: boolean;
  usersError?: string;
}>();

const emit = defineEmits<{
  open: [project: Project];
}>();

const isAddingCollaborator = ref(false);
const searchPseudo = ref('');
const selectedRole = ref<'Édition' | 'Lecture'>('Lecture');
const searchResults = ref<FoundUser[]>([]);
const isSearching = ref(false);
const isSubmittingCollab = ref(false);
const collabActionError = ref('');
const updatingRoleIds = ref<Set<number>>(new Set());

let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

const handleRevokeAccess = async (collab: Collaborator) => {
  if (!props.project || updatingRoleIds.value.has(collab.id)) return;

  collabActionError.value = '';
  updatingRoleIds.value.add(collab.id);

  try {
    const response = await fetch(`/back/projects/${props.project.id}/access/revoke`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        targetId: collab.id,
      }),
    });

    const rawText = await response.text();
    let payload: unknown = {};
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
      const msg =
        typeof payload === 'object' &&
        payload !== null &&
        typeof (payload as Record<string, unknown>).message === 'string'
          ? ((payload as Record<string, unknown>).message as string)
          : `Erreur lors de la révocation de l'accès (HTTP ${response.status})`;
      throw new Error(msg);
    }

    props.project.collaborators = props.project.collaborators.filter(
      (c) => c.id !== collab.id,
    );
  } catch (err) {
    collabActionError.value =
      err instanceof Error ? err.message : "Impossible de retirer l'accès à ce collaborateur.";
  } finally {
    updatingRoleIds.value.delete(collab.id);
  }
};

const handleRoleChange = async (
  collab: Collaborator,
  nextRole: 'Édition' | 'Lecture',
) => {
  if (!props.project || updatingRoleIds.value.has(collab.id)) return;

  const previousRole = collab.role;
  const canWrite = nextRole === 'Édition';

  collabActionError.value = '';
  collab.role = nextRole;
  updatingRoleIds.value.add(collab.id);

  try {
    const response = await fetch(`/back/projects/${props.project.id}/access/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        targetId: collab.id,
        canWrite,
      }),
    });

    const rawText = await response.text();
    let payload: unknown = {};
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
      const msg =
        typeof payload === 'object' &&
        payload !== null &&
        typeof (payload as Record<string, unknown>).message === 'string'
          ? ((payload as Record<string, unknown>).message as string)
          : `Erreur lors de la mise à jour du rôle (HTTP ${response.status})`;
      throw new Error(msg);
    }
  } catch (err) {
    collab.role = previousRole;
    collabActionError.value =
      err instanceof Error ? err.message : 'Impossible de mettre à jour le rôle.';
  } finally {
    updatingRoleIds.value.delete(collab.id);
  }
};

const extractUsersArray = (payload: unknown): Record<string, unknown>[] => {
  if (Array.isArray(payload)) {
    return payload.filter(
      (item): item is Record<string, unknown> => typeof item === 'object' && item !== null,
    );
  }
  if (typeof payload === 'object' && payload !== null) {
    const obj = payload as Record<string, unknown>;
    for (const key of ['users', 'userList', 'usersList', 'items', 'results']) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter(
          (item): item is Record<string, unknown> => typeof item === 'object' && item !== null,
        );
      }
    }
    if (typeof obj.data === 'object' && obj.data !== null) {
      return extractUsersArray(obj.data);
    }
  }
  return [];
};

const searchUsersByPseudo = async (pattern: string) => {
  const trimmed = pattern.trim();
  if (!trimmed) {
    searchResults.value = [];
    return;
  }

  isSearching.value = true;
  collabActionError.value = '';

  try {
    const query = new URLSearchParams({ pattern: trimmed }).toString();
    const response = await fetch(`/back/users/search?${query}`, {
      method: 'GET',
      credentials: 'include',
    });

    const rawText = await response.text();
    let payload: unknown = {};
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
      const msg =
        typeof payload === 'object' &&
        payload !== null &&
        typeof (payload as Record<string, unknown>).message === 'string'
          ? ((payload as Record<string, unknown>).message as string)
          : `Erreur lors de la recherche (HTTP ${response.status})`;
      throw new Error(msg);
    }

    const rawList = extractUsersArray(payload);
    searchResults.value = rawList
      .map((u, idx) => ({
        id: typeof u.id === 'number' ? u.id : Number(u.id ?? idx + 1),
        username:
          typeof u.username === 'string'
            ? u.username
            : typeof u.name === 'string'
              ? u.name
              : '',
      }))
      .filter((u) => u.username.length > 0 && Number.isFinite(u.id));
  } catch (err) {
    collabActionError.value =
      err instanceof Error ? err.message : 'Impossible de rechercher cet utilisateur.';
    searchResults.value = [];
  } finally {
    isSearching.value = false;
  }
};

watch(searchPseudo, (value) => {
  if (searchDebounceTimer) {
    clearTimeout(searchDebounceTimer);
  }
  if (!value.trim()) {
    searchResults.value = [];
    return;
  }
  searchDebounceTimer = setTimeout(() => {
    searchUsersByPseudo(value);
  }, 250);
});

watch(
  () => props.project?.id,
  () => {
    isAddingCollaborator.value = false;
    searchPseudo.value = '';
    searchResults.value = [];
    collabActionError.value = '';
  },
);

const toggleAddCollaboratorForm = () => {
  isAddingCollaborator.value = !isAddingCollaborator.value;
  searchPseudo.value = '';
  searchResults.value = [];
  selectedRole.value = 'Lecture';
  collabActionError.value = '';
};

const addCollaborator = async (user?: FoundUser) => {
  if (!props.project || isSubmittingCollab.value) return;

  const targetUser =
    user ??
    searchResults.value.find(
      (u) => u.username.toLowerCase() === searchPseudo.value.trim().toLowerCase(),
    ) ??
    searchResults.value[0];

  if (!targetUser) {
    collabActionError.value = 'Sélectionnez un utilisateur valide à partir de son pseudo.';
    return;
  }

  isSubmittingCollab.value = true;
  collabActionError.value = '';

  const canWrite = selectedRole.value === 'Édition';

  try {
    const response = await fetch(`/back/projects/${props.project.id}/access/update`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({
        targetId: targetUser.id,
        canWrite,
      }),
    });

    const rawText = await response.text();
    let payload: unknown = {};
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
      const msg =
        typeof payload === 'object' &&
        payload !== null &&
        typeof (payload as Record<string, unknown>).message === 'string'
          ? ((payload as Record<string, unknown>).message as string)
          : `Erreur lors de l'ajout du collaborateur (HTTP ${response.status})`;
      throw new Error(msg);
    }

    const existing = props.project.collaborators.find((c) => c.id === targetUser.id);
    if (existing) {
      existing.role = selectedRole.value;
    } else {
      const newCollab: Collaborator = {
        id: targetUser.id,
        name: targetUser.username,
        role: selectedRole.value,
      };
      props.project.collaborators.push(newCollab);
    }

    searchPseudo.value = '';
    searchResults.value = [];
    isAddingCollaborator.value = false;
  } catch (err) {
    collabActionError.value =
      err instanceof Error ? err.message : "Impossible d'ajouter le collaborateur.";
  } finally {
    isSubmittingCollab.value = false;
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
          <button
            type="button"
            class="add-collab-btn"
            @click="toggleAddCollaboratorForm"
          >
            {{ isAddingCollaborator ? '× Fermer' : '+ Ajouter' }}
          </button>
        </div>

        <div v-if="isAddingCollaborator" class="add-collab-panel">
          <div class="collab-search-controls">
            <input
              v-model="searchPseudo"
              type="text"
              class="collab-search-input"
              placeholder="Rechercher par pseudo..."
              :disabled="isSubmittingCollab"
              autofocus
            />
            <select
              v-model="selectedRole"
              class="collab-role-select"
              :disabled="isSubmittingCollab"
              aria-label="Rôle du collaborateur"
            >
              <option value="Lecture">Lecture</option>
              <option value="Édition">Édition</option>
            </select>
            <button
              type="button"
              class="confirm-collab-btn"
              :disabled="isSubmittingCollab || !searchPseudo.trim()"
              @click="addCollaborator()"
            >
              {{ isSubmittingCollab ? 'Ajout...' : 'Ajouter' }}
            </button>
          </div>

          <p v-if="isSearching" class="collab-search-hint">Recherche en cours...</p>
          <ul v-else-if="searchResults.length > 0" class="collab-suggestions">
            <li
              v-for="user in searchResults"
              :key="user.id"
              class="collab-suggestion-item"
            >
              <span class="suggestion-username">{{ user.username }}</span>
              <button
                type="button"
                class="suggestion-add-btn"
                :disabled="isSubmittingCollab"
                @click="addCollaborator(user)"
              >
                Ajouter ({{ selectedRole }})
              </button>
            </li>
          </ul>
          <p v-else-if="searchPseudo.trim()" class="collab-search-hint">
            Aucun pseudo trouvé.
          </p>

          <p v-if="collabActionError" class="users-error">{{ collabActionError }}</p>
        </div>

        <p v-if="loadingUsers" class="no-collab">Chargement des collaborateurs...</p>
        <p v-else-if="usersError" class="users-error">{{ usersError }}</p>
        <ul v-else-if="project.collaborators.length > 0" class="collaborator-list">
          <li v-for="collab in project.collaborators" :key="collab.id" class="collaborator-item">
            <CollaboratorRoleRow
              v-model:role="collab.role"
              :collaborator="collab"
              :disabled="updatingRoleIds.has(collab.id)"
              @change="handleRoleChange"
              @revoke="handleRevokeAccess"
            />
          </li>
        </ul>

        <p v-else class="no-collab">Aucun collaborateur pour ce projet.</p>
      </div>

      <button type="button" class="open-btn" @click="emit('open', project)">
        Ouvrir dans l'éditeur
      </button>
    </div>

    <div v-else class="empty-state">
      Sélectionnez un projet dans la liste à gauche.
    </div>
  </main>
</template>

<style scoped>
.project-content {
  flex: 1;
  padding: 2rem;
  display: flex;
  align-items: flex-start;
}

.project-details {
  background: #ffffff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  width: 100%;
  max-width: 600px;
}

.project-details h2 {
  margin-top: 0;
  margin-bottom: 0.4rem;
  color: #1f2937;
}

.collaborators-section {
  margin-bottom: 1.5rem;
}

.collaborators-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.65rem;
}

.collaborators-section h3 {
  margin: 0;
  font-size: 1rem;
  color: #1f2937;
}

.add-collab-btn {
  padding: 0.3rem 0.65rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background-color: #f9fafb;
  color: #1f2937;
  font-size: 0.82rem;
  font-weight: 500;
  cursor: pointer;
}

.add-collab-btn:hover {
  background-color: #eff6ff;
  border-color: #3b82f6;
  color: #2563eb;
}

.add-collab-panel {
  margin-bottom: 0.75rem;
  padding: 0.75rem;
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.collab-search-controls {
  display: flex;
  gap: 0.45rem;
  flex-wrap: wrap;
}

.collab-search-input {
  flex: 1;
  min-width: 160px;
  padding: 0.4rem 0.6rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 0.88rem;
  background-color: #ffffff;
}

.collab-role-select {
  padding: 0.4rem 0.5rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 0.85rem;
  background-color: #ffffff;
  color: #1f2937;
}

.confirm-collab-btn {
  padding: 0.4rem 0.75rem;
  border: none;
  border-radius: 4px;
  background-color: #3b82f6;
  color: #ffffff;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}

.confirm-collab-btn:hover:not(:disabled) {
  background-color: #2563eb;
}

.confirm-collab-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.collab-search-hint {
  margin: 0;
  font-size: 0.82rem;
  color: #6b7280;
}

.collab-suggestions {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.collab-suggestion-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0.6rem;
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 4px;
  font-size: 0.86rem;
}

.suggestion-username {
  font-weight: 500;
  color: #1f2937;
}

.suggestion-add-btn {
  padding: 0.25rem 0.55rem;
  border: 1px solid #93c5fd;
  border-radius: 4px;
  background-color: #eff6ff;
  color: #1d4ed8;
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
}

.suggestion-add-btn:hover:not(:disabled) {
  background-color: #dbeafe;
}

.collaborator-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.collaborator-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  padding: 0.55rem 0.75rem;
  background-color: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  font-size: 0.9rem;
}

.collab-name {
  font-weight: 500;
  color: #1f2937;
}

.role-switch {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.6rem;
  border: 1px solid #d1d5db;
  border-radius: 999px;
  background-color: #f3f4f6;
  color: #374151;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.role-switch:hover {
  border-color: #9ca3af;
}

.role-switch.is-edition {
  background-color: #eff6ff;
  border-color: #93c5fd;
  color: #1d4ed8;
}

.role-switch-track {
  position: relative;
  width: 28px;
  height: 16px;
  border-radius: 999px;
  background-color: #9ca3af;
  transition: background-color 0.15s ease;
}

.role-switch.is-edition .role-switch-track {
  background-color: #3b82f6;
}

.role-switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: #ffffff;
  transition: transform 0.15s ease;
}

.role-switch.is-edition .role-switch-thumb {
  transform: translateX(12px);
}

.no-collab {
  margin: 0;
  color: #6b7280;
  font-size: 0.9rem;
}

.users-error {
  margin: 0;
  color: #b91c1c;
  font-size: 0.85rem;
}

.open-btn {
  padding: 0.7rem 1.3rem;
  border: none;
  border-radius: 6px;
  background-color: #3b82f6;
  color: #ffffff;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}

.open-btn:hover {
  background-color: #2563eb;
}

.empty-state {
  color: #6b7280;
  font-size: 0.95rem;
}
</style>