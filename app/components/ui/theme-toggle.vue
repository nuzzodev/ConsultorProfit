<!-- app/components/ui/theme-toggle.vue -->
<template>
  <button
    type="button"
    class="theme-toggle"
    :class="{ 'theme-toggle--labelled': showLabel }"
    :title="theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
    :aria-label="
      theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
    "
    @click="toggle"
  >
    <i
      :class="theme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill'"
      class="theme-icon"
    ></i>
    <span v-if="showLabel" class="theme-label">
      {{ theme === "dark" ? "Modo claro" : "Modo oscuro" }}
    </span>
  </button>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    showLabel?: boolean;
  }>(),
  { showLabel: false },
);

const { theme, toggle, syncFromDom } = useTheme();

onMounted(() => {
  syncFromDom();
});
</script>

<style scoped>
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  width: 38px;
  height: 38px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--border-radius-md);
  background: transparent;
  color: var(--text-muted);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.theme-toggle--labelled {
  width: auto;
  height: 38px;
  padding: 0 0.75rem;
  justify-content: flex-start;
}

.theme-toggle:hover {
  background-color: var(--surface-subtle);
  border-color: var(--border-subtle);
  color: var(--text-strong);
}

.theme-toggle:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: 2px;
}

.theme-toggle:active {
  transform: scale(0.96);
}

.theme-icon {
  font-size: 1rem;
  transition: transform var(--transition-base);
}

.theme-toggle:hover .theme-icon {
  transform: rotate(12deg);
}

.theme-label {
  font-size: 0.82rem;
  font-weight: 500;
  white-space: nowrap;
}
</style>
