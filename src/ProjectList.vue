<!-- src/ProjectList.vue -->
<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import ProjectSidebar, { type Collaborator, type Project } from './ProjectSidebar.vue';
import ProjectDetails from './ProjectDetails.vue';

const router = useRouter();

const projects = ref<Project[]>([]);
const selectedProject = ref<Project | null>(projects.value[0] ?? null);

const loadingProjects = ref(false);
const projectsError = ref('');
const loadingUsers = ref(false);
const usersError = ref('');

interface ProjectWithOwnerId extends Project {
  ownerId?: number | null;
}

const knownUsernames = ref<Record<number, string>>({});

const extractOwnerId = (item: Record<string, unknown>): number | null => {
  const rawOwnerId = item.owner ?? item.id_owner ?? item.ownerId ?? item.owner_id;
  if (typeof rawOwnerId === 'number' && Number.isFinite(rawOwnerId)) {
    return rawOwnerId;
  }
  if (typeof rawOwnerId === 'string' && rawOwnerId.trim() !== '') {
    const parsed = Number(rawOwnerId);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const resolveOwnerName = (
  item: Record<string, unknown>,
  usersList?: { id: number; name: string }[],
): string => {
  const directUsername =
    item.ownerUsername ?? item.owner_username ?? item.ownerName ?? item.owner_name;
  if (typeof directUsername === 'string' && directUsername.trim() !== '') {
    return directUsername;
  }

  const ownerId = extractOwnerId(item);

  if (ownerId !== null && knownUsernames.value[ownerId]) {
    return knownUsernames.value[ownerId];
  }

  if (ownerId !== null && Number.isFinite(ownerId) && usersList) {
    const matchedUser = usersList.find((u) => u.id === ownerId);
    if (matchedUser) {
      return matchedUser.name;
    }
  }

  if (typeof item.owner === 'string' && item.owner.trim() !== '') {
    return item.owner;
  }

  return ownerId !== null && Number.isFinite(ownerId) ? `Utilisateur #${ownerId}` : 'Inconnu';
};

const applyOwnerFromUsers = (project: ProjectWithOwnerId, mappedUsers: Collaborator[]) => {
  if (project.ownerId !== null && project.ownerId !== undefined) {
    const matchedOwner = mappedUsers.find((u) => u.id === project.ownerId);
    if (matchedOwner) {
      project.owner = matchedOwner.name;
    }
  }
};

const refreshAllProjectOwners = () => {
  for (const proj of projects.value as ProjectWithOwnerId[]) {
    if (proj.ownerId !== null && proj.ownerId !== undefined) {
      if (knownUsernames.value[proj.ownerId]) {
        proj.owner = knownUsernames.value[proj.ownerId];
      } else {
        const fromCollabs = proj.collaborators.find((c) => c.id === proj.ownerId);
        if (fromCollabs) {
          knownUsernames.value[proj.ownerId] = fromCollabs.name;
          proj.owner = fromCollabs.name;
        }
      }
    }
  }
};

const extractArray = (payload: unknown, keys: string[]): Record<string, unknown>[] => {
  if (Array.isArray(payload)) {
    return payload.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
  }
  if (typeof payload === 'object' && payload !== null) {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) {
        return (obj[key] as unknown[]).filter(
          (item): item is Record<string, unknown> => typeof item === 'object' && item !== null,
        );
      }
    }
    if (typeof obj.data === 'object' && obj.data !== null) {
      return extractArray(obj.data, keys);
    }
  }
  return [];
};

const fetchProjects = async () => {
  loadingProjects.value = true;
  projectsError.value = '';

  try {
    const response = await fetch('/back/projects/list', {
      method: 'GET',
      credentials: 'include',
    });

    const rawText = await response.text();
    let payload: unknown = {};
    if (rawText) {
      try {
        payload = JSON.parse(rawText);
      } catch {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${rawText}`);
        }
      }
    }

    if (!response.ok) {
      const msg =
        typeof payload === 'object' &&
        payload !== null &&
        typeof (payload as Record<string, unknown>).message === 'string'
          ? ((payload as Record<string, unknown>).message as string)
          : `Erreur lors du chargement des projets (HTTP ${response.status})`;
      throw new Error(msg);
    }

    const rawList = extractArray(payload, ['projects', 'projectList', 'items']);
    const mapped: Project[] = rawList.map((item, idx) => ({
      id: typeof item.id === 'number' ? item.id : Number(item.id ?? idx + 1),
      name:
        typeof item.project_name === 'string'
          ? item.project_name
          : typeof item.name === 'string'
            ? item.name
            : `Projet #${idx + 1}`,
      owner: resolveOwnerName(item),
      ownerId: extractOwnerId(item),
      canWrite: typeof item.canWrite === 'boolean' ? item.canWrite : undefined,
      collaborators: [],
    }));

    projects.value = mapped;
    if (mapped.length > 0) {
      await Promise.all(
        mapped.map((proj) => fetchUsersForProject(proj, { silent: true })),
      );
      refreshAllProjectOwners();

      const stillExists = selectedProject.value
        ? projects.value.find((p) => p.id === selectedProject.value?.id)
        : undefined;
      selectedProject.value = stillExists ?? projects.value[0];
    } else {
      selectedProject.value = null;
    }

    await Promise.all(
      mapped.map((proj) => fetchUsersForProject(proj, { silent: true })),
    );

  } catch (err) {
    projectsError.value =
      err instanceof Error ? err.message : 'Impossible de récupérer la liste des projets.';
  } finally {
    loadingProjects.value = false;
  }
};

const fetchUsersForProject = async (project: Project, options: { silent?: boolean } = {}) => {
  if (!options.silent) {
    loadingUsers.value = true;
    usersError.value = '';
  }
  

  try {
    const response = await fetch(`/back/projects/${project.id}/users`, {
      method: 'GET',
      credentials: 'include',
    });

    const rawText = await response.text();
    let payload: unknown = {};
    if (rawText) {
      try {
        payload = JSON.parse(rawText);
      } catch {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${rawText}`);
        }
      }
    }

    if (!response.ok) {
      const msg =
        typeof payload === 'object' &&
        payload !== null &&
        typeof (payload as Record<string, unknown>).message === 'string'
          ? ((payload as Record<string, unknown>).message as string)
          : `Erreur lors du chargement des utilisateurs (HTTP ${response.status})`;
      throw new Error(msg);
    }

    const rawUsers = extractArray(payload, ['users', 'usersList', 'collaborators', 'items']);
    const mappedUsers: Collaborator[] = rawUsers.map((u, idx) => ({
      id: typeof u.id === 'number' ? u.id : Number(u.id ?? idx + 1),
      name:
        typeof u.username === 'string'
          ? u.username
          : typeof u.name === 'string'
            ? u.name
            : `Utilisateur #${idx + 1}`,
      role: Boolean(u.canWrite) ? 'Édition' : 'Lecture',
    }));

    for (const u of mappedUsers) {
      knownUsernames.value[u.id] = u.name;
    }

    project.collaborators = mappedUsers;
    applyOwnerFromUsers(project, mappedUsers);
    if (
      typeof project.owner === 'number' ||
      project.owner === 'Inconnu' ||
      String(project.owner).startsWith('Utilisateur #')
    ) {
      const numericId =
        typeof project.owner === 'number'
          ? project.owner
          : Number(String(project.owner).replace('Utilisateur #', ''));
      if (Number.isFinite(numericId)) {
        const matchedOwner = mappedUsers.find((u) => u.id === numericId);
        if (matchedOwner) {
          project.owner = matchedOwner.name;
        }
      }
    }
  } catch (err) {
    usersError.value =
      err instanceof Error ? err.message : 'Impossible de récupérer les collaborateurs.';
  } finally {
    loadingUsers.value = false;
  }
};

onMounted(() => {
  fetchProjects();
});

watch(
  () => selectedProject.value?.id,
  (newId, oldId) => {
    if (newId !== undefined && newId !== null && newId !== oldId && selectedProject.value) {
      fetchUsersForProject(selectedProject.value);
    }
  },
);

const openProject = (project: Project) => {
  console.log('Opening project:', project);
  router.push({path: `/editor/${project.id}`, state: { projectName: project.name }});
};
</script>

<template>
  <p v-if="projectsError" class="projects-banner-error">{{ projectsError }}</p>
  <div class="projects-layout">
    <ProjectSidebar
      v-model:projects="projects"
      v-model:selected-project="selectedProject"
      @back="router.push('/post-login')"
    />

    <ProjectDetails
      :project="selectedProject"
      @open="openProject"
    />
  </div>
</template>

<style scoped>
.projects-layout {
  display: flex;
  min-height: 100vh;
  background-color: #f4f6f8;
  font-family: system-ui, -apple-system, sans-serif;
}

</style>