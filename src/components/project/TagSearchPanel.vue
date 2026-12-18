<!-- src/components/project/TagSearchPanel.vue -->
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { searchTags } from '@/api';
import type { Tag } from '@/types/tag';

const props = defineProps<{ excludeIds: number[]; disabled?: boolean }>();
const emit = defineEmits<{ picked: [tag: Tag] }>();

const name = ref('');
const results = ref<Tag[]>([]);
const isSearching = ref(false);
const error = ref('');
let lastSearch = 0;

const available = computed(() => results.value.filter((tag) => !props.excludeIds.includes(tag.id)));

// const search = async (pattern: string) => {
//   const current = ++lastSearch;
//   isSearching.value = true;
//   error.value = '';
//   try {
//     const found = await searchTags(pattern);
//     if (current === lastSearch) results.value = found;
//   } catch (err) {
//     if (current !== lastSearch) return;
//     results.value = [];
//     error.value = err instanceof Error ? err.message : 'Impossible de rechercher ce tag.';
//   } finally {
//     if (current === lastSearch) isSearching.value = false;
//   }
// };

const search = async (pattern: string) => {
  isSearching.value = true;
  error.value = '';
  try {
    results.value = await searchTags(pattern);
  } catch (err) {
    results.value = [];
    //error.value = messageOf(err, 'Impossible de rechercher ce tag.');
  } finally {
    isSearching.value = false;
  }
};

// Search 250 ms after the user stops typing
let timer: ReturnType<typeof setTimeout> | undefined;
watch(name, (value) => {
  clearTimeout(timer);
  const pattern = value.trim();
  if (!pattern) {
    lastSearch++;
    results.value = [];
    isSearching.value = false;
    error.value = '';
  } else timer = setTimeout(() => search(pattern), 250);
});
onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div class="tag-panel">
    <input v-model="name" type="search" class="input" placeholder="Rechercher un tag..." aria-label="Rechercher un tag"
      autofocus />

    <p v-if="isSearching" class="text-muted">Recherche en cours...</p>
    <ul v-else-if="available.length > 0" class="list-reset tag-suggestions">
      <li v-for="tag in available" :key="tag.id" class="tag-suggestion-item">
        <span class="tag-suggestion-name">{{ tag.name }}</span>
        <button type="button" class="btn btn--outline btn--sm" :disabled="disabled" @click="emit('picked', tag)">
          Ajouter
        </button>
      </li>
    </ul>
    <p v-else-if="name.trim() && !error" class="text-muted">Aucun tag trouvé.</p>

    <p v-if="error" class="text-error">{{ error }}</p>
  </div>
</template>

<style scoped>
.tag-panel {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  padding: 0.75rem;
  background: var(--tint);
  border: 1px solid var(--line);
  border-radius: var(--radius);
}

.tag-suggestions {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.tag-suggestion-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem;
  padding: 0.4rem 0.6rem;
  background: var(--white);
  border: 1px solid var(--line);
  border-radius: 4px;
  font-size: 0.86rem;
}

.tag-suggestion-name {
  font-weight: 500;
  overflow-wrap: anywhere;
}
</style>