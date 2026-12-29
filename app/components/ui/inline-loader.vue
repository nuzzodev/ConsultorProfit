<!-- app/components/ui/inline-loader.vue -->
<template>
  <span
    class="inline-loader"
    :class="[`inline-loader--${size}`]"
    role="status"
    :aria-label="label"
  >
    <span class="inline-loader__dot"></span>
    <span class="inline-loader__dot"></span>
    <span class="inline-loader__dot"></span>
    <span class="visually-hidden">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: "sm" | "md";
    label?: string;
  }>(),
  {
    size: "sm",
    label: "Cargando",
  },
);
</script>

<style scoped>
.inline-loader {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  line-height: 1;
}

.inline-loader__dot {
  display: block;
  border-radius: 50%;
  background-color: currentColor;
  animation: inline-loader-bounce 1s ease-in-out infinite;
}

.inline-loader--sm .inline-loader__dot {
  width: 4px;
  height: 4px;
}

.inline-loader--md .inline-loader__dot {
  width: 6px;
  height: 6px;
}

.inline-loader__dot:nth-child(2) {
  animation-delay: 0.12s;
}

.inline-loader__dot:nth-child(3) {
  animation-delay: 0.24s;
}

@keyframes inline-loader-bounce {
  0%,
  80%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-3px);
  }
}
</style>
