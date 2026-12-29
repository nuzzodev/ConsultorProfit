<!-- app/components/app/navbar-mobile.vue -->
<template>
  <nav class="mobile-nav d-lg-none" aria-label="Navegación móvil">
    <div class="mobile-nav__inner">
      <template v-if="isAuthenticated">
        <NuxtLink to="/" class="mobile-nav__item" exact-active-class="is-active">
          <i class="bi bi-house-door"></i>
          <span>Inicio</span>
        </NuxtLink>

        <div v-if="canViewAnalysisMenu" class="dropup mobile-nav__dropup">
          <button
            type="button"
            class="mobile-nav__item mobile-nav__item--button dropdown-toggle"
            data-bs-toggle="dropdown"
            data-bs-auto-close="outside"
            aria-expanded="false"
          >
            <i class="bi bi-graph-up-arrow"></i>
            <span>Análisis</span>
          </button>

          <ul class="dropdown-menu dropdown-menu-end shadow mb-2">
            <li v-if="can('products:price:edit')">
              <NuxtLink to="/reports" class="dropdown-item">
                <i class="bi bi-file-earmark-bar-graph"></i>
                Hub de reportes
              </NuxtLink>
            </li>
            <li v-if="can('products:price:edit')">
              <NuxtLink to="/gestion" class="dropdown-item">
                <i class="bi bi-sliders"></i>
                Hub de gestión
              </NuxtLink>
            </li>
            <li v-if="can('audit:view')">
              <NuxtLink to="/audits" class="dropdown-item">
                <i class="bi bi-shield-check"></i>
                Auditoría
              </NuxtLink>
            </li>
            <li v-if="can('users:manage')">
              <NuxtLink to="/consistency" class="dropdown-item">
                <i class="bi bi-check-all"></i>
                Consistencia
              </NuxtLink>
            </li>
          </ul>
        </div>

        <NuxtLink
          v-if="can('users:manage')"
          to="/users"
          class="mobile-nav__item"
          active-class="is-active"
        >
          <i class="bi bi-people"></i>
          <span>Usuarios</span>
        </NuxtLink>

        <NuxtLink
          to="/profile"
          class="mobile-nav__item mobile-nav__item--profile"
          active-class="is-active"
        >
          <UiUserAvatar
            :user-id="user?.id"
            :name="user?.name"
            :last-name="user?.lastName"
            :has-image="!!user?.imgUrl"
            :version="(user as any)?.updatedAt"
            size="sm"
          />
          <span>Perfil</span>
        </NuxtLink>

        <button
          type="button"
          class="mobile-nav__item mobile-nav__item--button"
          :disabled="isLoggingOut"
          @click="handleLogout"
        >
          <UiInlineLoader v-if="isLoggingOut" size="sm" />
          <i v-else class="bi bi-box-arrow-right"></i>
          <span>Salir</span>
        </button>
      </template>

      <template v-else>
        <NuxtLink to="/login" class="mobile-nav__item" active-class="is-active">
          <i class="bi bi-box-arrow-in-right"></i>
          <span>Ingresar</span>
        </NuxtLink>

        <NuxtLink
          to="/register"
          class="mobile-nav__item"
          active-class="is-active"
        >
          <i class="bi bi-person-plus"></i>
          <span>Registro</span>
        </NuxtLink>

        <button
          type="button"
          class="mobile-nav__item mobile-nav__item--button"
          @click="toggleTheme"
        >
          <i
            :class="
              theme === 'dark' ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill'
            "
          ></i>
          <span>{{ theme === "dark" ? "Claro" : "Oscuro" }}</span>
        </button>
      </template>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { showConfirmAlert, showSuccessAlert } from "~/utils/alert";

const { can } = usePermissions();
const { user, isAuthenticated, logout } = useAuth();
const { theme, toggle: toggleTheme, syncFromDom } = useTheme();

const isLoggingOut = ref(false);

const canViewAnalysisMenu = computed(
  () =>
    can("products:price:edit") ||
    can("audit:view") ||
    can("users:manage"),
);

onMounted(() => {
  syncFromDom();
});

const handleLogout = async () => {
  const confirmed = await showConfirmAlert(
    "¿Cerrar sesión?",
    "¿Estás seguro que deseas salir del sistema?",
    "Sí, salir",
    "Cancelar",
  );

  if (!confirmed) return;

  isLoggingOut.value = true;

  try {
    await logout();
    await showSuccessAlert("¡Hasta pronto!", "Has cerrado sesión correctamente");
  } catch (error) {
    console.error("Error al cerrar sesión:", error);
  } finally {
    isLoggingOut.value = false;
  }
};
</script>

<style scoped>
.mobile-nav {
  position: fixed;
  inset: auto 0 0 0;
  z-index: var(--z-sticky);
  background-color: var(--surface-card);
  border-top: 1px solid var(--border-subtle);
  padding-bottom: env(safe-area-inset-bottom, 0);
  box-shadow: 0 -6px 20px rgba(0, 0, 0, 0.08);
}

.mobile-nav__inner {
  display: flex;
  align-items: stretch;
  width: 100%;
  height: 64px;
}

.mobile-nav__item {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.18rem;
  min-width: 0;
  padding: 0.35rem 0.2rem;
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 0.66rem;
  font-weight: 500;
  text-align: center;
  text-decoration: none;
  transition: color var(--transition-fast);
}

.mobile-nav__item i {
  font-size: 1.12rem;
  line-height: 1;
}

.mobile-nav__item span {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.mobile-nav__item--button {
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.mobile-nav__item:hover,
.mobile-nav__item.is-active {
  color: var(--c-primary);
}

.mobile-nav__item.is-active::before {
  content: "";
  position: absolute;
  top: 0;
  left: 22%;
  right: 22%;
  height: 2px;
  border-radius: 0 0 var(--border-radius-full) var(--border-radius-full);
  background-color: var(--c-primary);
}

.mobile-nav__item:disabled {
  opacity: 0.6;
}

.mobile-nav__item--profile :deep(.user-avatar) {
  width: 24px;
  height: 24px;
  border-width: 1px;
}

.mobile-nav__dropup {
  flex: 1;
  display: flex;
  position: relative;
}

.mobile-nav__dropup .mobile-nav__item {
  width: 100%;
}

.dropdown-toggle::after {
  display: none;
}

.dropdown-menu {
  min-width: 220px;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  font-size: 0.86rem;
  font-weight: 500;
  padding: 0.55rem 0.65rem;
}

.dropdown-item i {
  color: var(--c-primary);
  font-size: 0.92rem;
}
</style>
