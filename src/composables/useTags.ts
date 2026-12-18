import { ref } from 'vue';
import { createTag, deleteTag, searchTags } from '@/api/index';
import type { Tag } from '@/types/tag';

const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** Search, creation and deletion of the current user's tags. */
export function useTags() {
  const tags = ref<Tag[]>([]);
  const searchedFor = ref('');
  const searching = ref(false);
  const creating = ref(false);
  const deletingId = ref<number | null>(null);
  const error = ref('');
  const notice = ref('');

  let lastSearch = 0;

  const search = async (pattern: string) => {
    const query = pattern.trim();
    const current = ++lastSearch;
    error.value = '';
    searchedFor.value = query;
    if (!query) {
      tags.value = [];
      searching.value = false;
      return;
    }
    searching.value = true;
    try {
      const found = await searchTags(query);
      if (current === lastSearch) tags.value = found;
    } catch (err) {
      if (current !== lastSearch) return;
      tags.value = [];
      error.value = messageOf(err, 'Erreur lors de la recherche des tags');
    } finally {
      if (current === lastSearch) searching.value = false;
    }
  };

  const create = async (name: string): Promise<boolean> => {
    const tagName = name.trim();
    if (!tagName) return false;
    creating.value = true;
    error.value = '';
    notice.value = '';
    try {
      await createTag(tagName);
      await search(searchedFor.value);
      notice.value = `Tag « ${tagName} » créé.`;
      return true;
    } catch (err) {
      error.value = messageOf(err, 'Erreur lors de la création du tag');
      return false;
    } finally {
      creating.value = false;
    }
  };

  const remove = async (tag: Tag) => {
    deletingId.value = tag.id;
    error.value = '';
    notice.value = '';
    try {
      await deleteTag(tag.id);
      tags.value = tags.value.filter((item) => item.id !== tag.id);
      notice.value = `Tag « ${tag.name} » supprimé.`;
    } catch (err) {
      error.value = messageOf(err, 'Erreur lors de la suppression du tag');
    } finally {
      deletingId.value = null;
    }
  };

  return { tags, searchedFor, searching, creating, deletingId, error, notice, search, create, remove };
} 
