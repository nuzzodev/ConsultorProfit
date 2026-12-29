<!-- app/components/ui/cards-skeleton.vue -->
<template>
  <div class="cards-skeleton" aria-hidden="true">
    <div v-for="card in cards" :key="card" class="cards-skeleton__card">
      <UiSkeleton width="55%" height="0.9rem" />
      <UiSkeleton width="35%" height="0.7rem" />
      <div class="cards-skeleton__badges">
        <UiSkeleton width="4.5rem" height="1.5rem" rounded />
        <UiSkeleton width="5.5rem" height="1.5rem" rounded />
        <UiSkeleton width="4rem" height="1.5rem" rounded />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    cards?: number;
  }>(),
  {
    cards: 6,
  },
);
</script>

<style scoped>
.cards-skeleton {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

.cards-skeleton__card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.1rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  background-color: var(--surface-card);
}

.cards-skeleton__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.25rem;
}
</style>
