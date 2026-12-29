<!-- app/components/ui/skeleton.vue -->
<template>
  <span
    class="skeleton"
    :class="[`skeleton--${variant}`]"
    :style="style"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
interface Props {
  variant?: "text" | "block" | "circle";
  width?: string;
  height?: string;
  rounded?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  variant: "text",
  width: "",
  height: "",
  rounded: false,
});

const style = computed(() => {
  const base: Record<string, string> = {};

  if (props.width) base.width = props.width;
  if (props.height) base.height = props.height;
  if (props.rounded) base.borderRadius = "var(--border-radius-full)";

  return base;
});
</script>

<style scoped>
.skeleton--text {
  height: 0.8rem;
  width: 100%;
}

.skeleton--block {
  height: 5rem;
  width: 100%;
  border-radius: var(--border-radius-md);
}

.skeleton--circle {
  width: 40px;
  height: 40px;
  border-radius: var(--border-radius-full);
}
</style>
