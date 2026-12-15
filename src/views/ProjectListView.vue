<!-- src/views/ProjectListView.vue -->
<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import ProjectDetails from '@/components/project/ProjectDetails.vue';
import ProjectSidebar from '@/components/project/ProjectSidebar.vue';
import { useProjects } from '@/composables/useProjects';
import type { Project } from '@/types';
import { AUTH_TOKEN_KEY } from '@/router/guards';
import { logout } from '@/api';

const router = useRouter();
const { projects, selectedProject, projectsError, loadingUsers, usersError, loadProjects, selectProject, addProject } =
  useProjects();

onMounted(loadProjects);

const openProject = (project: Project) =>
  router.push({ path: `/editor/${project.id}`, state: { projectName: project.name } });

const handleLogout = () => {
  logout()
  localStorage.removeItem(AUTH_TOKEN_KEY);
  router.push('/login');
};
</script>

<template>
  <p v-if="projectsError" class="banner-error">{{ projectsError }}</p>
  <div class="projects-layout">
    <ProjectSidebar
      :projects="projects"
      :selected-id="selectedProject?.id"
      @select="selectProject"
      @created="addProject"
      @logout="handleLogout"
    />
    <ProjectDetails
      :project="selectedProject"
      :loading-users="loadingUsers"
      :users-error="usersError"
      @open="openProject"
    />
  </div>
</template>

<style scoped>
.projects-layout {
  display: flex; min-height: 100vh; background-color: #f4f6f8; font-family: system-ui, -apple-system, sans-serif;
}
.banner-error { margin: 0; padding: 0.6rem 1rem; background: #fee2e2; color: #991b1b; font-size: 0.9rem; }
</style>
