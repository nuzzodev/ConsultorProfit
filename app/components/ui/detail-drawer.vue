<!-- app/components/ui/detail-drawer.vue -->
<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="modelValue" class="drawer-root" role="presentation">
        <div class="drawer-backdrop" @click="handleBackdrop" />

        <!-- Panel auxiliar que se ubica a la izquierda del drawer (escritorio) -->
        <div v-if="$slots['left-panel']" class="drawer-left-panel">
          <slot name="left-panel" />
        </div>

        <aside
          ref="panelRef"
          class="detail-drawer"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
        >
          <header class="drawer-header">
            <div class="min-w-0">
              <p v-if="eyebrow" class="drawer-eyebrow">{{ eyebrow }}</p>
              <h2 :id="titleId" class="drawer-title">{{ title }}</h2>
              <p v-if="subtitle" class="drawer-subtitle">{{ subtitle }}</p>
            </div>

            <div class="d-flex align-items-center gap-1 flex-shrink-0">
              <slot name="header-actions" />
              <button
                ref="closeButtonRef"
                type="button"
                class="drawer-close"
                aria-label="Cerrar detalle"
                @click="close"
              >
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </header>

          <div class="drawer-body">
            <slot />
          </div>

          <footer v-if="$slots.footer" class="drawer-footer">
            <slot name="footer" />
          </footer>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
interface Props {
  modelValue: boolean;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  closeOnBackdrop?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  title: "",
  subtitle: "",
  eyebrow: "",
  closeOnBackdrop: true,
});

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
  close: [];
}>();

const titleId = `drawer-title-${Math.random().toString(36).slice(2, 9)}`;
const panelRef = ref<HTMLElement | null>(null);
const closeButtonRef = ref<HTMLButtonElement | null>(null);

let previousOverflow = "";

const close = () => {
  emit("update:modelValue", false);
  emit("close");
};

const handleBackdrop = () => {
  if (props.closeOnBackdrop) close();
};

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape") {
    event.preventDefault();
    close();
  }
};

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!import.meta.client) return;

    if (isOpen) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", onKeydown);

      nextTick(() => {
        closeButtonRef.value?.focus();
      });
    } else {
      document.body.style.overflow = previousOverflow || "";
      document.removeEventListener("keydown", onKeydown);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  document.body.style.overflow = previousOverflow || "";
  document.removeEventListener("keydown", onKeydown);
});
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}
</style>
