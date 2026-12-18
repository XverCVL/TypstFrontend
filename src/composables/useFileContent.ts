import { fetchFileContent } from '@/api';
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';


const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export function useFileContent() {
    const route = useRoute();
    const projectId = computed(() => {
        const id = Number(route.params.id);
        return Number.isFinite(id) && id > 0 ? id : null;
    });

    const fileContent = ref<Blob | null>(null);
    const loadingFile = ref(false);
    const fileError = ref('');

    const selectFile = async (fileId: number) => {
    
        if (!projectId.value || !fileId) {
            fileContent.value = null;
            return;
        }

        loadingFile.value = true;
        fileError.value = '';
        try {
          fileContent.value = await fetchFileContent(projectId.value, fileId);
        } catch (err) {
          fileContent.value = null;
          fileError.value = errorText(err, 'Impossible de charger le contenu du fichier.');
        } finally {
          loadingFile.value = false;
        }
    };

    return {
        fileContent,
        loadingFile,
        fileError,
        selectFile,
    };
}