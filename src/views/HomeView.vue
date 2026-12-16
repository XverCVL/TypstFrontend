<!-- src/views/HomeView.vue -->
<template>
  <div class="screen">
    <div class="row">
      <button type="button" class="btn" @click="$router.push('/login')">Login</button>
      <button type="button" class="btn" @click="$router.push('/register')">Register</button>
    </div>
  </div>
</template>
