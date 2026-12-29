<template>
  <div class="error-layout">
    <!-- Fondo con gradiente sutil (igual que auth) -->
    <div class="error-bg"></div>

    <!-- Contenedor centrado -->
    <div
      class="error-wrapper d-flex align-items-center justify-content-center min-vh-100"
    >
      <div class="error-card">
        <!-- Branding mini -->
        <div class="error-brand">
          <i class="bi bi-search" aria-hidden="true"></i>
          <span>Consultor de Precios</span>
        </div>

        <!-- Slot para el contenido del error -->
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup>
// Sin lógica
</script>

<style scoped>
/* ============================================
   LAYOUT BASE
   ============================================ */
.error-layout {
  position: relative;
  min-height: 100vh;
  background-color: var(--surface-page);
  overflow: hidden;
}

/* Fondo decorativo (mismo que auth) */
.error-bg {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 10% 20%, rgba(140, 120, 98, 0.14), transparent 40%),
    radial-gradient(circle at 90% 80%, rgba(59, 110, 92, 0.1), transparent 40%);
  pointer-events: none;
}

/* ============================================
   WRAPPER
   ============================================ */
.error-wrapper {
  position: relative;
  z-index: 1;
  padding: 1.5rem;
}

/* ============================================
   CARD
   ============================================ */
.error-card {
  width: 100%;
  max-width: 520px;
  background-color: var(--surface-card);
  border-radius: 1.25rem;
  padding: 2.5rem 2rem;
  box-shadow:
    0 1px 3px rgba(35, 31, 29, 0.04),
    0 20px 40px -20px rgba(35, 31, 29, 0.12);
  border: 1px solid var(--border-subtle);
  text-align: center;
  animation: fadeInUp 0.4s ease;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ============================================
   BRANDING MINI
   ============================================ */
.error-brand {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background-color: var(--surface-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 100px;
  margin-bottom: 1.75rem;
  font-size: 0.8rem;
  font-weight: 700;
  color: var(--text-strong);
  letter-spacing: 0.02em;
}

.error-brand i {
  color: var(--c-primary);
  font-size: 1rem;
}

/* ============================================
   RESPONSIVE
   ============================================ */
@media (max-width: 480px) {
  .error-card {
    padding: 2rem 1.5rem;
    border-radius: 1rem;
  }

  .error-brand {
    font-size: 0.75rem;
    padding: 0.4rem 0.85rem;
  }
}
</style>
