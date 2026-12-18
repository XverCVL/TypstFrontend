import { computed, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { fetchProjectList } from '@/api';
import type { TreeNode } from '@/types';
import { useRoomSocket } from './useRoomSocket';
import { useSignal } from './useSignal';

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** Tree, selected file and live room connection of one project. */
export function useProjectWorkspace() {
  const route = useRoute();
  const projectId = computed(() => {
    const id = Number(route.params.id);
    return Number.isFinite(id) && id > 0 ? id : null;
  });

  const projectName = ref('');
  const selectedFile = ref<TreeNode | null>(null);

  const treeChange = useSignal();
  const diffReceived = useSignal<string>();
  const renderRespReceived = useSignal<{ hasNewer: boolean; timestamp: number }>();
  const logRespReceived = useSignal<boolean>();

  const room = useRoomSocket({
    onOpen: () => {},//selectedFile.value && room.send({ action: 'switch_file', filename: selectedFile.value.path }),
    onWsReady: () => treeChange.emit(),
    onTreeChange: () => treeChange.emit(), // Propager l'event dans workspace puis dans fileTree
    onDiffReceived: (diff: string) => diffReceived.emit(diff),
    onNewRenderResp: (hasNewer: boolean, timestamp: number) => renderRespReceived.emit({ hasNewer, timestamp }),
    onNewLogResp: (hasNewer: boolean) => logRespReceived.emit(hasNewer),
  });

  const clearSelection = () => {
    selectedFile.value = null;
  };

  // Name comes from the router state; after a page reload it is looked up in the project list. => voir si on peut pas le passer dans le déplacement 
   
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
    selectedFile.value = file;
    room.send({ action: 'switch_file', filename: file.id });
  };

  const sendDiff = (diff: string) => {
    if (!selectedFile.value) return;
    room.send({ action: 'diff', patch: diff });
  };

  const askNewRender = (timestamp: number) => {
    room.send({ action: 'new_render', timestamp });
  };

  const askNewLog = (cursor : number) => {
    room.send({ action: 'new_log' , cursor });
  };

  const init = async () => {
    if (!projectId.value) {
      return;
    }
    projectName.value = '';
    clearSelection();
    await loadProjectName(projectId.value);
    room.connect(projectId.value);
    treeChange.emit(); // force reload of tree in FileTree component
  };

  onMounted(init);
  watch(projectId, init);

  return { projectId, projectName, selectedFile, wsConnected: room.connected, selectFile, treeChange, sendDiff, diffReceived, askNewRender, renderRespReceived, askNewLog, logRespReceived };
}
