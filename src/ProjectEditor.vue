<!-- src/ProjectEditor.vue -->
<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

interface RawTreeNode {
  id?: number | string;
  name?: string;
  type?: 'file' | 'directory' | string;
  children?: RawTreeNode[];
}

interface TreeNode {
  id: number | string;
  name: string;
  path: string;
  type: 'file' | 'directory';
  children: TreeNode[];
}

const route = useRoute();
const router = useRouter();

const projectId = computed(() => {
  const raw = route.params.id;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
});

// Store the resolved project name (e.g. "test") for the sidebar title
const projectName = ref<string>('');
const treeNodes = ref<TreeNode[]>([]);
const expandedDirs = ref<Set<string>>(new Set());
const selectedFile = ref<TreeNode | null>(null);
const fileContent = ref('');

const loadingTree = ref(false);
const treeError = ref('');
const loadingFile = ref(false);
const fileError = ref('');
const wsConnected = ref(false);

let socket: WebSocket | null = null;

// Resolve project name from history state or /back/projects/list fallback
const fetchProjectName = async (idProject: number) => {
  const stateName =
    typeof window.history.state?.projectName === 'string'
      ? window.history.state.projectName
      : '';
  if (stateName.trim() !== '') {
    projectName.value = stateName;
  }

  try {
    const response = await fetch('/back/projects/list', {
      method: 'GET',
      credentials: 'include',
    });
    if (!response.ok) return;

    const data = (await response.json()) as {
      projects?: Array<{ id?: number | string; project_name?: string; name?: string }>;
    };
    const match = Array.isArray(data.projects)
      ? data.projects.find((p) => Number(p.id) === idProject)
      : undefined;

    if (match) {
      const resolved = match.project_name ?? match.name;
      if (typeof resolved === 'string' && resolved.trim() !== '') {
        projectName.value = resolved;
      }
    }
  } catch {
    // Keep existing projectName or fallback label
  }
};

// Normalizes the tree returned in { action: "tree", content: { id, name, type, children } }
const normalizeNodes = (nodes: RawTreeNode[] | undefined, parentPath = ''): TreeNode[] => {
  if (!Array.isArray(nodes)) return [];

  return nodes.map((node, index) => {
    const name = typeof node.name === 'string' ? node.name : `item-${index + 1}`;
    const path = parentPath ? `${parentPath}/${name}` : name;
    const type: 'file' | 'directory' = node.type === 'directory' ? 'directory' : 'file';
    const children = type === 'directory' ? normalizeNodes(node.children, path) : [];
    const id = node.id ?? path;

    return {
      id,
      name,
      path,
      type,
      children,
    };
  });
};

// Extracts top-level children under content (or unwraps root directory "1" if needed)
const extractProjectTree = (payload: unknown): TreeNode[] => {
  if (typeof payload !== 'object' || payload === null) return [];
  const rootObj = payload as Record<string, unknown>;
  const content = (rootObj.content ?? rootObj) as RawTreeNode | undefined;

  if (!content || typeof content !== 'object') return [];
  return normalizeNodes(content.children, '');
};

const collectAllDirPaths = (nodes: TreeNode[], acc = new Set<string>()): Set<string> => {
  for (const node of nodes) {
    if (node.type === 'directory') {
      acc.add(node.path);
      collectAllDirPaths(node.children, acc);
    }
  }
  return acc;
};

const findFirstFile = (nodes: TreeNode[]): TreeNode | null => {
  for (const node of nodes) {
    if (node.type === 'file') return node;
    const found = findFirstFile(node.children);
    if (found) return found;
  }
  return null;
};

const toggleDirectory = (path: string) => {
  const next = new Set(expandedDirs.value);
  if (next.has(path)) {
    next.delete(path);
  } else {
    next.add(path);
  }
  expandedDirs.value = next;
};

const notifySwitchFile = (file: TreeNode) => {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(
      JSON.stringify({
        action: 'switchFile',
        filename: file.path,
      }),
    );
  }
};

const fetchFileContent = async (idProject: number, file: TreeNode) => {
  loadingFile.value = true;
  fileError.value = '';

  try {
    const params = new URLSearchParams({ fileId: String(file.id) });
    const response = await fetch(
      `/back/projects/${idProject}/workspace/file?${params.toString()}`,
      {
        method: 'GET',
        credentials: 'include',
      },
    );

    const text = await response.text();
    if (!response.ok) {
      let message = `Erreur lors du chargement du fichier (HTTP ${response.status})`;
      if (text) {
        try {
          const parsed = JSON.parse(text) as { message?: string };
          if (typeof parsed.message === 'string') {
            message = parsed.message;
          }
        } catch {
          // Keep default error message
        }
      }
      throw new Error(message);
    }

    fileContent.value = text;
  } catch (err) {
    fileContent.value = '';
    fileError.value =
      err instanceof Error ? err.message : 'Impossible de charger le contenu du fichier.';
  } finally {
    loadingFile.value = false;
  }
};

const selectFile = async (file: TreeNode) => {
  if (file.type !== 'file' || !projectId.value) return;
  selectedFile.value = file;
  notifySwitchFile(file);
  await fetchFileContent(projectId.value, file);
};

const fetchProjectTree = async (idProject: number) => {
  loadingTree.value = true;
  treeError.value = '';

  try {
    const response = await fetch(`/back/projects/${idProject}/workspace/tree`, {
      method: 'GET',
      credentials: 'include',
    });

    const rawText = await response.text();
    let parsed: unknown = {};
    if (rawText) {
      parsed = JSON.parse(rawText);
    }

    if (!response.ok) {
      const msg =
        typeof parsed === 'object' &&
        parsed !== null &&
        typeof (parsed as { message?: unknown }).message === 'string'
          ? ((parsed as { message: string }).message)
          : `Erreur lors du chargement de l'arborescence (HTTP ${response.status})`;
      throw new Error(msg);
    }

    const nodes = extractProjectTree(parsed);
    treeNodes.value = nodes;
    expandedDirs.value = collectAllDirPaths(nodes);

    const firstFile = findFirstFile(nodes);
    if (firstFile) {
      await selectFile(firstFile);
    } else {
      selectedFile.value = null;
      fileContent.value = '';
    }
  } catch (err) {
    treeNodes.value = [];
    selectedFile.value = null;
    fileContent.value = '';
    treeError.value =
      err instanceof Error ? err.message : "Impossible de récupérer l'arborescence du projet.";
  } finally {
    loadingTree.value = false;
  }
};

const connectRoomSocket = (idProject: number) => {
  if (socket) {
    socket.close();
    socket = null;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const params = new URLSearchParams({
    room: String(idProject),
    name: localStorage.getItem('auth_token') ? 'user' : 'guest',
  });
  const wsUrl = `${protocol}//${window.location.host}/back/projects/rooms?${params.toString()}`;

  const ws = new WebSocket(wsUrl);
  socket = ws;

  ws.onopen = () => {
    wsConnected.value = true;
    if (selectedFile.value) {
      notifySwitchFile(selectedFile.value);
    }
  };

  ws.onmessage = (event) => {
    try {
      const msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      if (msg.action === 'treeChange' && projectId.value) {
        fetchProjectTree(projectId.value);
      }
    } catch {
      // Ignore non-JSON frames
    }
  };

  ws.onclose = () => {
    if (socket === ws) {
      wsConnected.value = false;
    }
  };

  ws.onerror = () => {
    if (socket === ws) {
      wsConnected.value = false;
    }
  };
};

const initWorkspace = async (idProject: number | null) => {
  if (!idProject) {
    treeError.value = 'Identifiant de projet invalide.';
    return;
  }
  projectName.value = '';
  selectedFile.value = null;
  fileContent.value = '';
  fileError.value = '';
  // Load project name alongside room socket and tree fetch
  await fetchProjectName(idProject);
  connectRoomSocket(idProject);
  await fetchProjectTree(idProject);
};

onMounted(() => {
  initWorkspace(projectId.value);
});

watch(projectId, (newId) => {
  initWorkspace(newId);
});

onBeforeUnmount(() => {
  if (socket) {
    socket.close();
    socket = null;
  }
});
</script>

<template>
  <div class="editor-layout">
    <aside class="sidebar">
      <div class="sidebar-header">
        <button type="button" class="back-btn" @click="router.push('/project-list')">
          ← Projets
        </button>
        <span class="ws-status" :class="{ online: wsConnected }">
          {{ wsConnected ? 'Room ouverte' : 'Hors room' }}
        </span>
      </div>

      <div class="tree-title-row">
        <!-- Display the resolved project name (e.g. "test") with ID tooltip -->
        <h2 :title="projectId ? `Projet #${projectId}` : undefined">
          {{ projectName || (projectId ? `Projet #${projectId}` : 'Projet') }}
        </h2>
        <button
          type="button"
          class="refresh-btn"
          :disabled="loadingTree || !projectId"
          @click="projectId && fetchProjectTree(projectId)"
        >
          ↻
        </button>
      </div>

      <p v-if="loadingTree" class="info-text">Chargement de l'arborescence...</p>
      <p v-else-if="treeError" class="error-text">{{ treeError }}</p>
      <p v-else-if="treeNodes.length === 0" class="info-text">Aucun élément dans le projet.</p>

      <ul v-else class="tree-list">
        <li v-for="node in treeNodes" :key="node.id" class="tree-item">
          <template v-if="node.type === 'directory'">
            <button type="button" class="dir-btn" @click="toggleDirectory(node.path)">
              <span class="arrow">{{ expandedDirs.has(node.path) ? '▾' : '▸' }}</span>
              <span>📁</span>
              <span class="label">{{ node.name }}</span>
            </button>

            <ul v-if="expandedDirs.has(node.path)" class="tree-sublist">
              <li v-for="child in node.children" :key="child.id" class="tree-item">
                <template v-if="child.type === 'directory'">
                  <button type="button" class="dir-btn" @click="toggleDirectory(child.path)">
                    <span class="arrow">{{ expandedDirs.has(child.path) ? '▾' : '▸' }}</span>
                    <span>📁</span>
                    <span class="label">{{ child.name }}</span>
                  </button>

                  <ul v-if="expandedDirs.has(child.path)" class="tree-sublist">
                    <li v-for="leaf in child.children" :key="leaf.id" class="tree-item">
                      <button
                        v-if="leaf.type === 'file'"
                        type="button"
                        class="file-btn"
                        :class="{ active: selectedFile?.id === leaf.id }"
                        @click="selectFile(leaf)"
                      >
                        <span>📄</span>
                        <span class="label">{{ leaf.name }}</span>
                      </button>
                      <button
                        v-else
                        type="button"
                        class="dir-btn"
                        @click="toggleDirectory(leaf.path)"
                      >
                        <span class="arrow">{{ expandedDirs.has(leaf.path) ? '▾' : '▸' }}</span>
                        <span>📁</span>
                        <span class="label">{{ leaf.name }}</span>
                      </button>
                    </li>
                  </ul>
                </template>

                <button
                  v-else
                  type="button"
                  class="file-btn"
                  :class="{ active: selectedFile?.id === child.id }"
                  @click="selectFile(child)"
                >
                  <span>📄</span>
                  <span class="label">{{ child.name }}</span>
                </button>
              </li>
            </ul>
          </template>

          <button
            v-else
            type="button"
            class="file-btn"
            :class="{ active: selectedFile?.id === node.id }"
            @click="selectFile(node)"
          >
            <span>📄</span>
            <span class="label">{{ node.name }}</span>
          </button>
        </li>
      </ul>
    </aside>

    <main class="main-pane">
      <header class="main-header">
        <span class="current-file">
          {{ selectedFile ? selectedFile.path : 'Aucun fichier sélectionné' }}
        </span>
      </header>

      <section class="content-area">
        <p v-if="loadingFile" class="info-text">Chargement du fichier...</p>
        <p v-else-if="fileError" class="error-text">{{ fileError }}</p>
        <pre v-else-if="selectedFile" class="code-box">{{ fileContent }}</pre>
        <div v-else class="empty-state">
          Cliquez sur un fichier dans la barre latérale pour afficher son contenu.
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.editor-layout {
  display: flex;
  min-height: 100vh;
  background-color: #f4f6f8;
  font-family: system-ui, -apple-system, sans-serif;
  color: #1f2937;
}

.sidebar {
  width: 280px;
  background-color: #ffffff;
  border-right: 1px solid #e5e7eb;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.back-btn {
  padding: 0.35rem 0.65rem;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background-color: #ffffff;
  font-size: 0.85rem;
  cursor: pointer;
}

.ws-status {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  background-color: #f3f4f6;
  color: #6b7280;
}

.ws-status.online {
  background-color: #dcfce7;
  color: #166534;
}

.tree-title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tree-title-row h2 {
  margin: 0;
  font-size: 1rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.refresh-btn {
  width: 28px;
  height: 28px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  background-color: #f9fafb;
  cursor: pointer;
}

.tree-list,
.tree-sublist {
  list-style: none;
  margin: 0;
  padding: 0;
}

.tree-sublist {
  padding-left: 0.9rem;
  margin-top: 0.15rem;
  border-left: 1px solid #e5e7eb;
}

.tree-item {
  margin-bottom: 0.15rem;
}

.dir-btn,
.file-btn {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.5rem;
  border: none;
  border-radius: 6px;
  background: transparent;
  font-size: 0.88rem;
  text-align: left;
  cursor: pointer;
}

.dir-btn:hover,
.file-btn:hover {
  background-color: #f3f4f6;
}

.file-btn.active {
  background-color: #eff6ff;
  color: #1d4ed8;
  font-weight: 600;
}

.arrow {
  width: 0.75rem;
  font-size: 0.75rem;
  color: #6b7280;
}

.label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.main-pane {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.main-header {
  background-color: #ffffff;
  border-bottom: 1px solid #e5e7eb;
  padding: 0.85rem 1.5rem;
}

.current-file {
  font-size: 0.92rem;
  font-weight: 600;
}

.content-area {
  flex: 1;
  padding: 1.5rem;
  overflow: auto;
}

.code-box {
  margin: 0;
  padding: 1.25rem;
  background-color: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.88rem;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.empty-state {
  color: #6b7280;
  font-size: 0.95rem;
}

.info-text {
  margin: 0;
  font-size: 0.88rem;
  color: #6b7280;
}

.error-text {
  margin: 0;
  font-size: 0.88rem;
  color: #b91c1c;
}
</style>