<!-- app/layouts/default.vue -->
<template>
  <div class="app-shell" :class="{ 'is-sidebar-collapsed': collapsed }">
    <AppSidebar />

    <div class="app-main">
      <main class="app-content">
        <slot />
      </main>

      <AppFooter />
    </div>

    <AppNavbarMobile />
  </div>
</template>

<script setup lang="ts">
const { collapsed } = useSidebar();
</script>
