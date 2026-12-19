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
      class="btn btn--outline btn--sm"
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
.collab-name { font-weight: 500; }
.role-switch {
  display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.6rem; border: 1px solid var(--line);
  border-radius: 999px; background: var(--white); color: var(--black); font-size: 0.8rem; font-weight: 500; cursor: pointer;
  transition: border-color 0.15s ease, color 0.15s ease;
}
.role-switch:hover { border-color: var(--black); }
.role-switch.is-edition { border-color: var(--primary); color: var(--primary); }
.role-switch-track {
  position: relative; width: 28px; height: 16px; border-radius: 999px; background: var(--track);
  transition: background-color 0.15s ease;
}
.role-switch.is-edition .role-switch-track { background: var(--primary); }
.role-switch-thumb {
  position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%;
  background: var(--white); transition: transform 0.15s ease;
}
.role-switch.is-edition .role-switch-thumb { transform: translateX(12px); }
</style>
