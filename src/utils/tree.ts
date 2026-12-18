import type { RawTreeNode, TreeNode } from '@/types';

const compareNodes = (a: TreeNode, b: TreeNode) => {
  return a.type !== b.type ?
    (a.type === 'directory' ? -1 : 1) :
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
}

/** Normalizes the tree returned in { action: "tree", content: { id, name, type, children } }. */
export const normalizeNodes = (nodes: RawTreeNode[] | undefined, parentPath = ''): TreeNode[] => {
  if (!Array.isArray(nodes)) return [];

  return nodes.flatMap((node, index) => {
    if (typeof node.id !== 'number') return [];

    const id = node.id;
    const name = typeof node.name === 'string' ? node.name : `item-${index + 1}`;
    const path = parentPath ? `${parentPath}/${name}` : name;
    const type: 'file' | 'directory' = node.type === 'directory' ? 'directory' : 'file';
    const children = type === 'directory' ? normalizeNodes(node.children, path) : [];
    const isMain = node.isMain === true;
    return [{ id, name, path, type, children, isMain }];
  }).sort(compareNodes);
};

export const extractProjectTree = (payload: unknown): TreeNode[] => {
  if (typeof payload !== 'object' || payload === null) return [];
  const rootObj = payload as Record<string, unknown>;
  const content = (rootObj.content ?? rootObj) as RawTreeNode | undefined;
  if (!content || typeof content !== 'object') return [];
  return normalizeNodes(content.children, '');
};

export const collectAllDirIds = (nodes: TreeNode[], acc = new Set<number>()): Set<number> => {
  for (const node of nodes) {
    if (node.type === 'directory') {
      acc.add(node.id);
      collectAllDirIds(node.children, acc);
    }
  }
  return acc;
};

export const findFirstFile = (nodes: TreeNode[]): TreeNode | null => {
  for (const node of nodes) {
    if (node.type === 'file') return node;
    const found = findFirstFile(node.children);
    if (found) return found;
  }
  return null;
};

export const findMainFile = (nodes: TreeNode[]): TreeNode | null => {
  for (const node of nodes) {
    if (node.type === 'file' && node.isMain) return node;
    const found = findMainFile(node.children);
    if (found) return found;
  }
  return null;
};

export const findNodeById = (nodes: TreeNode[], id: number): TreeNode | null => {
  for (const node of nodes) {
    if (node.id === id) return node;
    const found = findNodeById(node.children, id);
    if (found) return found;
  }
  return null;
};