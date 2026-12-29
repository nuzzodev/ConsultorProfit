<!-- app/components/ui/table-skeleton.vue -->
<template>
  <div class="table-skeleton" aria-hidden="true">
    <div class="table-skeleton__head">
      <UiSkeleton
        v-for="col in columns"
        :key="`h-${col}`"
        width="70%"
        height="0.6rem"
      />
    </div>

    <div
      v-for="row in rows"
      :key="`r-${row}`"
      class="table-skeleton__row"
    >
      <UiSkeleton
        v-for="col in columns"
        :key="`c-${row}-${col}`"
        :width="col === 2 ? '85%' : col === columns ? '45%' : '65%'"
        height="0.72rem"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    rows?: number;
    columns?: number;
  }>(),
  {
    rows: 9,
    columns: 6,
  },
);
</script>

<style scoped>
.table-skeleton {
  width: 100%;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  background-color: var(--surface-card);
  overflow: hidden;
}

.table-skeleton__head,
.table-skeleton__row {
  display: grid;
  grid-template-columns: repeat(v-bind(columns), minmax(0, 1fr));
  gap: 1.25rem;
  align-items: center;
  padding: 0.85rem 1rem;
}

.table-skeleton__head {
  border-bottom: 1px solid var(--border-subtle);
  background-color: var(--surface-subtle);
}

.table-skeleton__row {
  border-bottom: 1px solid var(--border-subtle);
}

.table-skeleton__row:last-child {
  border-bottom: none;
}
</style>
