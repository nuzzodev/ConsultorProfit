<!-- app/components/ui/DataPagination.vue -->
<template>
  <div v-if="totalPages > 1" class="d-flex justify-content-center mt-4 px-2">
    <nav :aria-label="ariaLabel">
      <ul
        class="pagination custom-pagination mb-0 flex-wrap justify-content-center"
      >
        <!-- Anterior -->
        <li class="page-item" :class="{ disabled: modelValue <= 1 }">
          <button
            class="page-link"
            @click="goTo(modelValue - 1)"
            aria-label="Anterior"
          >
            <i class="bi bi-chevron-left"></i>
          </button>
        </li>

        <!-- Páginas numéricas -->
        <li
          v-for="page in visiblePages"
          :key="page"
          class="page-item"
          :class="{ active: page === modelValue }"
        >
          <button class="page-link" @click="goTo(page)">
            {{ page }}
          </button>
        </li>

        <!-- Siguiente -->
        <li class="page-item" :class="{ disabled: modelValue >= totalPages }">
          <button
            class="page-link"
            @click="goTo(modelValue + 1)"
            aria-label="Siguiente"
          >
            <i class="bi bi-chevron-right"></i>
          </button>
        </li>
      </ul>
    </nav>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue: number;
  totalPages: number;
  ariaLabel?: string;
  maxVisible?: number;
}

const props = withDefaults(defineProps<Props>(), {
  ariaLabel: "Navegación de páginas",
  maxVisible: 5,
});

const emit = defineEmits<{
  "update:modelValue": [page: number];
}>();

const visiblePages = computed(() => {
  const total = props.totalPages;
  const current = props.modelValue;
  const max = props.maxVisible;
  const pages: number[] = [];

  let start = Math.max(1, current - Math.floor(max / 2));
  let end = Math.min(total, start + max - 1);

  if (end - start < max - 1) {
    start = Math.max(1, end - max + 1);
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return pages;
});

const goTo = (page: number) => {
  if (page < 1 || page > props.totalPages) return;
  emit("update:modelValue", page);
};
</script>

<style scoped>
.custom-pagination .page-link {
  color: var(--c-negro-carbon);
  background-color: var(--c-blanco-puro);
  border: 2px solid var(--c-gris-humo);
  font-weight: 600;
  font-size: 0.825rem;
  padding: 0.35rem 0.75rem;
  cursor: pointer;
}

.custom-pagination .page-item.active .page-link {
  background-color: var(--c-negro-carbon);
  border-color: var(--c-negro-carbon);
  color: var(--c-blanco-puro);
}

.custom-pagination .page-item.disabled .page-link {
  background-color: var(--c-blanco-hueso);
  border-color: var(--c-gris-humo);
  color: var(--c-gris-aluminio);
  cursor: default;
}

.custom-pagination .page-link:hover:not(.active):not(.disabled) {
  background-color: var(--c-gris-humo);
  color: var(--c-negro-carbon);
}
</style>
