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
        class="input collab-search-input"
        placeholder="Rechercher par pseudo..."
        :disabled="isSubmitting"
        autofocus
      />
      <select v-model="role" class="input collab-role-select" :disabled="isSubmitting" aria-label="Rôle du collaborateur">
        <option value="Lecture">Lecture</option>
        <option value="Édition">Édition</option>
      </select>
      <button type="button" class="btn btn--sm" :disabled="isSubmitting || !pseudo.trim()" @click="add()">
        {{ isSubmitting ? 'Ajout...' : 'Ajouter' }}
      </button>
    </div>

    <p v-if="isSearching" class="text-muted">Recherche en cours...</p>
    <ul v-else-if="results.length > 0" class="list-reset collab-suggestions">
      <li v-for="user in results" :key="user.id" class="collab-suggestion-item">
        <span class="suggestion-username">{{ user.username }}</span>
        <button type="button" class="btn btn--outline btn--sm" :disabled="isSubmitting" @click="add(user)">
          Ajouter ({{ role }})
        </button>
      </li>
    </ul>
    <p v-else-if="pseudo.trim()" class="text-muted">Aucun pseudo trouvé.</p>

    <p v-if="error" class="text-error">{{ error }}</p>
  </div>
</template>

<style scoped>
.add-collab-panel {
  display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 0.75rem; padding: 0.75rem;
  background: var(--tint); border: 1px solid var(--line); border-radius: var(--radius);
}
.collab-search-controls { display: flex; gap: 0.45rem; flex-wrap: wrap; }
.collab-search-input { flex: 1; width: auto; min-width: 160px; }
.collab-role-select { width: auto; }
.collab-suggestions { display: flex; flex-direction: column; gap: 0.35rem; }
.collab-suggestion-item {
  display: flex; justify-content: space-between; align-items: center; padding: 0.4rem 0.6rem;
  background: var(--white); border: 1px solid var(--line); border-radius: 4px; font-size: 0.86rem;
}
.suggestion-username { font-weight: 500; }
</style>
