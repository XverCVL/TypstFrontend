<!-- src/views/ProjectListView.vue -->
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import ProjectDetails from '@/components/project/ProjectDetails.vue';
import ProjectSidebar from '@/components/project/ProjectSidebar.vue';
import TagSidebar from '@/components/project/TagSidebar.vue';
import { useProjects } from '@/composables/useProjects';
import type { Project } from '@/types';
import { logout } from '@/api';

const router = useRouter();
const { projects, selectedProject, projectsError, loadingUsers, usersError, loadProjects, selectProject, addProject } =
  useProjects();

onMounted(loadProjects);
console.log(projects)

const openProject = (project: Project) =>
  router.push({ path: `/editor/${project.id}`, state: { projectName: project.name } });

const handleLogout = () => {
  logout()
  router.push('/login');
};

const detailsKey = ref(0);

const onTagDeleted = (tagId: number) => {
  projects.value.forEach((project) => {
    project.tagIds = project.tagIds?.filter((id) => id !== tagId);
  });
  detailsKey.value++;
}; 
</script>

<template>
  <p v-if="projectsError" class="alert alert--error banner">{{ projectsError }}</p>
  <div class="app-layout">
    <ProjectSidebar :projects="projects" :selected-id="selectedProject?.id" @select="selectProject"
      @created="addProject" @logout="handleLogout" @deleted="loadProjects()" />

    <ProjectDetails :project="selectedProject" :loading-users="loadingUsers" :users-error="usersError"
      @open="openProject" />

    <TagSidebar @deleted="onTagDeleted" />
  </div>
</template>

<style scoped>
.banner {
  margin: 0;
  border-radius: 0;
}
</style>
