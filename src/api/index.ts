import { extractArray, isObject, type JsonObject } from '@/utils/payload';
import { request, requestJson, requestBlob, requestSendFile } from './http';
import type { LogChunk } from '@/types/log';
import { type Tag, toTag } from '@/types/tag';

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

export async function logout(): Promise<JsonObject> {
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
export const fetchFileContent = (projectId: number, fileId: number): Promise<Blob> =>
  requestBlob(`/back/projects/${projectId}/workspace/file?${new URLSearchParams({ fileId: String(fileId) })}`, {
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

export async function moveFileRequest(projectId: number, fileId: number, newDirId: number): Promise<void> {
  await request(`/back/projects/${projectId}/workspace/move`, {
    method: 'POST',
    body: { fileId, newDirId },
    error: 'Erreur lors du déplacement du fichier',
  });
}

export async function deleteFileRequest(projectId: number, fileId: number): Promise<void> {
  await request(`/back/projects/${projectId}/workspace/delete?${new URLSearchParams({fileId : String(fileId)})}`, {
    method: 'DELETE',
    body: {},
    error: 'Erreur lors de la suppression du fichier',
  });
}

export async function renameFileRequest(projectId: number, fileId: number, newFilename: string): Promise<void> {
  await request(`/back/projects/${projectId}/workspace/rename`, {
    method: 'POST',
    body: { fileId, newFilename },
    error: 'Erreur lors du renommage du fichier',
  });
}

export async function createFileRequest(projectId: number, filename: string, type: 'file' | 'directory'): Promise<void> {
  await request(`/back/projects/${projectId}/workspace/create`, {
    method: 'PUT',
    body: { filename, type },
    error: 'Erreur lors de la création du fichier',
  });
}

export async function setMainFileRequest(projectId: number, fileId: number): Promise<void> {
  await request(`/back/projects/${projectId}/workspace/mainfile`, {
    method: 'POST',
    body: { newMainFileId : fileId },
    error: 'Erreur lors de la désignation du fichier principal',
  });
}

export async function fetchRenderPdf(projectId: number): Promise<Blob> {
  return requestBlob(`/back/projects/${projectId}/export`, {
    method: 'GET',
    error: 'Erreur lors du rendu du PDF',
  });
}

export async function fetchLog(projectId: number, cursor : number): Promise<LogChunk> {
  const payload = await requestJson(`/back/projects/${projectId}/workspace/log?${new URLSearchParams({cursor : String(cursor)})}`, {
    method: 'GET',
    error: 'Erreur lors du téléchargement du log',
  });
  if (!isObject(payload) || typeof payload.content !== 'string' || typeof payload.cursor !== 'number') {
    return { content: '', cursor, reset: false };
  }

  return { content: payload.content, cursor: payload.cursor, reset: payload.reset === true };

}

export async function uploadFile(projectId: number, file: File): Promise<void> {
  const form = new FormData();
  form.append('file', file);
  await requestSendFile(`/back/projects/${projectId}/workspace/import`, {
    body: form,
    error: "Erreur lors de l'import du fichier",
  });
}