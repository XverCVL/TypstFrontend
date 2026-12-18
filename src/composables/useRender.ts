import { fetchRenderPdf } from "@/api";
import { computed, ref } from "vue";
import { useRoute } from "vue-router";


const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export function useRender() {
    const route = useRoute();
    const projectId = computed(() => {
        const id = Number(route.params.id);
        return Number.isFinite(id) && id > 0 ? id : null;
    });



    const renderBlob = ref<Blob | null>(null);
    const loadingRender = ref(false);
    const renderError = ref('');
    
    const loadRender = async () => {
        if (!projectId.value) return;
        loadingRender.value = true;
        renderError.value = '';
        try {
            const blob = await fetchRenderPdf(projectId.value);
            renderBlob.value = blob;
        } catch (err) {
            renderBlob.value = null;
            renderError.value = errorText(err, "Impossible de récupérer le rendu du projet.");
        } finally {
            loadingRender.value = false;
        }

    };

    return {
        renderBlob,
        loadingRender,
        renderError,
        loadRender
    };
}