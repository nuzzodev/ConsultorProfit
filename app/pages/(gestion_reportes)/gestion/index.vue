<!-- app/pages/(gestion_reportes)/gestion/index.vue -->
<template>
  <div class="hub-page">
    <AppHeader eyebrow="Herramientas">
      <template #title>Gestión</template>
      <template #subtitle>
        Herramientas administrativas y de mantenimiento.
      </template>
    </AppHeader>

    <div class="page-container">
      <div class="hub-grid">
        <NuxtLink
          v-if="can('products:price:edit')"
          to="/gestion/articulos-masivo"
          class="hub-card"
        >
          <span class="hub-card__icon">
            <i class="bi bi-cloud-upload"></i>
          </span>
          <span class="hub-card__body">
            <span class="hub-card__title">Actualización masiva</span>
            <span class="hub-card__desc">
              Subí un Excel para actualizar precios en lote.
            </span>
          </span>
          <i class="bi bi-arrow-right hub-card__arrow"></i>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: ["auth", "role"],
});

const { can } = usePermissions();
</script>

<style scoped>
.hub-page {
  min-height: 100%;
}

.hub-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1rem;
}

.hub-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.15rem 1.25rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  background-color: var(--surface-card);
  color: var(--text-strong);
  text-decoration: none;
  transition:
    border-color var(--transition-fast),
    transform var(--transition-fast),
    background-color var(--transition-fast);
}

.hub-card:hover {
  border-color: var(--c-primary);
  background-color: var(--surface-card);
  color: var(--text-strong);
  transform: translateY(-2px);
}

.hub-card__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: var(--border-radius-md);
  background-color: var(--c-primary-soft);
  color: var(--c-primary);
  font-size: 1.2rem;
}

.hub-card__body {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
  flex: 1;
}

.hub-card__title {
  font-size: 0.95rem;
  font-weight: 600;
}

.hub-card__desc {
  font-size: 0.8rem;
  color: var(--text-muted);
  line-height: 1.4;
}

.hub-card__arrow {
  color: var(--text-muted);
  font-size: 0.9rem;
  transition: transform var(--transition-fast);
}

.hub-card:hover .hub-card__arrow {
  color: var(--c-primary);
  transform: translateX(3px);
}
</style>
