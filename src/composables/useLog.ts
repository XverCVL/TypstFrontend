import { fetchLog } from "@/api";
import type { LogChunk } from "@/types/log";
import { computed, ref } from "vue";
import { useRoute } from "vue-router";

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);




export function useLog() {
    const route = useRoute();
    const projectId = computed(() => {
        const id = Number(route.params.id);
        return Number.isFinite(id) && id > 0 ? id : null;
    });

    const cursor = ref(0);
    const logContent = ref('');
    const logError = ref('');
    let logLoading = ref(false);


    const getLog = async () => {
        if (!projectId.value) {
            logContent.value = '';
            return;
        }

        logLoading.value = true;
        logError.value = '';
        try {
            const chunk : LogChunk = await fetchLog(projectId.value, cursor.value);
            logContent.value = chunk.reset ? chunk.content : logContent.value + chunk.content;
            cursor.value = chunk.cursor;
            logError.value = '';

        } catch (err) {
            logError.value = errorText(err, 'Impossible de charger le log.');
        } finally {
            logLoading.value = false;
        }
    };

    return {
        cursor,
        logContent,
        logLoading,
        logError,
        getLog,
    };
}