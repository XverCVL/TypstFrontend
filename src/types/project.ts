export type Role = 'Édition' | 'Lecture';

export interface Collaborator {
  id: number;
  name: string;
  role: Role;
}

export interface Project {
  id: number;
  name: string;
  owner: string | number;
  ownerId?: number | null;
  canWrite?: boolean;
  collaborators: Collaborator[];
  tagIds?: number[];
}

export interface FoundUser {
  id: number;
  username: string;
}
