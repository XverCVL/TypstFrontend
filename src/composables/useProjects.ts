import { ref } from 'vue';
import { fetchProjectList, fetchProjectUsers } from '@/api';
import type { Collaborator, Project } from '@/types';
import type { JsonObject } from '@/utils/payload';

const text = (value: unknown) => (typeof value === 'string' && value.trim() !== '' ? value : undefined);

/** Same JSON keys the backend may use for the owner, in order of preference. */
const ownerIdOf = (item: JsonObject): number | null => {
  const id = Number(item.id_owner ?? item.ownerId ?? item.owner_id ?? item.owner ?? NaN);
  return Number.isFinite(id) ? id : null;
};

const toTagIds = (value: unknown): number[] =>
  Array.isArray(value)
    ? value.map((id) => Number(id)).filter((id) => Number.isFinite(id))
    : [];

const toProject = (item: JsonObject, index: number): Project => {
  const ownerId = ownerIdOf(item);
  const ownerName =
    text(item.ownerUsername) ?? text(item.owner_username) ?? text(item.ownerName) ?? text(item.owner_name) ??
    (Number.isNaN(Number(item.owner)) ? text(item.owner) : undefined);

  return {
    id: Number(item.id ?? index + 1),
    name: text(item.project_name) ?? text(item.name) ?? `Projet #${index + 1}`,
    owner: ownerName ?? (ownerId !== null ? `Utilisateur #${ownerId}` : 'Inconnu'),
    ownerId,
    canWrite: typeof item.canWrite === 'boolean' ? item.canWrite : undefined,
    collaborators: [],
    tagIds: toTagIds(item.tags)
  };
};

/** Projects of the current user, the selected one and its collaborators. */
export function useProjects() {
  const projects = ref<Project[]>([]);
  const selectedProject = ref<Project | null>(null);
  const loadingProjects = ref(false);
  const projectsError = ref('');
  const loadingUsers = ref(false);
  const usersError = ref('');

  const loadCollaborators = async (project: Project) => {
    loadingUsers.value = true;
    usersError.value = '';
    try {
      const users = await fetchProjectUsers(project.id);
      const collaborators: Collaborator[] = users.map((u, i) => ({
        id: Number(u.id ?? i + 1),
        name: text(u.username) ?? text(u.name) ?? `Utilisateur #${i + 1}`,
        role: u.canWrite ? 'Édition' : 'Lecture',
      }));
      project.collaborators = collaborators;

      // The owner always has access, so their real name is in this list.
      const owner = collaborators.find((c) => c.id === project.ownerId);
      if (owner) project.owner = owner.name;
    } catch (err) {
      usersError.value = err instanceof Error ? err.message : 'Impossible de récupérer les collaborateurs.';
    } finally {
      loadingUsers.value = false;
    }
  };

  const selectProject = async (project: Project | null) => {
    selectedProject.value = project;
    if (project) await loadCollaborators(project);
  };

  const loadProjects = async (selectId: number | 'last' | undefined = selectedProject.value?.id) => {
    loadingProjects.value = true;
    projectsError.value = '';
    try {
      projects.value = (await fetchProjectList()).map(toProject);
      const wanted = selectId === 'last' ? projects.value[projects.value.length - 1] : projects.value.find((p) => p.id === selectId);
      await selectProject(wanted ?? projects.value[0] ?? null);
    } catch (err) {
      projectsError.value = err instanceof Error ? err.message : 'Impossible de récupérer la liste des projets.';
    } finally {
      loadingProjects.value = false;
    }
  };

  const addProject = (newId: number | null) => {
    loadProjects(newId ?? 'last');
  };

  return { projects, selectedProject, loadingProjects, projectsError, loadingUsers, usersError, loadProjects, selectProject, addProject };
}
