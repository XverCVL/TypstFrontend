<!-- src/views/NotFoundView.vue -->
<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();

const goHomeOrDashboard = () => {
  router.push('/');
};
</script>

<template>
  <div class="screen">
    <div class="card card--center">
      <h1>404</h1>
      <p class="text-muted">Cette page n'existe pas.</p>
      <button type="button" class="btn" @click="goHomeOrDashboard">Retour à l'accueil</button>
    </div>
  </div>
</template>

<style scoped>
h1 { margin: 0 0 0.5rem; font-size: 2.5rem; }
.text-muted { margin-bottom: 1.5rem; }
</style>
