<!-- app/components/ui/StatusBadge.vue -->
<template>
  <span class="badge status-badge text-capitalize" :class="variant">
    {{ label }}
  </span>
</template>

<script setup lang="ts">
interface Props {
  label: string | number;
  variant?: string;
}

withDefaults(defineProps<Props>(), {
  variant: "badge-default",
});
</script>

<style scoped>
.status-badge {
  font-weight: 600;
  font-size: 0.78rem;
  padding: 0.35em 0.65em;
  border-radius: var(--border-radius-sm);
  color: var(--c-blanco-puro);
}

/* ============ Estados semánticos ============ */
.badge-success {
  background-color: var(--c-success);
}

.badge-danger,
.badge-error {
  background-color: var(--c-error);
}

.badge-warning {
  background-color: var(--c-warning);
}

.badge-info {
  background-color: var(--c-info);
}

/* ============ Roles de usuario ============ */
.badge-admin {
  background-color: var(--c-role-admin);
}

.badge-vendedor {
  background-color: var(--c-role-vendedor);
}

.badge-consultor {
  background-color: var(--c-role-consultor);
}

.badge-gestor {
  background-color: var(--c-role-gestor);
}

/* ============ Fallback ============ */
.badge-default {
  background-color: var(--c-gris-antracita);
}
</style>
