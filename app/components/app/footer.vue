<!-- app/components/app/footer.vue -->
<template>
  <footer class="app-footer">
    <div class="app-footer__inner">
      <div class="app-footer__brand">
        <span class="app-footer__logo" aria-hidden="true">
          <i class="bi bi-search"></i>
        </span>
        <span class="app-footer__name">
          Consultor <strong>de Precios</strong>
        </span>
      </div>

      <nav class="app-footer__links" aria-label="Enlaces del pie de página">
        <NuxtLink to="/">Buscador</NuxtLink>
        <NuxtLink to="/reports">Reportes</NuxtLink>
        <NuxtLink to="/gestion">Gestión</NuxtLink>
      </nav>

      <p class="app-footer__meta">v1.0.0</p>
    </div>
  </footer>
</template>

<script setup lang="ts">
// Componente presentacional, sin lógica
</script>

<style scoped>
.app-footer {
  border-top: 1px solid var(--border-subtle);
  background-color: var(--surface-page);
}

.app-footer__inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 1.5rem;
  flex-wrap: wrap;
  width: 100%;
  max-width: var(--page-max-width);
  margin: 0 auto;
  padding: 1.15rem 1.5rem;
}

.app-footer__brand {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.app-footer__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--border-radius-sm);
  background-color: var(--c-primary);
  color: #ffffff;
  font-size: 0.7rem;
  flex-shrink: 0;
}

.app-footer__name {
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--text-strong);
  letter-spacing: -0.01em;
}

.app-footer__name strong {
  font-weight: 700;
}

.app-footer__links {
  display: inline-flex;
  align-items: center;
  gap: 1.1rem;
}

.app-footer__links a {
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--text-muted);
  transition: color var(--transition-fast);
}

.app-footer__links a:hover {
  color: var(--c-primary);
}

.app-footer__meta {
  margin: 0;
  font-size: 0.75rem;
  color: var(--text-muted);
}

@media (max-width: 991.98px) {
  .app-footer__inner {
    padding: 1rem 1rem calc(5.75rem + env(safe-area-inset-bottom, 0));
    justify-content: center;
    text-align: center;
  }

  .app-footer__links {
    order: 3;
    width: 100%;
    justify-content: center;
  }
}
</style>
