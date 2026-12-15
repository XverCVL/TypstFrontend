import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { fetchFileContent, fetchProjectList, fetchProjectTree } from '@/api';
import type { TreeNode } from '@/types';
import { collectAllDirPaths, extractProjectTree, findFirstFile } from '@/utils/tree';
import { useRoomSocket } from './useRoomSocket';

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** Tree, selected file and live room connection of one project. */
export function useProjectWorkspace() {
  const route = useRoute();
  const projectId = computed(() => {
    const id = Number(route.params.id);
    return Number.isFinite(id) && id > 0 ? id : null;
  });

  const projectName = ref('');
  const treeNodes = ref<TreeNode[]>([]);
  const expandedDirs = ref(new Set<string>());
  const selectedFile = ref<TreeNode | null>(null);
  const fileContent = ref('');
  const loadingTree = ref(false);
  const treeError = ref('');
  const loadingFile = ref(false);
  const fileError = ref('');

  const room = useRoomSocket({
    onOpen: () => selectedFile.value && room.send({ action: 'switchFile', filename: selectedFile.value.path }),
    onTreeChange: () => loadTree(),
  });

  const clearSelection = () => {
    selectedFile.value = null;
    fileContent.value = '';
  };

  // Name comes from the router state; after a page reload it is looked up in the project list.
  const loadProjectName = async (id: number) => {
    const fromState = window.history.state?.projectName;
    if (typeof fromState === 'string' && fromState.trim()) projectName.value = fromState;

    try {
      const match = (await fetchProjectList()).find((p) => Number(p.id) === id);
      const name = match?.project_name ?? match?.name;
      if (typeof name === 'string' && name.trim()) projectName.value = name;
    } catch {
      // keep whatever name we have
    }
  };

  const selectFile = async (file: TreeNode) => {
    if (file.type !== 'file' || !projectId.value) return;
    selectedFile.value = file;
    room.send({ action: 'switchFile', filename: file.path });

    loadingFile.value = true;
    fileError.value = '';
    try {
      fileContent.value = await fetchFileContent(projectId.value, file.id);
    } catch (err) {
      fileContent.value = '';
      fileError.value = errorText(err, 'Impossible de charger le contenu du fichier.');
    } finally {
      loadingFile.value = false;
    }
  };

  const loadTree = async () => {
    if (!projectId.value) return;
    loadingTree.value = true;
    treeError.value = '';
    try {
      const nodes = extractProjectTree(await fetchProjectTree(projectId.value));
      treeNodes.value = nodes;
      expandedDirs.value = collectAllDirPaths(nodes);

      const first = findFirstFile(nodes);
      if (first) await selectFile(first);
      else clearSelection();
    } catch (err) {
      treeNodes.value = [];
      clearSelection();
      treeError.value = errorText(err, "Impossible de récupérer l'arborescence du projet.");
    } finally {
      loadingTree.value = false;
    }
  };

  const toggleDirectory = (path: string) => {
    const dirs = expandedDirs.value;
    if (!dirs.delete(path)) dirs.add(path);
  };

  const init = async () => {
    if (!projectId.value) {
      treeError.value = 'Identifiant de projet invalide.';
      return;
    }
    projectName.value = '';
    clearSelection();
    fileError.value = '';
    await loadProjectName(projectId.value);
    room.connect(projectId.value);
    await loadTree();
  };

  onMounted(init);
  watch(projectId, init);

  return {
    projectId, projectName, treeNodes, expandedDirs, selectedFile, fileContent,
    loadingTree, treeError, loadingFile, fileError, wsConnected: room.connected,
    loadTree, selectFile, toggleDirectory,
  };
}
