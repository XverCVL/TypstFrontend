<script setup lang="ts">
const delay = defineModel<number>('delay', { required: true });

const suggestions = [100, 250, 500, 1000, 2000];
</script>
<template>
  <div class="delay-input">
    <label for="delay">Delay (ms):</label>
    <input id="delay" v-model.number="delay" type="number" list="delay-options" />
    <datalist id="delay-options">
      <option v-for="v in suggestions" :key="v" :value="v" />
    </datalist>
  </div>
</template>

<style scoped>
.delay-input {
  display: flex;
  align-items: center;
  gap: 8px;
}

input {
  width: 80px;
  padding: 4px 8px;
}
</style>