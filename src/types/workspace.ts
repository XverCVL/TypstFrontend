export interface RawTreeNode {
  id?: number | string;
  name?: string;
  type?: 'file' | 'directory' | string;
  children?: RawTreeNode[];
}

export interface TreeNode {
  id: number | string;
  name: string;
  path: string;
  type: 'file' | 'directory';
  children: TreeNode[];
}
