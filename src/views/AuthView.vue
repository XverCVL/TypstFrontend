<!-- src/views/AuthView.vue -->
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { authenticate } from '@/api';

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
    await authenticate(props.mode, { username: username.value, password: password.value });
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
  <div class="screen">
    <form class="card card--narrow" @submit.prevent="handleSubmit">
      <h2>{{ text.title }}</h2>

      <div v-if="errorMessage" class="alert alert--error">{{ errorMessage }}</div>
      <div v-if="successMessage" class="alert alert--success">{{ successMessage }}</div>

      <div class="form-group">
        <label for="username">Username</label>
        <input id="username" v-model="username" class="input" type="text" required autocomplete="username" />
      </div>
      <div class="form-group">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          class="input"
          type="password"
          required
          :autocomplete="isRegister ? 'new-password' : 'current-password'"
        />
      </div>
      <div v-if="isRegister" class="form-group">
        <label for="confirmPassword">Confirm Password</label>
        <input id="confirmPassword" v-model="confirmPassword" class="input" type="password" required autocomplete="new-password" />
      </div>

      <div class="stack">
        <button type="submit" class="btn btn--block" :disabled="isLoading">{{ isLoading ? text.busy : text.submit }}</button>
        <button type="button" class="btn btn--outline btn--block" @click="router.push('/')">Back</button>
      </div>
    </form>
  </div>
</template>

<style scoped>
h2 { margin: 0 0 1.5rem; text-align: center; }
</style>
