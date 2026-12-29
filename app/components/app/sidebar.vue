<!-- app/components/app/sidebar.vue -->
<template>
  <aside
    class="app-sidebar d-none d-lg-flex"
    :class="{ 'is-collapsed': collapsed }"
  >
    <!-- Plegar / desplegar -->
    <button
      type="button"
      class="sidebar-collapse"
      :title="collapsed ? 'Expandir menú' : 'Plegar menú'"
      :aria-label="collapsed ? 'Expandir menú' : 'Plegar menú'"
      :aria-expanded="!collapsed"
      @click="toggleSidebar"
    >
      <i
        :class="collapsed ? 'bi bi-chevron-right' : 'bi bi-chevron-left'"
        aria-hidden="true"
      ></i>
    </button>

    <!-- Marca -->
    <div class="sidebar-brand">
      <NuxtLink
        to="/"
        class="sidebar-brand__link"
        title="Consultor de Precios"
      >
        <span class="sidebar-brand__logo" aria-hidden="true">
          <i class="bi bi-search"></i>
        </span>
        <span class="sidebar-brand__name">
          Consultor <strong>de Precios</strong>
        </span>
      </NuxtLink>
    </div>

    <!-- Navegación -->
    <nav class="sidebar-nav" aria-label="Navegación principal">
      <p class="sidebar-section">Menú</p>

      <NuxtLink
        to="/"
        class="sidebar-link"
        exact-active-class="is-active"
        title="Buscador"
        aria-label="Buscador"
      >
        <i class="bi bi-search" aria-hidden="true"></i>
        <span>Buscador</span>
      </NuxtLink>

      <template v-if="canViewReports">
        <NuxtLink
          to="/reports"
          class="sidebar-link"
          active-class="is-active"
          title="Reportes"
          aria-label="Reportes"
        >
          <i class="bi bi-file-earmark-bar-graph" aria-hidden="true"></i>
          <span>Reportes</span>
        </NuxtLink>
      </template>

      <template v-if="canViewGestion">
        <NuxtLink
          to="/gestion"
          class="sidebar-link"
          active-class="is-active"
          title="Gestión"
          aria-label="Gestión"
        >
          <i class="bi bi-sliders" aria-hidden="true"></i>
          <span>Gestión</span>
        </NuxtLink>
      </template>

      <template v-if="canManageUsers">
        <p class="sidebar-section mt-3">Administración</p>

        <NuxtLink
          to="/users"
          class="sidebar-link"
          active-class="is-active"
          title="Usuarios"
          aria-label="Usuarios"
        >
          <i class="bi bi-people" aria-hidden="true"></i>
          <span>Usuarios</span>
        </NuxtLink>
      </template>

      <template v-if="canViewAudit">
        <NuxtLink
          to="/audits"
          class="sidebar-link"
          active-class="is-active"
          title="Auditoría"
          aria-label="Auditoría"
        >
          <i class="bi bi-shield-check" aria-hidden="true"></i>
          <span>Auditoría</span>
        </NuxtLink>
      </template>

      <template v-if="canManageUsers">
        <NuxtLink
          to="/consistency"
          class="sidebar-link"
          active-class="is-active"
          title="Consistencia"
          aria-label="Consistencia"
        >
          <i class="bi bi-check-all" aria-hidden="true"></i>
          <span>Consistencia</span>
        </NuxtLink>
      </template>
    </nav>

    <!-- Pie: usuario + acciones -->
    <div class="sidebar-footer">
      <NuxtLink
        to="/profile"
        class="sidebar-user"
        active-class="is-active"
        title="Mi perfil"
        aria-label="Mi perfil"
      >
        <UiUserAvatar
          :user-id="user?.id"
          :name="user?.name"
          :last-name="user?.lastName"
          :has-image="!!user?.imgUrl"
          :version="(user as any)?.updatedAt"
          size="sm"
        />
        <span class="sidebar-user__meta">
          <span class="sidebar-user__name">
            {{ user?.name }} {{ user?.lastName }}
          </span>
          <span class="sidebar-user__role">{{ roleLabel }}</span>
        </span>
        <i
          class="bi bi-chevron-right sidebar-user__chevron"
          aria-hidden="true"
        ></i>
      </NuxtLink>

      <div class="sidebar-actions">
        <UiThemeToggle :show-label="!collapsed" />
        <button
          type="button"
          class="sidebar-logout"
          :disabled="isLoggingOut"
          :title="collapsed ? 'Cerrar sesión' : undefined"
          :aria-label="isLoggingOut ? 'Saliendo' : 'Cerrar sesión'"
          @click="handleLogout"
        >
          <UiInlineLoader v-if="isLoggingOut" size="sm" />
          <i v-else class="bi bi-box-arrow-right" aria-hidden="true"></i>
          <span>{{ isLoggingOut ? "Saliendo…" : "Cerrar sesión" }}</span>
        </button>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { showConfirmAlert, showSuccessAlert } from "~/utils/alert";

const { can } = usePermissions();
const { user, logout } = useAuth();
const { collapsed, toggle: toggleSidebar } = useSidebar();

const isLoggingOut = ref(false);

const canViewReports = computed(() => can("products:price:edit"));
const canViewGestion = computed(() => can("products:price:edit"));
const canManageUsers = computed(() => can("users:manage"));
const canViewAudit = computed(() => can("audit:view"));

const roleLabel = computed(() => {
  const role = user.value?.role || "";
  return role ? role.charAt(0).toUpperCase() + role.slice(1) : "";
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
.app-sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: var(--z-fixed);
  width: var(--sidebar-live-width, var(--sidebar-width));
  flex-direction: column;
  background-color: var(--surface-card);
  border-right: 1px solid var(--border-subtle);
  padding: 1.1rem 0.85rem 0.85rem;
  transition:
    width var(--transition-base),
    padding var(--transition-base);
}

/* ============ PLEGAR / DESPLEGAR ============ */
.sidebar-collapse {
  position: absolute;
  top: 1.15rem;
  right: -0.8rem;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-full);
  background-color: var(--surface-card);
  color: var(--text-muted);
  font-size: 0.72rem;
  box-shadow: var(--shadow-sm);
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-fast);
}

.sidebar-collapse:hover {
  color: var(--c-primary);
  border-color: var(--c-primary);
}

.sidebar-collapse:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: 2px;
}

.sidebar-collapse:active {
  transform: scale(0.94);
}

/* ============ MODO PLEGADO (solo iconos) ============ */
.app-sidebar.is-collapsed {
  padding-left: 0.45rem;
  padding-right: 0.45rem;
}

.is-collapsed .sidebar-brand {
  padding: 0.25rem 0 1.15rem;
  display: flex;
  justify-content: center;
}

.is-collapsed .sidebar-brand__link {
  justify-content: center;
}

.is-collapsed .sidebar-brand__name,
.is-collapsed .sidebar-section,
.is-collapsed .sidebar-link span,
.is-collapsed .sidebar-user__meta,
.is-collapsed .sidebar-user__chevron,
.is-collapsed .sidebar-logout span {
  display: none;
}

.is-collapsed .sidebar-nav {
  width: 100%;
  padding: 0;
}

.is-collapsed .sidebar-link {
  justify-content: center;
  gap: 0;
  padding-left: 0;
  padding-right: 0;
}

.is-collapsed .sidebar-link i {
  width: auto;
  font-size: 1.12rem;
}

.is-collapsed .sidebar-user {
  justify-content: center;
  padding: 0.5rem 0;
}

.is-collapsed .sidebar-actions {
  align-items: center;
}

.is-collapsed .sidebar-logout {
  width: 38px;
  padding: 0;
  justify-content: center;
}

/* ============ MARCA ============ */
.sidebar-brand {
  padding: 0.25rem 0.45rem 1.15rem;
}

.sidebar-brand__link {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  color: var(--text-strong);
  text-decoration: none;
}

.sidebar-brand__link:hover {
  color: var(--text-strong);
}

.sidebar-brand__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--border-radius-md);
  background-color: var(--c-primary);
  color: #ffffff;
  font-size: 1rem;
  flex-shrink: 0;
}

.sidebar-brand__name {
  font-size: 1.02rem;
  font-weight: 500;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.sidebar-brand__name strong {
  font-weight: 700;
}

/* ============ NAVEGACIÓN ============ */
.sidebar-nav {
  flex: 1;
  overflow-y: auto;
  padding: 0 0.15rem;
  scrollbar-width: none;
}

.sidebar-nav::-webkit-scrollbar {
  display: none;
}

.sidebar-section {
  margin: 0.4rem 0.65rem 0.45rem;
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.13em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.sidebar-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.6rem 0.7rem;
  margin-bottom: 0.15rem;
  border-radius: var(--border-radius-md);
  color: var(--text-base);
  font-size: 0.9rem;
  font-weight: 500;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.sidebar-link i {
  font-size: 1.02rem;
  width: 1.2rem;
  text-align: center;
  color: var(--text-muted);
  transition: color var(--transition-fast);
}

.sidebar-link:hover {
  background-color: var(--surface-subtle);
  color: var(--text-strong);
}

.sidebar-link:hover i {
  color: var(--text-strong);
}

.sidebar-link.is-active {
  background-color: var(--surface-subtle);
  color: var(--c-primary);
  font-weight: 600;
}

.sidebar-link.is-active i {
  color: var(--c-primary);
}

.sidebar-link.is-active::before {
  content: "";
  position: absolute;
  left: -0.15rem;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 18px;
  border-radius: var(--border-radius-full);
  background-color: var(--c-primary);
}

/* ============ PIE ============ */
.sidebar-footer {
  border-top: 1px solid var(--border-subtle);
  padding-top: 0.75rem;
  margin-top: 0.5rem;
}

.sidebar-user {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.5rem 0.55rem;
  border-radius: var(--border-radius-md);
  color: var(--text-strong);
  text-decoration: none;
  transition: background-color var(--transition-fast);
}

.sidebar-user:hover,
.sidebar-user.is-active {
  background-color: var(--surface-subtle);
  color: var(--text-strong);
}

.sidebar-user__meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
  flex: 1;
}

.sidebar-user__name {
  font-size: 0.82rem;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.25;
}

.sidebar-user__role {
  font-size: 0.68rem;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.sidebar-user__chevron {
  font-size: 0.7rem;
  color: var(--text-muted);
}

.sidebar-actions {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  margin-top: 0.35rem;
}

.sidebar-logout {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  width: 100%;
  height: 38px;
  padding: 0 0.75rem;
  border: 1px solid transparent;
  border-radius: var(--border-radius-md);
  background: transparent;
  color: var(--text-muted);
  font-size: 0.82rem;
  font-weight: 500;
  text-align: left;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}

.sidebar-logout i {
  font-size: 1rem;
}

.sidebar-logout:hover:not(:disabled) {
  background-color: var(--surface-subtle);
  border-color: var(--border-subtle);
  color: var(--c-error);
}

.sidebar-logout:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
