<template>
  <NuxtLayout name="error">
    <div class="error-content">
      <!-- Icono grande -->
      <div class="error-icon-wrapper">
        <i :class="errorIcon" class="error-icon"></i>
      </div>

      <!-- Código HTTP -->
      <div class="error-code">{{ statusCode }}</div>

      <!-- Título -->
      <h1 class="error-title">{{ errorTitle }}</h1>

      <!-- Descripción -->
      <p class="error-description">{{ errorMessage }}</p>

      <!-- Acciones -->
      <div class="error-actions">
        <button
          v-if="showLoginButton"
          @click="handleLogin"
          class="btn-error btn-error-primary"
        >
          <i class="bi bi-box-arrow-in-right"></i>
          Iniciar sesión
        </button>

        <button
          @click="handleGoHome"
          class="btn-error"
          :class="showLoginButton ? 'btn-error-secondary' : 'btn-error-primary'"
        >
          <i class="bi bi-house-door"></i>
          Ir al inicio
        </button>

        <button
          v-if="showBackButton"
          @click="handleGoBack"
          class="btn-error btn-error-secondary"
        >
          <i class="bi bi-arrow-left"></i>
          Volver atrás
        </button>
      </div>

      <!-- Detalle técnico (solo en desarrollo) -->
      <div v-if="isDev && error?.stack" class="error-debug">
        <details>
          <summary>
            <i class="bi bi-code-slash"></i>
            Detalles técnicos
          </summary>
          <pre>{{ error.stack }}</pre>
        </details>
      </div>
    </div>
  </NuxtLayout>
</template>

<script setup lang="ts">
import type { NuxtError } from "#app";

interface Props {
  error: NuxtError;
}

const props = defineProps<Props>();

const isDev = import.meta.dev;
const router = useRouter();

// ============================================
// ESTADO DERIVADO DEL ERROR
// ============================================
const statusCode = computed(() => props.error?.statusCode || 500);

const errorIcon = computed(() => {
  switch (statusCode.value) {
    case 401:
      return "bi bi-shield-lock-fill";
    case 403:
      return "bi bi-shield-exclamation";
    case 404:
      return "bi bi-compass";
    case 500:
      return "bi bi-exclamation-triangle-fill";
    default:
      return "bi bi-exclamation-octagon-fill";
  }
});

const errorTitle = computed(() => {
  switch (statusCode.value) {
    case 401:
      return "Sesión requerida";
    case 403:
      return "Acceso denegado";
    case 404:
      return "Página no encontrada";
    case 500:
      return "Error del servidor";
    default:
      return "Algo salió mal";
  }
});

const errorMessage = computed(() => {
  const customMessage =
    props.error?.data?.message ||
    props.error?.statusMessage ||
    props.error?.message;

  if (
    customMessage &&
    typeof customMessage === "string" &&
    customMessage.trim()
  ) {
    return customMessage;
  }

  switch (statusCode.value) {
    case 401:
      return "Tu sesión ha expirado o no tienes permisos para acceder a esta sección. Por favor, inicia sesión nuevamente.";
    case 403:
      return "No tienes los permisos necesarios para acceder a esta sección. Contacta al administrador si crees que es un error.";
    case 404:
      return "La página que buscas no existe o fue movida a otra ubicación.";
    case 500:
      return "Hubo un problema en el servidor. Nuestro equipo ha sido notificado. Intenta de nuevo en unos momentos.";
    default:
      return "Ocurrió un error inesperado. Por favor, intenta de nuevo.";
  }
});

// ============================================
// VISIBILIDAD DE BOTONES
// ============================================
const showLoginButton = computed(() => {
  return statusCode.value === 401 || statusCode.value === 403;
});

const showBackButton = computed(() => {
  // No mostrar "Volver atrás" en 401 (no tiene sentido, la sesión expiró)
  return statusCode.value !== 401;
});

// ============================================
// ACCIONES
// ============================================
const handleGoHome = () => {
  clearError({ redirect: "/" });
};

const handleGoBack = () => {
  clearError();
  setTimeout(() => {
    router.back();
  }, 100);
};

const handleLogin = () => {
  clearError({ redirect: "/login" });
};
</script>

<style scoped>
/* ============================================
   CONTENIDO
   ============================================ */
.error-content {
  text-align: center;
}

/* ============================================
   ICONO
   ============================================ */
.error-icon-wrapper {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 90px;
  height: 90px;
  border-radius: 50%;
  background: linear-gradient(
    135deg,
    var(--verde-salvia-margen),
    var(--mocha-tostado)
  );
  margin-bottom: 1.5rem;
  box-shadow: 0 10px 24px -10px rgba(59, 110, 92, 0.45);
  animation: pulseIcon 2.5s ease-in-out infinite;
}

@keyframes pulseIcon {
  0%,
  100% {
    box-shadow: 0 10px 24px -10px rgba(59, 110, 92, 0.45);
  }
  50% {
    box-shadow: 0 14px 32px -8px rgba(59, 110, 92, 0.65);
  }
}

.error-icon {
  font-size: 2.6rem;
  color: #ffffff;
}

/* ============================================
   CÓDIGO HTTP
   ============================================ */
.error-code {
  font-size: 4.5rem;
  font-weight: 900;
  letter-spacing: -0.04em;
  line-height: 1;
  background: linear-gradient(
    135deg,
    var(--mocha-tostado),
    var(--siena-tostado)
  );
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 0.5rem;
}

/* ============================================
   TÍTULO Y DESCRIPCIÓN
   ============================================ */
.error-title {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--text-strong);
  margin: 0 0 0.75rem;
  letter-spacing: -0.02em;
}

.error-description {
  font-size: 0.95rem;
  color: var(--text-muted);
  line-height: 1.6;
  margin: 0 0 2rem;
}

/* ============================================
   ACCIONES
   ============================================ */
.error-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
}

.btn-error {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: 46px;
  padding: 0 1.5rem;
  border-radius: 12px;
  font-weight: 700;
  font-size: 0.9rem;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: all 0.2s ease;
  border: none;
  text-decoration: none;
}

.btn-error i {
  font-size: 1rem;
}

/* Botón primario */
.btn-error-primary {
  background: linear-gradient(
    135deg,
    var(--verde-salvia-margen),
    var(--c-primary-dark)
  );
  color: #ffffff;
  box-shadow: 0 8px 20px -8px rgba(59, 110, 92, 0.45);
}

.btn-error-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 12px 26px -8px rgba(59, 110, 92, 0.6);
}

.btn-error-primary:active {
  transform: translateY(0);
}

/* Botón secundario (neutro cálido) */
.btn-error-secondary {
  background-color: var(--surface-subtle);
  color: var(--text-base);
  border: 1.5px solid var(--border-subtle);
}

.btn-error-secondary:hover {
  background-color: var(--crema-piedra);
  color: var(--text-strong);
  border-color: var(--border-strong);
}

/* ============================================
   DEBUG (solo dev)
   ============================================ */
.error-debug {
  margin-top: 2.5rem;
  text-align: left;
}

.error-debug details {
  background-color: var(--surface-subtle);
  border: 1px solid var(--border-subtle);
  border-radius: 10px;
  padding: 0.75rem 1rem;
  font-size: 0.8rem;
}

.error-debug summary {
  cursor: pointer;
  font-weight: 700;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  user-select: none;
}

.error-debug summary:hover {
  color: var(--c-primary);
}

.error-debug pre {
  margin: 0.75rem 0 0;
  padding: 0.75rem;
  background-color: var(--carbon-calido);
  color: var(--crema-piedra);
  border-radius: 6px;
  overflow-x: auto;
  font-size: 0.7rem;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

/* ============================================
   RESPONSIVE
   ============================================ */
@media (max-width: 480px) {
  .error-icon-wrapper {
    width: 75px;
    height: 75px;
  }

  .error-icon {
    font-size: 2.2rem;
  }

  .error-code {
    font-size: 3.5rem;
  }

  .error-title {
    font-size: 1.25rem;
  }

  .error-description {
    font-size: 0.9rem;
  }

  .error-actions {
    flex-direction: column;
    width: 100%;
  }

  .btn-error {
    width: 100%;
  }
}
</style>
