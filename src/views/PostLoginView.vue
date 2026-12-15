<!-- src/views/PostLoginView.vue -->
<script setup lang="ts">
import { useRouter } from 'vue-router';
import { AUTH_TOKEN_KEY } from '@/router/guards';

const router = useRouter();

const handleSelect = (choice: 'projects' | 'collaborative') => {
  router.push(choice === 'projects' ? '/project-list' : '/editor');
};

const handleLogout = () => {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  router.push('/login');
};
</script>

<template>
  <div class="dashboard-screen">
    <div class="dashboard-card">
      <h2>Bienvenue</h2>
      <p class="subtitle">Choisissez une section :</p>

      <div class="button-group">
        <button type="button" @click="handleSelect('projects')">liste des projets</button>
        <button type="button" @click="handleSelect('collaborative')">edition collaboratives</button>
      </div>

      <button type="button" class="logout-btn" @click="handleLogout">Se déconnecter</button>
    </div>
  </div>
</template>

<style scoped>
.dashboard-screen {
  display: flex; justify-content: center; align-items: center; min-height: 100vh;
  background-color: #f4f6f8; font-family: system-ui, -apple-system, sans-serif;
}
.dashboard-card {
  background: #ffffff; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  width: 100%; max-width: 420px; text-align: center;
}
h2 { margin-top: 0; margin-bottom: 0.4rem; color: #1f2937; }
.subtitle { margin-top: 0; margin-bottom: 1.5rem; color: #6b7280; font-size: 0.95rem; }
.button-group { display: flex; flex-direction: column; gap: 0.85rem; }
button {
  padding: 0.8rem 1.4rem; border: none; border-radius: 6px; background-color: #3b82f6;
  color: #ffffff; font-size: 1rem; font-weight: 600; cursor: pointer;
}
button:hover { background-color: #2563eb; }
.logout-btn {
  margin-top: 1.5rem; background-color: transparent; color: #6b7280; border: 1px solid #d1d5db;
  font-size: 0.9rem; font-weight: 500; width: 100%;
}
.logout-btn:hover { background-color: #f9fafb; color: #1f2937; }
</style>
