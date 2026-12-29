<!-- app/components/app/header.vue -->
<template>
  <header class="page-header">
    <div class="page-header__inner">
      <div class="page-header__text">
        <p v-if="eyebrow" class="page-header__eyebrow">{{ eyebrow }}</p>
        <h1 class="page-header__title">
          <slot name="title">Panel de control</slot>
        </h1>
        <p v-if="$slots.subtitle" class="page-header__subtitle">
          <slot name="subtitle" />
        </p>
      </div>

      <div v-if="$slots.actions" class="page-header__actions">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    eyebrow?: string;
  }>(),
  { eyebrow: "" },
);
</script>

<style scoped>
.page-header {
  border-bottom: 1px solid var(--border-subtle);
  background-color: var(--surface-page);
}

.page-header__inner {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1.5rem;
  flex-wrap: wrap;
  width: 100%;
  max-width: var(--page-max-width);
  margin: 0 auto;
  padding: 1.6rem 1.5rem 1.15rem;
}

.page-header__eyebrow {
  margin: 0 0 0.3rem;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.page-header__title {
  margin: 0;
  font-size: clamp(1.4rem, 2.2vw, 1.75rem);
  font-weight: 600;
  letter-spacing: -0.025em;
  color: var(--text-strong);
  line-height: 1.15;
}

.page-header__title :deep(i) {
  color: var(--c-primary);
  font-size: 0.85em;
  margin-right: 0.35rem;
}

.page-header__subtitle {
  margin: 0.35rem 0 0;
  max-width: 62ch;
  font-size: 0.88rem;
  color: var(--text-muted);
  line-height: 1.45;
}

.page-header__actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

@media (max-width: 991.98px) {
  .page-header__inner {
    padding: 1.15rem 1rem 0.9rem;
  }

  .page-header__title {
    font-size: 1.3rem;
  }
}
</style>
