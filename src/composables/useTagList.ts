import { ref } from 'vue';
import { createTag, deleteTag, fetchTags } from '@/api';
import type { Tag } from '@/types/tag';

const messageOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);
const byName = (a: Tag, b: Tag) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });

/** The tags the current user owns: loading, creation and deletion. */
export function useTagList() {
    const tags = ref<Tag[]>([]);
    const loading = ref(false);
    const creating = ref(false);
    const deletingId = ref<number | null>(null);
    const error = ref('');

    const load = async () => {
        loading.value = true;
        error.value = '';
        try {
            tags.value = await fetchTags();
        } catch (err) {
            error.value = messageOf(err, 'Erreur lors du chargement des tags');
        } finally {
            loading.value = false;
        }
    };

    /** Resolves true when the tag was created. */
    const create = async (name: string): Promise<boolean> => {
        const tagName = name.trim();
        if (!tagName || creating.value) return false;
        creating.value = true;
        error.value = '';
        try {
            const created = await createTag(tagName);
            if (Number.isFinite(created.id)) tags.value = [...tags.value, created].sort(byName);
            else await load();
            return true;
        } catch (err) {
            error.value = messageOf(err, 'Erreur lors de la création du tag');
            return false;
        } finally {
            creating.value = false;
        }
    };

    /** Resolves true when the tag was deleted. */
    const remove = async (tag: Tag): Promise<boolean> => {
        if (deletingId.value !== null) return false;
        deletingId.value = tag.id;
        error.value = '';
        try {
            await deleteTag(tag.id);
            tags.value = tags.value.filter((item) => item.id !== tag.id);
            return true;
        } catch (err) {
            error.value = messageOf(err, 'Erreur lors de la suppression du tag');
            return false;
        } finally {
            deletingId.value = null;
        }
    };

    return { tags, loading, creating, deletingId, error, load, create, remove };
}