import { ref, watch } from 'vue';
import { addTagToProject, fetchProjectTags, removeTagFromProject } from '@/api/index';
import type { Tag } from '@/types';

const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);


export function useProjectTags(
  projectId: () => number,
  hooks: { added?: (tag: Tag) => void; removed?: (tag: Tag) => void } = {},
) {

  const tags = ref<Tag[]>([]);
  const loading = ref(false);
  const error = ref('');
  const busyIds = ref(new Set<number>());

  let lastLoad = 0;

  const load = async () => {
    const id = projectId();
    const current = ++lastLoad;
    tags.value = [];
    error.value = '';
    loading.value = true;
    try {
      const found = await fetchProjectTags(id);
      if (current === lastLoad) tags.value = found;
    } catch (err) {
      if (current === lastLoad) error.value = messageOf(err, 'Erreur lors du chargement des tags du projet');
    } finally {
      if (current === lastLoad) loading.value = false;
    }
  };

  watch(projectId, load, { immediate: true });

  const add = async (tag: Tag) => {
    const id = projectId();
    if (busyIds.value.has(tag.id) || tags.value.some((t) => t.id === tag.id)) return;
    error.value = '';
    busyIds.value.add(tag.id);
    try {
      await addTagToProject(id, tag.id);
      if (id === projectId()) {
        tags.value = [...tags.value, tag].sort((a, b) => a.name.localeCompare(b.name));
        hooks.added?.(tag);
      }
    } catch (err) {
      error.value = messageOf(err, "Impossible d'ajouter ce tag.");
    } finally {
      busyIds.value.delete(tag.id);
    }
  };

  const remove = async (tag: Tag) => {
    const id = projectId();
    if (busyIds.value.has(tag.id)) return;
    error.value = '';
    busyIds.value.add(tag.id);
    try {
      await removeTagFromProject(id, tag.id);
      if (id === projectId()) {
        tags.value = tags.value.filter((t) => t.id !== tag.id);
        hooks.removed?.(tag);
      }
    } catch (err) {
      error.value = messageOf(err, 'Impossible de retirer ce tag.');
    } finally {
      busyIds.value.delete(tag.id);
    }
  };

  return { tags, loading, error, busyIds, add, remove };
} 
