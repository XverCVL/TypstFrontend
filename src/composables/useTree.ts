import { createFileRequest, deleteFileRequest, fetchProjectTree, moveFileRequest, renameFileRequest, setMainFileRequest, uploadFile } from "@/api";
import type { TreeNode } from "@/types/workspace";
import { extractProjectTree, findMainFile, findNodeById } from "@/utils/tree";
import { computed, ref } from "vue";
import { useRoute } from "vue-router";

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);




export function useTree() {
    const route = useRoute();
    const projectId = computed(() => {
        const id = Number(route.params.id);
        return Number.isFinite(id) && id > 0 ? id : null;
    });

    const treeNodes = ref<TreeNode[]>([]);
    const loadingTree = ref(false);
    const treeError = ref('');
    const expandedDirs = ref<number[]>([]);
    const selectedFile = ref<TreeNode | null>(null);

    const onDirExpand = (data: TreeNode) => {
        if (!expandedDirs.value.includes(data.id)) expandedDirs.value.push(data.id);
    };
    const onDirCollapse = (data: TreeNode) => {
        expandedDirs.value = expandedDirs.value.filter((id) => id !== data.id);
    };
    const clearSelection = () => {
        selectedFile.value = null;
    };
    

    const loadTree = async () => {
        if (!projectId.value) return;
        loadingTree.value = true;
        treeError.value = '';
        try {
        const nodes = extractProjectTree(await fetchProjectTree(projectId.value));
        treeNodes.value = nodes;

        const current = selectedFile.value && findNodeById(nodes, selectedFile.value.id);
        const next = current || findMainFile(nodes);
        if (next) selectedFile.value = next;
        else clearSelection();

        } catch (err) {
        treeNodes.value = [];
        clearSelection();
        treeError.value = errorText(err, "Impossible de récupérer l'arborescence du projet.");
        } finally {
        loadingTree.value = false;
        }
    };


    const actionError = ref('');
    const runAction = async (action: (id: number) => Promise<void>, fallback: string) => {
            if (!projectId.value) return;
        actionError.value = '';
        try {
            await action(projectId.value);
        } catch (err) {
            actionError.value = errorText(err, fallback); // message envoyé par le back
            await loadTree();
        }
    };



    const moveFile = (file: TreeNode, newDirId: number) => {
        runAction((id) => moveFileRequest(id, file.id, newDirId), 'Impossible de déplacer.');

    }

    const deleteFile = (file: TreeNode) => {
        runAction((id) => deleteFileRequest(id, file.id), 'Impossible de supprimer.');
    }

    const renameFile = (file: TreeNode, newName: string) => {
        runAction((id) => renameFileRequest(id, file.id, newName), 'Impossible de renommer.');
    }

    const createFile = (filename: string, type: 'file' | 'directory') => {
        runAction((id) => createFileRequest(id, filename, type), 'Impossible de créer le fichier.');
    }
        
    const setMainFile = (file : TreeNode) => {
        runAction((id) => setMainFileRequest(id, file.id), 'Impossible de définir le fichier principal.');
    }

    const importFile = (file: File) => {
        runAction((id) => uploadFile(id, file), 'Impossible d\'importer le fichier.');
    }

    return {
        treeNodes,
        loadingTree,
        treeError,
        expandedDirs,
        onDirExpand,
        onDirCollapse,
        selectedFile,
        loadTree,
        moveFile,
        deleteFile,
        renameFile,
        createFile,
        setMainFile,
        actionError,
        importFile,
    }
}
