<script setup lang="ts">
import type { TreeNode } from '@/types';
import { ElButton, ElMessageBox, ElTooltip, ElTree } from 'element-plus';
import { Plus, Refresh, Upload } from '@element-plus/icons-vue';
import { h, ref, watch } from 'vue';
import type Node from 'element-plus/es/components/tree/src/model/node';
import type { AllowDropType } from 'element-plus/es/components/tree/src/tree.type';
import { useTree } from '@/composables/useTree';
import type { useSignal } from '@/composables/useSignal';

// Recupere le projectID et le passe au use ?
const props = defineProps<{
  treeChange: ReturnType<typeof useSignal<void>>
}>()

const emit = defineEmits<{ 
  select: [file: TreeNode]
}>();

const {
  treeNodes, loadingTree, treeError,
  expandedDirs,onDirExpand,onDirCollapse,
  selectedFile,
  loadTree,
  moveFile,deleteFile,renameFile,createFile,setMainFile,actionError,
  importFile
} = useTree();

// Dit à el-tree où trouver le texte et les enfants dans nos objets TreeNode
const treeProps = {
  label: 'name',       // champ affiché pour chaque nœud
  children: 'children' // champ contenant les sous-nœuds
};

// el-tree appelle cette fonction au clic sur n'importe quel nœud (fichier ou dossier)
const onNodeClick = (data: TreeNode) => {
  if (data.type === 'file') selectedFile.value = data; // seuls les fichiers sont "sélectionnés"
};

// Position + nœud visé ; null = menu fermé
const menu = ref<{ x: number; y: number; node: TreeNode } | null>(null);

// el-tree donne : l'événement souris, la donnée (notre TreeNode), puis le nœud interne
const onContextMenu = (event: Event, data: TreeNode) => {
  event.preventDefault();
  const { clientX, clientY } = event as MouseEvent; // cast : c'est bien un clic souris
  menu.value = { x: clientX, y: clientY, node: data };
};

const closeMenu = () => (menu.value = null);
const onRename = async () => { 
  console.log('renommer', menu.value?.node); 
  const node = menu.value?.node;
  closeMenu();
  if (!node) return;

  try {
    const { value } = await ElMessageBox.prompt('Nouveau nom :', 'Renommer', {
      inputValue: node.name, // pré-rempli
      confirmButtonText: 'Renommer',
      cancelButtonText: 'Annuler',
      inputPattern: /^(?!\.{1,2}$)[^/\\]*[^/\\\s][^/\\]*$/,
      inputErrorMessage: 'Nom vide ou invalide',
    });
    const newName = value.trim();
    if (newName !== node.name) renameFile(node, newName);
  } catch {
    // Annulation : la promesse est rejetée, rien à faire
  }
};
const onDelete = () => { 
  console.log('supprimer', menu.value?.node); 
  const fileNode : TreeNode = menu.value?.node as TreeNode;
  deleteFile(fileNode)
  closeMenu(); 
};

const onCreate = async () => {
  let isDir = false;
  const message = h('label', [
    h('input', {
      type: 'checkbox',
      onChange: (e: Event) => (isDir = (e.target as HTMLInputElement).checked),
    }),
    ' Créer un dossier',
  ]);

  try {
    const { value } = await ElMessageBox.prompt(message, 'Nouvel élément', {
      confirmButtonText: 'Créer',
      cancelButtonText: 'Annuler',
      inputPlaceholder: 'Nom',
      inputPattern: /^(?!\.{1,2}$)[^/\\]*[^/\\\s][^/\\]*$/,
      inputErrorMessage: 'Nom vide ou invalide',
    });
    const name = value.trim();
    createFile(name, isDir ? 'directory' : 'file');
  } catch {
    // Annulation
  }

}

// Autorise ou non le dépôt. `type` vaut 'before' | 'after' | 'inner' (dans le nœud).
// Ici : on ne peut déposer "dans" qu'un dossier.
const allowDrop = (_dragging: Node, drop: Node, type: AllowDropType) => 
  type !== 'inner' || (drop.data as TreeNode).type === 'directory';

// Appelé APRÈS le dépôt. el-tree a déjà déplacé le nœud à l'écran.
const onDrop = (dragging: Node, target: Node, type: 'inner' | 'before' | 'after') => {
  const moved = dragging.data as TreeNode;

  // 'inner' : le parent est le nœud visé. Sinon : le parent du nœud visé (peut être null pour TS)
  const parentData = type === 'inner' ? target.data : target.parent?.data;

  // Tableau (racine interne d'el-tree) ou undefined => pas de vrai parent => racine du projet
  const newParent = parentData && !Array.isArray(parentData) ? (parentData as TreeNode) : null;

  if (newParent) {
    onDirExpand(newParent);
  }
  
  moveFile(moved, newParent?.id ?? 1); // 0 = racine du projet
  console.log(`${moved.name} → nouveau parent :`, newParent?.name ?? 'racine');
};

const onSetMain = () => {
  const node = menu.value?.node;
  if (!node || node.type !== 'file') return;
  closeMenu();
  console.log('set main', node);
  setMainFile(node); // Renommer le fichier avec le même nom pour le marquer comme main
};

props.treeChange?.on(loadTree);

watch(selectedFile, (file) => {
  if (file) emit('select', file)
})

defineExpose({ loadTree });

const fileInput = ref<HTMLInputElement | null>(null);

const onImport = (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0]; // un seul fichier
  if (file) importFile(file);
  input.value = ''; // permet de réimporter le même fichier
};

</script>
<template>

  <div class="tree-header">
    <h3>Arborescence</h3>
    <div class="tree-actions">
      <el-tooltip content="Importer un fichier" placement="bottom">
        <el-button :icon="Upload" size="small" circle @click="fileInput?.click()" />
      </el-tooltip>
      <input ref="fileInput" type="file" hidden @change="onImport" />

      <el-tooltip content="Recharger" placement="bottom">
        <el-button :icon="Refresh" size="small" circle @click="loadTree" />
      </el-tooltip>

      <el-tooltip content="Nouveau fichier ou dossier" placement="bottom">
        <el-button :icon="Plus" size="small" circle type="primary" @click="onCreate" />
      </el-tooltip>
    </div>
  </div>

  <div class="tree-content">
    <p v-if="actionError" class="error-text" @click="actionError = ''">{{ actionError }}</p>
    <p v-if="loadingTree" class="info-text">Chargement de l'arborescence...</p>
    <p v-else-if="treeError" class="error-text">{{ treeError }}</p>
    <p v-else-if="treeNodes.length === 0" class="info-text">Aucun élément dans le projet.</p>
    <div v-else class="tree-list">
      <el-tree
        :data="treeNodes"
        node-key="id"
        :props="treeProps"
        highlight-current
        @node-click="onNodeClick"
        @node-contextmenu="onContextMenu"
        draggable
        :allow-drop="allowDrop"
        @node-drop="onDrop"
        :current-node-key="selectedFile?.id ?? undefined"
        :default-expanded-keys="expandedDirs"
        @node-expand="onDirExpand"
        @node-collapse="onDirCollapse"
      >
        <!-- Slot : personnalise l'affichage d'un nœud. `data` = notre TreeNode -->
        <template #default="{ data }">
          <span class="node">
            <span class="label">{{ data.type === 'directory' ? '📁' : '📄' }} {{ data.name }} {{  data.isMain ? '⭐' : ''}}</span>
            <button class="more" @click.stop="onContextMenu($event, data)">⋯</button>
          </span>
        </template>
      </el-tree>
      
      <!-- Overlay invisible plein écran : un clic n'importe où ferme le menu -->
      <div v-if="menu" class="menu-overlay" @click="closeMenu" @contextmenu.prevent="closeMenu">
        <ul class="menu" :style="{ left: menu.x + 'px', top: menu.y + 'px' }">
          <li><button @click="onRename">Renommer</button></li>
          <li><button @click="onDelete">Supprimer</button></li>
          <li v-if="menu.node.type === 'file'"><button @click="onSetMain">Désigner comme main</button></li>
        </ul>
      </div>
    </div>
  </div>

    
</template>


<style scoped>
.menu-overlay { position: fixed; inset: 0; z-index: 2000; }
.menu { position: fixed; margin: 0; padding: 0.25rem; list-style: none; background: #fff;
        border: 1px solid #e5e7eb; border-radius: 8px; box-shadow: 0 6px 20px rgb(0 0 0 / 0.12); }
.menu button { display: block; width: 100%; padding: 0.4rem 0.8rem; border: none;
               background: transparent; text-align: left; cursor: pointer; }
.menu button:hover { background: #f3f4f6; }
.node { display: flex; justify-content: space-between; align-items: center; width: 100%; }
.more { border: none; background: transparent; cursor: pointer; visibility: hidden; }
:deep(.el-tree-node__content:hover) .more { visibility: visible; }

.tree-header {
  display: flex; align-items: center; justify-content: space-between;
  padding-bottom: 0.5rem; margin-bottom: 0.5rem; border-bottom: 1px solid #e5e7eb;
}

.tree-actions { display: flex; gap: 0.5rem; }
.icon-btn {
  width: 28px; height: 28px; display: grid; place-items: center;
  border: 1px solid #e5e7eb; border-radius: 6px; background: #fff; cursor: pointer;
}
.icon-btn:hover { background: #f3f4f6; }

/* Arborescence */
:deep(.el-tree-node__content) { height: 30px; border-radius: 6px; }
:deep(.el-tree-node.is-current > .el-tree-node__content) {
  background: #e0edff; color: #1d4ed8; font-weight: 600;
}
:deep(.el-tree) {
  --el-tree-node-hover-bg-color: var(--on-primary-hover);
  --el-fill-color-blank: transparent;
  --el-tree-text-color: var(--white);
  background: transparent;
  color: var(--white);
}
:deep(.el-tree-node__content) { background: transparent; color: var(--white); }
:deep(.el-tree-node__content:hover) { background: var(--on-primary-hover); }
:deep(.el-tree--highlight-current .el-tree-node.is-current > .el-tree-node__content) {
  background: var(--white);
  color: var(--primary);
}
.node {
  flex: 1; min-width: 0; display: flex; align-items: center;
  justify-content: space-between; gap: 0.5rem; padding-right: 0.25rem; font-size: 0.875rem;
}
.label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.more { border: none; background: transparent; cursor: pointer; visibility: hidden; }
.tree-actions :deep(.el-button) { margin-left: 0; }
</style>