<!-- src/components/project/CollaboratorSearchPanel.vue -->
<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue';
import { searchUsers, setAccess } from '@/api';
import type { FoundUser, Role } from '@/types';

const props = defineProps<{ projectId: number }>();
const emit = defineEmits<{ added: [user: FoundUser, role: Role] }>();

const pseudo = ref('');
const role = ref<Role>('Lecture');
const results = ref<FoundUser[]>([]);
const isSearching = ref(false);
const isSubmitting = ref(false);
const error = ref('');

const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

const search = async (pattern: string) => {
  isSearching.value = true;
  error.value = '';
  try {
    results.value = (await searchUsers(pattern))
      .map((u) => ({ id: Number(u.id), username: String(u.username ?? u.name ?? '') }))
      .filter((u) => u.username && Number.isFinite(u.id));
  } catch (err) {
    results.value = [];
    error.value = messageOf(err, 'Impossible de rechercher cet utilisateur.');
  } finally {
    isSearching.value = false;
  }
};

// Search 250 ms after the user stops typing
let timer: ReturnType<typeof setTimeout> | undefined;
watch(pseudo, (value) => {
  clearTimeout(timer);
  const pattern = value.trim();
  if (!pattern) results.value = [];
  else timer = setTimeout(() => search(pattern), 250);
});
onBeforeUnmount(() => clearTimeout(timer));

const add = async (user?: FoundUser) => {
  if (isSubmitting.value) return;
  const typed = pseudo.value.trim().toLowerCase();
  const target = user ?? results.value.find((u) => u.username.toLowerCase() === typed) ?? results.value[0];
  if (!target) {
    error.value = 'Sélectionnez un utilisateur valide à partir de son pseudo.';
    return;
  }

  isSubmitting.value = true;
  error.value = '';
  try {
    await setAccess(props.projectId, target.id, role.value === 'Édition');
    emit('added', target, role.value);
  } catch (err) {
    error.value = messageOf(err, "Impossible d'ajouter le collaborateur.");
  } finally {
    isSubmitting.value = false;
  }
};
</script>

<template>
  <div class="add-collab-panel">
    <div class="collab-search-controls">
      <input
        v-model="pseudo"
        type="text"
        class="collab-search-input"
        placeholder="Rechercher par pseudo..."
        :disabled="isSubmitting"
        autofocus
      />
      <select v-model="role" class="collab-role-select" :disabled="isSubmitting" aria-label="Rôle du collaborateur">
        <option value="Lecture">Lecture</option>
        <option value="Édition">Édition</option>
      </select>
      <button type="button" class="confirm-collab-btn" :disabled="isSubmitting || !pseudo.trim()" @click="add()">
        {{ isSubmitting ? 'Ajout...' : 'Ajouter' }}
      </button>
    </div>

    <p v-if="isSearching" class="collab-search-hint">Recherche en cours...</p>
    <ul v-else-if="results.length > 0" class="collab-suggestions">
      <li v-for="user in results" :key="user.id" class="collab-suggestion-item">
        <span class="suggestion-username">{{ user.username }}</span>
        <button type="button" class="suggestion-add-btn" :disabled="isSubmitting" @click="add(user)">
          Ajouter ({{ role }})
        </button>
      </li>
    </ul>
    <p v-else-if="pseudo.trim()" class="collab-search-hint">Aucun pseudo trouvé.</p>

    <p v-if="error" class="users-error">{{ error }}</p>
  </div>
</template>

<style scoped>
.add-collab-panel {
  margin-bottom: 0.75rem; padding: 0.75rem; background-color: #f9fafb; border: 1px solid #e5e7eb;
  border-radius: 6px; display: flex; flex-direction: column; gap: 0.5rem;
}
.collab-search-controls { display: flex; gap: 0.45rem; flex-wrap: wrap; }
.collab-search-input {
  flex: 1; min-width: 160px; padding: 0.4rem 0.6rem; border: 1px solid #d1d5db; border-radius: 4px;
  font-size: 0.88rem; background-color: #ffffff;
}
.collab-role-select {
  padding: 0.4rem 0.5rem; border: 1px solid #d1d5db; border-radius: 4px; font-size: 0.85rem;
  background-color: #ffffff; color: #1f2937;
}
.confirm-collab-btn {
  padding: 0.4rem 0.75rem; border: none; border-radius: 4px; background-color: #3b82f6; color: #ffffff;
  font-size: 0.85rem; font-weight: 600; cursor: pointer;
}
.confirm-collab-btn:hover:not(:disabled) { background-color: #2563eb; }
.confirm-collab-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.collab-search-hint { margin: 0; font-size: 0.82rem; color: #6b7280; }
.collab-suggestions { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.35rem; }
.collab-suggestion-item {
  display: flex; justify-content: space-between; align-items: center; padding: 0.4rem 0.6rem;
  background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 4px; font-size: 0.86rem;
}
.suggestion-username { font-weight: 500; color: #1f2937; }
.suggestion-add-btn {
  padding: 0.25rem 0.55rem; border: 1px solid #93c5fd; border-radius: 4px; background-color: #eff6ff;
  color: #1d4ed8; font-size: 0.78rem; font-weight: 500; cursor: pointer;
}
.suggestion-add-btn:hover:not(:disabled) { background-color: #dbeafe; }
.users-error { margin: 0; color: #b91c1c; font-size: 0.85rem; }
</style>
