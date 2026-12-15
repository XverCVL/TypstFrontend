<!-- src/views/AuthView.vue — login and register share this page -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { authenticate } from '@/api';
import { AUTH_TOKEN_KEY } from '@/router/guards';

const props = defineProps<{ mode: 'login' | 'register' }>();
const router = useRouter();

const isRegister = computed(() => props.mode === 'register');
const text = computed(() =>
  isRegister.value
    ? { title: 'Create Account', submit: 'Register', busy: 'Registering...', ok: 'Registration successful! Redirecting...' }
    : { title: 'Sign In', submit: 'Log In', busy: 'Logging in...', ok: 'Login successful!' },
);

const username = ref('');
const password = ref('');
const confirmPassword = ref('');
const isLoading = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const handleSubmit = async () => {
  errorMessage.value = '';
  successMessage.value = '';

  if (isRegister.value && password.value !== confirmPassword.value) {
    errorMessage.value = 'Passwords do not match.';
    return;
  }

  isLoading.value = true;
  try {
    const token = await authenticate(props.mode, { username: username.value, password: password.value });
    localStorage.setItem(AUTH_TOKEN_KEY, token || 'authenticated');
    successMessage.value = text.value.ok;
    await router.push('/project-list');
  } catch (err) {
    errorMessage.value = err instanceof Error ? err.message : String(err);
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div class="auth-container">
    <form class="auth-form" @submit.prevent="handleSubmit">
      <h2>{{ text.title }}</h2>

      <div v-if="errorMessage" class="alert error">{{ errorMessage }}</div>
      <div v-if="successMessage" class="alert success">{{ successMessage }}</div>

      <div class="form-group">
        <label for="username">Username</label>
        <input id="username" v-model="username" type="text" required autocomplete="username" />
      </div>
      <div class="form-group">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          required
          :autocomplete="isRegister ? 'new-password' : 'current-password'"
        />
      </div>
      <div v-if="isRegister" class="form-group">
        <label for="confirmPassword">Confirm Password</label>
        <input id="confirmPassword" v-model="confirmPassword" type="password" required autocomplete="new-password" />
      </div>

      <button type="submit" :disabled="isLoading">{{ isLoading ? text.busy : text.submit }}</button>
      <button type="button" class="secondary-btn" @click="router.push('/')">Back</button>
    </form>
  </div>
</template>

<style scoped>
.auth-container {
  display: flex; justify-content: center; align-items: center; min-height: 100vh;
  background-color: #f4f6f8; font-family: system-ui, -apple-system, sans-serif;
}
.auth-form {
  background: #ffffff; padding: 2rem; border-radius: 8px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  width: 100%; max-width: 360px;
}
h2 { margin-top: 0; margin-bottom: 1.5rem; text-align: center; color: #1f2937; }
.form-group { margin-bottom: 1rem; }
label { display: block; margin-bottom: 0.4rem; font-size: 0.9rem; font-weight: 500; color: #374151; }
input {
  width: 100%; padding: 0.6rem; border: 1px solid #d1d5db; border-radius: 4px; font-size: 1rem; box-sizing: border-box;
}
input:focus { outline: none; border-color: #3b82f6; }
button {
  width: 100%; padding: 0.7rem; margin-top: 0.5rem; background-color: #3b82f6; color: white;
  border: none; border-radius: 4px; font-size: 1rem; font-weight: 600; cursor: pointer;
}
button:disabled { background-color: #93c5fd; cursor: not-allowed; }
.secondary-btn { background-color: transparent; color: #4b5563; border: 1px solid #d1d5db; font-weight: 500; }
.secondary-btn:hover { background-color: #f9fafb; color: #111827; }
.alert { padding: 0.75rem; border-radius: 4px; margin-bottom: 1rem; font-size: 0.9rem; }
.alert.error { background-color: #fee2e2; color: #991b1b; }
.alert.success { background-color: #dcfce7; color: #166534; }
</style>
