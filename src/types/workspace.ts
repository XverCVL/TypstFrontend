export interface RawTreeNode {
  id?: number;
  name?: string;
  type?: 'file' | 'directory' | string;
  children?: RawTreeNode[];
  isMain?: boolean;
}

export interface TreeNode {
  id: number;
  name: string;
  path: string;
  type: 'file' | 'directory';
  children: TreeNode[];
  isMain: boolean;
}
