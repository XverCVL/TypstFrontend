import type { RawTreeNode, TreeNode } from '@/types';

/** Normalizes the tree returned in { action: "tree", content: { id, name, type, children } }. */
export const normalizeNodes = (nodes: RawTreeNode[] | undefined, parentPath = ''): TreeNode[] => {
  if (!Array.isArray(nodes)) return [];

  return nodes.map((node, index) => {
    const name = typeof node.name === 'string' ? node.name : `item-${index + 1}`;
    const path = parentPath ? `${parentPath}/${name}` : name;
    const type: 'file' | 'directory' = node.type === 'directory' ? 'directory' : 'file';
    const children = type === 'directory' ? normalizeNodes(node.children, path) : [];
    return { id: node.id ?? path, name, path, type, children };
  });
};

export const extractProjectTree = (payload: unknown): TreeNode[] => {
  if (typeof payload !== 'object' || payload === null) return [];
  const rootObj = payload as Record<string, unknown>;
  const content = (rootObj.content ?? rootObj) as RawTreeNode | undefined;
  if (!content || typeof content !== 'object') return [];
  return normalizeNodes(content.children, '');
};

export const collectAllDirPaths = (nodes: TreeNode[], acc = new Set<string>()): Set<string> => {
  for (const node of nodes) {
    if (node.type === 'directory') {
      acc.add(node.path);
      collectAllDirPaths(node.children, acc);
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
