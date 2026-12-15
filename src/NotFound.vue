<!-- src/NotFound.vue -->
<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();

const goHomeOrDashboard = () => {
  const token = localStorage.getItem('auth_token');
  router.push(token ? '/post-login' : '/');
};
</script>

<template>
  <div class="not-found-screen">
    <div class="not-found-card">
      <h1>404</h1>
      <p>Cette page n'existe pas.</p>
      <button type="button" @click="goHomeOrDashboard">
        Retour à l'accueil
      </button>
    </div>
  </div>
</template>

<style scoped>
.not-found-screen {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f4f6f8;
  font-family: system-ui, -apple-system, sans-serif;
}

.not-found-card {
  background: #ffffff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  text-align: center;
  max-width: 380px;
  width: 100%;
}

h1 {
  margin: 0 0 0.5rem;
  font-size: 2.5rem;
  color: #1f2937;
}

p {
  margin: 0 0 1.5rem;
  color: #6b7280;
}

button {
  padding: 0.7rem 1.4rem;
  border: none;
  border-radius: 6px;
  background-color: #3b82f6;
  color: #ffffff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}

button:hover {
  background-color: #2563eb;
}
</style>