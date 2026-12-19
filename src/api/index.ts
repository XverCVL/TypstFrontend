import { extractArray, isObject, type JsonObject } from '@/utils/payload';
import { type Tag, toTag } from '@/types/tag';
import { request, requestJson } from './http';

// --- Auth ---------------------------------------------------------------

export async function authenticate(
  mode: 'login' | 'register',
  creds: { username: string; password: string },
): Promise<string | undefined> {
  const payload = await requestJson(`/back/${mode}`, {
    method: 'POST',
    body: creds,
    error: 'Backend Introuvable',
  });
  return isObject(payload) && typeof payload.token === 'string' ? payload.token : undefined;
}

export async function logout(): Promise<JsonObject[]> {
  const payload = await requestJson(`/back/logout`, {
    method: 'POST',
    error: 'Erreur lors de la déconnexion',
  });
  return isObject(payload) ? payload : {};
}

export async function checkAuth(): Promise<boolean> {
  try {
    const payload = await fetch('/back/auth/check', {
      method: 'GET',
      credentials: 'include',
    });
    return payload.ok;
  } catch {
    return false;
  }
}

// --- Projects -----------------------------------------------------------

export async function fetchProjectList(): Promise<JsonObject[]> {
  const payload = await requestJson('/back/projects/list', { error: 'Erreur lors du chargement des projets' });
  return extractArray(payload, ['projects', 'projectList', 'items']);
}

export async function fetchProjectUsers(projectId: number): Promise<JsonObject[]> {
  const payload = await requestJson(`/back/projects/${projectId}/users`, {
    error: 'Erreur lors du chargement des utilisateurs',
  });
  return extractArray(payload, ['users', 'usersList', 'collaborators', 'items']);
}

export async function createProject(projectName: string): Promise<JsonObject> {
  const payload = await requestJson('/back/projects/create', {
    method: 'POST',
    body: { projectName },
    error: 'Erreur lors de la création',
  });
  return isObject(payload) ? payload : {};
}

export async function deleteProject(projectId: number): Promise<void> {
  await request(`/back/projects/${projectId}/delete`, { method: 'DELETE', error: 'Erreur lors de la suppression du projet' });
}

// --- Access and users ---------------------------------------------------

export async function setAccess(projectId: number, targetId: number, canWrite: boolean): Promise<void> {
  await request(`/back/projects/${projectId}/access/update`, {
    method: 'POST',
    body: { targetId, canWrite },
    error: 'Erreur lors de la mise à jour des accès',
  });
}

export async function revokeAccess(projectId: number, targetId: number): Promise<void> {
  await request(`/back/projects/${projectId}/access/revoke?${new URLSearchParams({ targetId: String(targetId) })}`, {
    method: 'DELETE',
    error: "Erreur lors de la révocation de l'accès",
  });
}

export async function searchUsers(pattern: string): Promise<JsonObject[]> {
  const payload = await requestJson(`/back/users/search?${new URLSearchParams({ pattern })}`, {
    error: 'Erreur lors de la recherche',
  });
  return extractArray(payload, ['users', 'userList', 'usersList', 'items', 'results']);
}

// --- Tags -----------------------------------------------------------

export async function searchTags(pattern: string): Promise<Tag[]> {
  const payload = await requestJson(`/back/tags/search?${new URLSearchParams({ pattern })}`, {
    error: 'Erreur lors de la recherche des tags',
  });
  return extractArray(payload, ['tags']).map(toTag);
}

export async function fetchTags(): Promise<Tag[]> {
  const payload = await requestJson('/back/tags/list', { error: 'Erreur lors du chargement des tags' });
  return extractArray(payload, ['tags']).map(toTag);
}

export async function createTag(tagName: string): Promise<Tag> {
  const payload = await requestJson('/back/tags/create', {
    method: 'POST',
    body: { tagName },
    error: 'Erreur lors de la création du tag',
  });
  return toTag(isObject(payload) ? payload : { tag_name: tagName });
}

export async function deleteTag(tagId: number): Promise<void> {
  await request(`/back/tags/${tagId}/delete`, { method: 'DELETE', error: 'Erreur lors de la suppression du tag' });
}

export async function fetchProjectTags(projectId: number): Promise<Tag[]> {
  const payload = await requestJson(`/back/projects/${projectId}/tags`, {
    error: 'Erreur lors du chargement des tags du projet',
  });
  return extractArray(payload, ['tags']).map(toTag);
}

export async function addTagToProject(projectId: number, tagId: number): Promise<void> {
  await request(`/back/projects/${projectId}/tags/add`, {
    method: 'POST',
    body: { tagId },
    error: "Erreur lors de l'ajout du tag au projet",
  });
}

export async function removeTagFromProject(projectId: number, tagId: number): Promise<void> {
  await request(`/back/projects/${projectId}/tags/${tagId}/remove`, {
    method: 'DELETE',
    error: 'Erreur lors du retrait du tag du projet',
  });
}

// --- Workspace ----------------------------------------------------------

export const fetchProjectTree = (projectId: number): Promise<unknown> =>
  requestJson(`/back/projects/${projectId}/workspace/tree`, { error: "Erreur lors du chargement de l'arborescence" });

/** Raw text of a file. */
export const fetchFileContent = (projectId: number, fileId: number | string): Promise<string> =>
  request(`/back/projects/${projectId}/workspace/file?${new URLSearchParams({ fileId: String(fileId) })}`, {
    error: 'Erreur lors du chargement du fichier',
  });

export function roomSocketUrl(projectId: number): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const params = new URLSearchParams({
    room: String(projectId),
    name: localStorage.getItem('auth_token') ? 'user' : 'guest',
  });
  return `${protocol}//${window.location.host}/back/projects/rooms?${params}`;
}
