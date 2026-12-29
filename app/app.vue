<template>
  <div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>

<script setup lang="ts">
const { theme, syncFromDom } = useTheme();
const { user } = useAuth();
const { fontSize, scale, syncFromUser } = useFontSize();

// El atributo y el tamaño de texto se renderizan desde SSR usando la cookie,
// evitando el flash entre el HTML inicial y la hidratación.
useHead(() => ({
  htmlAttrs: {
    "data-bs-theme": theme.value,
    style: `font-size: ${scale.value}%`,
  },
}));

// La preferencia guardada en la cuenta prevalece sobre la del dispositivo.
watch(
  () => user.value?.fontSize,
  (value) => syncFromUser(value),
  { immediate: true },
);

onMounted(() => {
  syncFromDom();
});
</script>
