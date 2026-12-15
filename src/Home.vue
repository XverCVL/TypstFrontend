<!-- src/HomeView.vue -->
<script setup lang="ts">
import { useRouter } from 'vue-router';

const router = useRouter();
</script>

<template>
  <div class="home-screen">
    <div class="button-group">
      <button type="button" @click="router.push('/login')">
        Login
      </button>
      <button type="button" @click="router.push('/register')">
        Register
      </button>
    </div>
  </div>
</template>

<style scoped>
.home-screen {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f4f6f8;
  font-family: system-ui, -apple-system, sans-serif;
}

.button-group {
  display: flex;
  gap: 1rem;
}

button {
  padding: 0.75rem 1.5rem;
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