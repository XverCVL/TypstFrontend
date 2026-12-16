<!-- src/views/ProjectListView.vue -->
<script setup lang="ts">
import { onMounted } from 'vue';
import { useRouter } from 'vue-router';
import ProjectDetails from '@/components/project/ProjectDetails.vue';
import ProjectSidebar from '@/components/project/ProjectSidebar.vue';
import { useProjects } from '@/composables/useProjects';
import type { Project } from '@/types';
import { logout } from '@/api';

const router = useRouter();
const { projects, selectedProject, projectsError, loadingUsers, usersError, loadProjects, selectProject, addProject } =
  useProjects();

onMounted(loadProjects);

const openProject = (project: Project) =>
  router.push({ path: `/editor/${project.id}`, state: { projectName: project.name } });

const handleLogout = () => {
  logout()
  router.push('/login');
};
</script>

<template>
  <p v-if="projectsError" class="alert alert--error banner">{{ projectsError }}</p>
  <div class="app-layout">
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
      @deleted="loadProjects()"
    />
  </div>
</template>

<style scoped>
.banner { margin: 0; border-radius: 0; }
</style>
