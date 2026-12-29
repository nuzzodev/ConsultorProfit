<!-- app/pages/users.vue -->
<template>
  <div class="users-page">
    <AppHeader eyebrow="Administración">
      <template #title>Usuarios</template>
      <template #subtitle>
        Gestioná el acceso, los roles y la información del equipo.
      </template>
    </AppHeader>

    <NuxtPage />
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: ["auth", "role"],
  requiredPermission: "users:manage", // Expulsa a vendedores y consultores a '/'
});
</script>
