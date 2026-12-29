<!-- app/components/ui/ViewSelector.vue -->
<template>
  <div class="btn-group view-selector" role="group" :aria-label="ariaLabel">
    <button
      type="button"
      class="btn btn-sm text-uppercase fw-bold"
      :class="modelValue === 'table' ? 'btn-primary' : 'btn-outline-secondary'"
      @click="select('table')"
      :title="titles.table"
    >
      <i class="bi bi-table me-1"></i>
      <span class="d-none d-sm-inline">Tabla</span>
    </button>
    <button
      type="button"
      class="btn btn-sm text-uppercase fw-bold"
      :class="modelValue === 'cards' ? 'btn-primary' : 'btn-outline-secondary'"
      @click="select('cards')"
      :title="titles.cards"
    >
      <i class="bi bi-grid-3x3-gap me-1"></i>
      <span class="d-none d-sm-inline">Tarjetas</span>
    </button>
  </div>
</template>

<script setup lang="ts">
type ViewMode = "table" | "cards";

interface Props {
  modelValue: ViewMode;
  ariaLabel?: string;
  titles?: {
    table?: string;
    cards?: string;
  };
  storageKey?: string;
}

const props = withDefaults(defineProps<Props>(), {
  ariaLabel: "Selector de vista",
  titles: () => ({
    table: "Vista en tabla",
    cards: "Vista en tarjetas",
  }),
  storageKey: "",
});

const emit = defineEmits<{
  "update:modelValue": [value: ViewMode];
}>();

// Seleccionar y persistir
const select = (mode: ViewMode) => {
  emit("update:modelValue", mode);
  if (props.storageKey) {
    localStorage.setItem(props.storageKey, mode);
  }
};

// Restaurar preferencia al montar
onMounted(() => {
  if (props.storageKey) {
    const saved = localStorage.getItem(props.storageKey);
    if (saved === "table" || saved === "cards") {
      emit("update:modelValue", saved);
    }
  }
});
</script>
