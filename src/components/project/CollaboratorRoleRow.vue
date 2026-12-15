<!-- src/components/project/CollaboratorRoleRow.vue -->
<script setup lang="ts">
import type { Collaborator, Role } from '@/types';

const props = defineProps<{
  collaborator: Collaborator;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  change: [collaborator: Collaborator, nextRole: Role];
  revoke: [collaborator: Collaborator];
}>();

const toggleRole = () => {
  if (props.disabled) return;
  emit('change', props.collaborator, props.collaborator.role === 'Édition' ? 'Lecture' : 'Édition');
};

const handleRevoke = () => {
  if (props.disabled) return;
  emit('revoke', props.collaborator);
};
</script>

<template>
  <div class="collaborator-row">
    <span class="collab-name">{{ props.collaborator.name }}</span>
    <button
      type="button"
      class="role-switch"
      :class="{ 'is-edition': collaborator.role === 'Édition' }"
      role="switch"
      :aria-checked="collaborator.role === 'Édition'"
      :aria-label="`Changer le rôle de ${props.collaborator.name} (actuel : ${collaborator.role})`"
      @click="toggleRole"
    >
      <span class="role-switch-track"><span class="role-switch-thumb" /></span>
      <span class="role-switch-label">{{ collaborator.role }}</span>
    </button>
    <button
      type="button"
      class="revoke-btn"
      title="Retirer l'accès"
      :aria-label="`Retirer l'accès de ${props.collaborator.name}`"
      :disabled="props.disabled"
      @click="handleRevoke"
    >
      Retirer
    </button>
  </div>
</template>

<style scoped>
.collaborator-row { display: flex; justify-content: space-between; align-items: center; gap: 1rem; width: 100%; }
.collab-name { font-weight: 500; color: #1f2937; }
.role-switch {
  display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.6rem; border: 1px solid #d1d5db;
  border-radius: 999px; background-color: #f3f4f6; color: #374151; font-size: 0.8rem; font-weight: 500; cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}
.role-switch:hover { border-color: #9ca3af; }
.role-switch.is-edition { background-color: #eff6ff; border-color: #93c5fd; color: #1d4ed8; }
.role-switch-track {
  position: relative; width: 28px; height: 16px; border-radius: 999px; background-color: #9ca3af;
  transition: background-color 0.15s ease;
}
.role-switch.is-edition .role-switch-track { background-color: #3b82f6; }
.role-switch-thumb {
  position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%;
  background-color: #ffffff; transition: transform 0.15s ease;
}
.role-switch.is-edition .role-switch-thumb { transform: translateX(12px); }
.revoke-btn {
  padding: 0.25rem 0.6rem; border: 1px solid #fca5a5; border-radius: 6px; background-color: #fef2f2; color: #b91c1c;
  font-size: 0.8rem; font-weight: 500; cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;
}
.revoke-btn:hover:not(:disabled) { background-color: #fee2e2; border-color: #f87171; }
.revoke-btn:disabled { opacity: 0.6; cursor: not-allowed; }
</style>
