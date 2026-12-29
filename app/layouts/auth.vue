<!-- app/layouts/auth.vue -->
<template>
  <div class="auth-wrapper">
    <!-- Toggle de tema flotante -->
    <div class="auth-theme-toggle">
      <UiThemeToggle />
    </div>

    <div class="auth-container">
      <!-- Panel Izquierdo: Logo / Branding -->
      <aside class="auth-brand">
        <div class="brand-decoration"></div>
        <div class="brand-decoration brand-decoration-2"></div>

        <div class="brand-content">
          <div class="brand-logo">
            <div class="brand-logo-icon">
              <i class="bi bi-search"></i>
            </div>
            <div>
              <h1 class="brand-name">Consultor</h1>
              <span class="brand-sub">de Precios</span>
            </div>
          </div>

          <div class="brand-message">
            <h2>Bienvenido de vuelta</h2>
            <p>
              Gestiona, analiza y optimiza los precios de tu negocio desde un
              solo lugar.
            </p>
          </div>

          <ul class="brand-features">
            <li>
              <i class="bi bi-check-circle-fill"></i>
              Gestión de precios en tiempo real
            </li>
            <li>
              <i class="bi bi-check-circle-fill"></i>
              Reportes personalizados
            </li>
            <li>
              <i class="bi bi-check-circle-fill"></i>
              Control total de tu inventario
            </li>
          </ul>
        </div>

        <div class="brand-footer">
          <small>Gestión de precios e inventario</small>
        </div>
      </aside>

      <!-- Panel Derecho: Formulario -->
      <main class="auth-form-panel">
        <Transition
          mode="out-in"
          enter-active-class="animate__animated animate__fadeInRight animate__fast"
          leave-active-class="animate__animated animate__fadeOutLeft animate__fast"
        >
          <div :key="route.fullPath" class="auth-form-wrapper">
            <slot />
          </div>
        </Transition>
      </main>
    </div>
  </div>
</template>

<script setup>
const route = useRoute();
</script>

<style scoped>
.auth-wrapper {
  min-height: 100vh;
  width: 100%;
  background: var(--c-blanco-hueso);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  font-family: var(--font-primary);
  position: relative;
  transition: background-color var(--transition-base);
}

/* Toggle flotante en la esquina */
.auth-theme-toggle {
  position: absolute;
  top: 1.25rem;
  right: 1.25rem;
  z-index: 10;
}

.auth-container {
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  width: 100%;
  max-width: 1100px;
  min-height: 640px;
  background: var(--c-blanco-puro);
  border-radius: 24px;
  overflow: hidden;
  box-shadow:
    0 20px 60px -20px rgba(0, 0, 0, 0.25),
    0 8px 24px -12px rgba(0, 0, 0, 0.12);
  transition: background-color var(--transition-base);
}

/* ---------- Panel Izquierdo ---------- */
.auth-brand {
  position: relative;
  background: linear-gradient(
    150deg,
    var(--mocha-tostado) 0%,
    var(--mocha-tostado) 55%,
    var(--siena-tostado) 100%
  );
  color: var(--c-blanco-puro);
  padding: 3rem 2.75rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  overflow: hidden;
}

/* El resto igual que antes… */
.brand-decoration {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  pointer-events: none;
}
.brand-decoration {
  width: 420px;
  height: 420px;
  top: -180px;
  right: -180px;
}
.brand-decoration-2 {
  width: 320px;
  height: 320px;
  bottom: -140px;
  left: -140px;
  background: rgba(0, 0, 0, 0.06);
}

.brand-content {
  position: relative;
  z-index: 1;
}

.brand-logo {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  margin-bottom: 3.5rem;
}

.brand-logo-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(6px);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
  border: 1px solid rgba(255, 255, 255, 0.25);
}

.brand-name {
  font-size: 1.5rem;
  font-weight: 800;
  margin: 0;
  line-height: 1;
  letter-spacing: -0.02em;
}

.brand-sub {
  font-size: 0.78rem;
  opacity: 0.9;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  font-weight: 500;
}

.brand-message h2 {
  font-size: 2rem;
  font-weight: 700;
  margin-bottom: 0.75rem;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.brand-message p {
  font-size: 0.98rem;
  opacity: 0.92;
  line-height: 1.6;
  max-width: 380px;
  margin: 0;
}

.brand-features {
  list-style: none;
  padding: 0;
  margin: 2.5rem 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.brand-features li {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  font-size: 0.92rem;
  opacity: 0.95;
}

.brand-features i {
  font-size: 1rem;
  color: var(--c-blanco-puro);
  background: rgba(255, 255, 255, 0.18);
  padding: 4px;
  border-radius: 50%;
}

.brand-footer {
  position: relative;
  z-index: 1;
}
.brand-footer small {
  opacity: 0.75;
  font-size: 0.75rem;
}

/* ---------- Panel Derecho ---------- */
.auth-form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem 2.75rem;
  background: var(--c-blanco-puro);
  overflow: hidden;
  position: relative;
  transition: background-color var(--transition-base);
}

.auth-form-wrapper {
  width: 100%;
  max-width: 380px;
}

:deep(.animate__fadeInRight),
:deep(.animate__fadeOutLeft) {
  animation-duration: 0.35s;
  animation-timing-function: ease-out;
  will-change: transform, opacity;
}

/* ---------- Responsive ---------- */
@media (max-width: 900px) {
  .auth-container {
    grid-template-columns: 1fr;
    max-width: 480px;
    min-height: auto;
  }
  .auth-brand {
    padding: 2.25rem 1.75rem 2rem;
  }
  .brand-message h2 {
    font-size: 1.6rem;
  }
  .brand-features {
    display: none;
  }
  .brand-logo {
    margin-bottom: 1.75rem;
  }
  .auth-form-panel {
    padding: 2.25rem 1.75rem;
  }
  .auth-theme-toggle {
    top: 0.75rem;
    right: 0.75rem;
  }
}

@media (max-width: 420px) {
  .auth-wrapper {
    padding: 0.75rem;
  }
  .auth-container {
    border-radius: 18px;
  }
  .auth-brand,
  .auth-form-panel {
    padding: 1.75rem 1.25rem;
  }
}
</style>
