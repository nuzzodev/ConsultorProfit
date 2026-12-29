<!-- app/pages/profile.vue -->
<template>
  <div class="profile-page">
    <AppHeader eyebrow="Cuenta">
      <template #title>Mi perfil</template>
      <template #subtitle>
        Tus datos de acceso y la información asociada a tu cuenta.
      </template>
    </AppHeader>

    <div class="page-container page-container--narrow">
      <div v-if="!user" class="empty-state">
        <i class="bi bi-person-x empty-state__icon"></i>
        <p class="empty-state__title">No hay sesión activa</p>
        <p class="text-subtle small mb-3">
          Iniciá sesión para ver la información de tu perfil.
        </p>
        <NuxtLink to="/login" class="btn btn-primary btn-sm">
          Ir al inicio de sesión
        </NuxtLink>
      </div>

      <div v-else class="profile-grid">
        <!-- Tarjeta de identidad -->
        <aside class="profile-card">
          <div class="profile-card__avatar">
            <UiUserAvatar
              :user-id="user.id"
              :name="user.name"
              :last-name="user.lastName"
              :has-image="hasPhoto"
              :version="avatarVersion"
              size="xl"
              clickable
              @click="openPhotoPicker"
            />
            <button
              v-if="uploading"
              type="button"
              class="profile-card__avatar-loader"
              disabled
            >
              <UiInlineLoader size="md" />
            </button>
            <button
              v-else
              type="button"
              class="profile-card__avatar-edit"
              title="Cambiar foto de perfil"
              aria-label="Cambiar foto de perfil"
              @click="openPhotoPicker"
            >
              <i class="bi bi-camera"></i>
            </button>
            <input
              ref="photoInput"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              class="d-none"
              @change="onPhotoSelected"
            />
          </div>

          <h2 class="profile-card__name">
            {{ user.name }} {{ user.lastName }}
          </h2>
          <p class="profile-card__id">C.I. {{ user.idCard }}</p>

          <div class="profile-card__badges">
            <span class="badge" :class="getRoleBadge(user.role)">
              {{ roleLabel }}
            </span>
            <span class="badge" :class="getActiveBadge(user.isActive)">
              {{ user.isActive ? "Activo" : "Inactivo" }}
            </span>
          </div>

          <div class="profile-card__actions">
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm"
              :disabled="uploading || deleting"
              @click="openPhotoPicker"
            >
              <UiInlineLoader v-if="uploading" size="sm" />
              <i v-else class="bi bi-upload me-1"></i>
              {{ uploading ? "Subiendo…" : "Cambiar foto" }}
            </button>

            <button
              v-if="hasPhoto"
              type="button"
              class="btn btn-outline-danger btn-sm"
              :disabled="deleting || uploading"
              @click="confirmDeletePhoto"
            >
              <UiInlineLoader v-if="deleting" size="sm" />
              <i v-else class="bi bi-trash me-1"></i>
              {{ deleting ? "Quitando…" : "Quitar" }}
            </button>
          </div>

          <button
            type="button"
            class="profile-card__logout"
            :disabled="isLoggingOut"
            @click="handleLogout"
          >
            <UiInlineLoader v-if="isLoggingOut" size="sm" />
            <i v-else class="bi bi-box-arrow-right"></i>
            <span>{{ isLoggingOut ? "Saliendo…" : "Cerrar sesión" }}</span>
          </button>
        </aside>

        <!-- Información -->
        <section class="profile-main">
          <div class="surface-card profile-section">
            <header class="profile-section__head">
              <h3 class="profile-section__title">Datos personales</h3>
            </header>

            <dl class="profile-data">
              <div class="profile-data__row">
                <dt>ID de usuario</dt>
                <dd>#{{ user.id }}</dd>
              </div>
              <div class="profile-data__row">
                <dt>Nombre</dt>
                <dd>{{ user.name }}</dd>
              </div>
              <div class="profile-data__row">
                <dt>Apellido</dt>
                <dd>{{ user.lastName }}</dd>
              </div>
              <div class="profile-data__row">
                <dt>Cédula</dt>
                <dd>{{ user.idCard }}</dd>
              </div>
              <div class="profile-data__row">
                <dt>Rol</dt>
                <dd>{{ roleLabel }}</dd>
              </div>
              <div class="profile-data__row">
                <dt>Estado</dt>
                <dd :class="user.isActive ? 'text-success' : 'text-danger'">
                  {{ user.isActive ? "Activo" : "Inactivo" }}
                </dd>
              </div>
            </dl>
          </div>

          <div class="surface-card profile-section">
            <header class="profile-section__head">
              <h3 class="profile-section__title">Accesos de tu rol</h3>
              <span class="profile-section__hint">
                {{ permissions.length }} permisos
              </span>
            </header>

            <div v-if="permissions.length" class="permission-list">
              <span
                v-for="permission in permissions"
                :key="permission.key"
                class="permission-chip"
              >
                <i :class="permission.icon"></i>
                {{ permission.label }}
              </span>
            </div>
            <p v-else class="text-subtle small mb-0">
              Tu rol no tiene permisos adicionales configurados.
            </p>
          </div>

          <div class="surface-card profile-section">
            <header class="profile-section__head">
              <h3 class="profile-section__title">Apariencia</h3>
            </header>
            <div class="profile-appearance">
              <UiThemeToggle show-label />
              <span class="profile-appearance__hint">
                Cambiá entre modo claro y oscuro. La preferencia se guarda en
                este dispositivo.
              </span>
            </div>

            <div class="profile-font-size">
              <div class="profile-font-size__head">
                <span class="profile-font-size__label">Tamaño de texto</span>
                <span v-if="savedFontSize" class="profile-font-size__saved">
                  <i class="bi bi-check2"></i>
                  Guardado
                </span>
              </div>

              <div
                class="font-size-options"
                role="group"
                aria-label="Tamaño de texto"
              >
                <button
                  v-for="option in fontSizeOptions"
                  :key="option.value"
                  type="button"
                  class="font-size-option"
                  :class="{ 'is-active': fontSize === option.value }"
                  :aria-pressed="fontSize === option.value"
                  :disabled="savingFontSize"
                  @click="selectFontSize(option.value)"
                >
                  <span
                    class="font-size-option__sample"
                    :class="`font-size-option__sample--${option.value}`"
                    aria-hidden="true"
                  >
                    Aa
                  </span>
                  <span class="font-size-option__text">
                    <strong>{{ option.label }}</strong>
                    <small>{{ option.description }}</small>
                  </span>
                  <i
                    v-if="fontSize === option.value"
                    class="bi bi-check-circle-fill font-size-option__check"
                    aria-hidden="true"
                  ></i>
                </button>
              </div>

              <p class="profile-font-size__hint">
                Se aplica en todo el sistema y se guarda en tu cuenta.
              </p>
            </div>
          </div>

          <div class="surface-card profile-section profile-section--muted">
            <header class="profile-section__head">
              <h3 class="profile-section__title">Seguridad</h3>
            </header>
            <p class="profile-security">
              <i class="bi bi-shield-lock"></i>
              <span>
                Tu contraseña y tus permisos son administrados por el equipo de
                sistemas. Si necesitás un cambio, contactá a un administrador.
              </span>
            </p>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  getRolePermissions,
  type Permission,
} from "~~/shared/utils/permissions";
import { getRoleBadge, getActiveBadge } from "~/utils/badges";
import { useUserImage } from "~/composables/users/useUserImage";
import type { FontSize } from "~~/shared/utils/fontSize";

definePageMeta({
  middleware: "auth",
});

const { user, logout } = useAuth();
const { uploading, deleting, uploadUserImage, deleteUserImage } = useUserImage();
const {
  fontSize,
  options: fontSizeOptions,
  apply: applyFontSize,
} = useFontSize();

const photoInput = ref<HTMLInputElement | null>(null);
const avatarVersion = ref<number | null>(null);
const hasPhoto = ref(!!user.value?.imgUrl);
const isLoggingOut = ref(false);
const savingFontSize = ref(false);
const savedFontSize = ref(false);
let savedFontSizeTimer: ReturnType<typeof setTimeout> | null = null;

const selectFontSize = async (value: FontSize) => {
  if (savingFontSize.value || value === fontSize.value) return;

  const previous = fontSize.value;
  applyFontSize(value);
  savingFontSize.value = true;

  try {
    await $fetch("/api/users/me/preferences", {
      method: "PUT",
      body: { fontSize: value },
    });

    savedFontSize.value = true;
    if (savedFontSizeTimer) clearTimeout(savedFontSizeTimer);
    savedFontSizeTimer = setTimeout(() => {
      savedFontSize.value = false;
    }, 2400);
  } catch (err: any) {
    applyFontSize(previous);
    await showErrorAlert(
      "No se pudo guardar",
      err?.data?.statusMessage ||
        err?.data?.message ||
        err?.message ||
        "No se pudo guardar el tamaño de texto. Intentá nuevamente.",
    );
  } finally {
    savingFontSize.value = false;
  }
};

onBeforeUnmount(() => {
  if (savedFontSizeTimer) clearTimeout(savedFontSizeTimer);
});

const roleLabel = computed(() => {
  const role = user.value?.role || "";
  return role ? role.charAt(0).toUpperCase() + role.slice(1) : "—";
});

const PERMISSION_META: Record<Permission, { label: string; icon: string }> = {
  "users:manage": {
    label: "Gestionar usuarios",
    icon: "bi bi-people",
  },
  "audit:view": {
    label: "Ver auditoría",
    icon: "bi bi-shield-check",
  },
  "dashboard:view": {
    label: "Ver panel",
    icon: "bi bi-grid-1x2",
  },
  "products:view": {
    label: "Ver productos",
    icon: "bi bi-box-seam",
  },
  "products:price": {
    label: "Ver precio detal",
    icon: "bi bi-tag",
  },
  "products:major:view": {
    label: "Ver precio mayor",
    icon: "bi bi-cash-stack",
  },
  "products:price:edit": {
    label: "Editar precios",
    icon: "bi bi-pencil-square",
  },
  "products:cost:view": {
    label: "Ver costos",
    icon: "bi bi-tags",
  },
  "products:export": {
    label: "Exportar artículos",
    icon: "bi bi-file-earmark-arrow-down",
  },
  "reports:sales:view": {
    label: "Reportes de ventas",
    icon: "bi bi-graph-up",
  },
  "consistency:manage": {
    label: "Verificar consistencia",
    icon: "bi bi-arrow-repeat",
  },
};

const permissions = computed(() => {
  const list = getRolePermissions(user.value?.role);

  return list.map((key) => ({
    key,
    ...(PERMISSION_META[key] || { label: key, icon: "bi bi-check2" }),
  }));
});

const openPhotoPicker = () => {
  if (uploading.value || deleting.value) return;
  photoInput.value?.click();
};

const refreshAvatar = async (imgUrl?: string | null) => {
  avatarVersion.value = Date.now();
  hasPhoto.value = true;

  if (user.value) {
    user.value = { ...user.value, imgUrl: imgUrl || user.value.imgUrl || "profile" };
  }
};

const onPhotoSelected = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file || !user.value) return;

  input.value = "";

  const MAX = 5 * 1024 * 1024;
  if (file.size > MAX) {
    await showErrorAlert("Archivo muy grande", "El máximo permitido es 5 MB.");
    return;
  }

  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    await showErrorAlert("Formato no permitido", "Usá JPG, PNG o WEBP.");
    return;
  }

  try {
    const imgUrl = await uploadUserImage(user.value.id, file);
    await refreshAvatar(imgUrl);
    await showSuccessAlert("¡Listo!", "Foto de perfil actualizada.");
  } catch (err: any) {
    const message =
      err?.data?.statusMessage ||
      err?.data?.message ||
      err?.message ||
      "No se pudo subir la imagen.";
    await showErrorAlert("Error al subir", message);
  }
};

const confirmDeletePhoto = async () => {
  if (!user.value) return;

  const ok = await showConfirmAlert(
    "¿Quitar foto?",
    "Se eliminará tu foto de perfil.",
    "Sí, quitar",
    "Cancelar",
  );
  if (!ok) return;

  try {
    await deleteUserImage(user.value.id);
    avatarVersion.value = Date.now();
    hasPhoto.value = false;
    user.value = { ...user.value, imgUrl: null };
    await showSuccessAlert("¡Listo!", "Foto eliminada correctamente.");
  } catch (err: any) {
    const message =
      err?.data?.statusMessage ||
      err?.data?.message ||
      err?.message ||
      "No se pudo eliminar la imagen.";
    await showErrorAlert("Error al eliminar", message);
  }
};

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

onMounted(() => {
  // `imgUrl` viene en el usuario autenticado; evita pedir una imagen inexistente.
  hasPhoto.value = !!user.value?.imgUrl;
});
</script>

<style scoped>
.profile-page {
  min-height: 100%;
}

.profile-grid {
  display: grid;
  grid-template-columns: minmax(0, 320px) minmax(0, 1fr);
  gap: 1.25rem;
  align-items: start;
}

/* ============ TARJETA DE IDENTIDAD ============ */
.profile-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.75rem 1.25rem 1.25rem;
  background-color: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  text-align: center;
}

.profile-card__avatar {
  position: relative;
  margin-bottom: 1rem;
}

.profile-card__avatar-edit,
.profile-card__avatar-loader {
  position: absolute;
  right: -2px;
  bottom: -2px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 2px solid var(--surface-card);
  border-radius: 50%;
  background-color: var(--c-primary);
  color: #fff;
  font-size: 0.85rem;
  transition: transform var(--transition-fast);
}

.profile-card__avatar-edit:hover {
  transform: scale(1.08);
  background-color: var(--c-primary-dark);
}

.profile-card__avatar-loader {
  background-color: var(--surface-subtle);
  color: var(--text-strong);
}

.profile-card__name {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-strong);
}

.profile-card__id {
  margin: 0.15rem 0 0.75rem;
  font-size: 0.82rem;
  color: var(--text-muted);
}

.profile-card__badges {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.35rem;
  margin-bottom: 1.1rem;
}

.profile-card__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.45rem;
  width: 100%;
  padding-top: 1rem;
  border-top: 1px solid var(--border-subtle);
}

.profile-card__logout {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  width: 100%;
  margin-top: 0.85rem;
  padding: 0.5rem 0.75rem;
  border: 1px solid transparent;
  border-radius: var(--border-radius-md);
  background: transparent;
  color: var(--text-muted);
  font-size: 0.82rem;
  font-weight: 500;
  transition: all var(--transition-fast);
}

.profile-card__logout:hover:not(:disabled) {
  border-color: var(--border-subtle);
  background-color: var(--surface-subtle);
  color: var(--c-error);
}

/* ============ SECCIONES ============ */
.profile-main {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  min-width: 0;
}

.profile-section {
  padding: 1.25rem 1.35rem;
}

.profile-section--muted {
  background-color: var(--surface-subtle);
}

.profile-section__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.9rem;
}

.profile-section__title {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.profile-section__hint {
  font-size: 0.72rem;
  color: var(--text-muted);
}

/* ============ DATOS ============ */
.profile-data {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem 1.5rem;
  margin: 0;
}

.profile-data__row {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
  padding-bottom: 0.65rem;
  border-bottom: 1px solid var(--border-subtle);
}

.profile-data__row dt {
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.profile-data__row dd {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--text-strong);
  word-break: break-word;
}

/* ============ PERMISOS ============ */
.permission-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.permission-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.65rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-full);
  background-color: var(--surface-subtle);
  color: var(--text-base);
  font-size: 0.76rem;
  font-weight: 500;
}

.permission-chip i {
  font-size: 0.78rem;
  color: var(--c-primary);
}

.profile-security {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  margin: 0;
  font-size: 0.84rem;
  line-height: 1.5;
  color: var(--text-muted);
}

.profile-appearance {
  display: flex;
  align-items: center;
  gap: 0.85rem;
  flex-wrap: wrap;
}

.profile-appearance :deep(.theme-toggle) {
  border-color: var(--border-subtle);
  background-color: var(--surface-subtle);
}

.profile-appearance__hint {
  flex: 1;
  min-width: 180px;
  font-size: 0.82rem;
  color: var(--text-muted);
}

/* ============ TAMAÑO DE TEXTO ============ */
.profile-font-size {
  margin-top: 1.1rem;
  padding-top: 1.1rem;
  border-top: 1px solid var(--border-subtle);
}

.profile-font-size__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.7rem;
}

.profile-font-size__label {
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.profile-font-size__saved {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.72rem;
  font-weight: 500;
  color: var(--c-success);
}

.font-size-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
}

.font-size-option {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.45rem;
  padding: 0.7rem 0.75rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-md);
  background-color: var(--surface-card);
  color: var(--text-base);
  text-align: left;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.font-size-option:hover:not(:disabled) {
  border-color: var(--border-strong);
}

.font-size-option.is-active {
  border-color: var(--c-primary);
  background-color: var(--c-primary-soft);
}

.font-size-option:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.font-size-option:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: 2px;
}

.font-size-option__sample {
  font-weight: 600;
  line-height: 1;
  color: var(--text-strong);
}

.font-size-option__sample--compact {
  font-size: 0.85rem;
}

.font-size-option__sample--base {
  font-size: 1.05rem;
}

.font-size-option__sample--large {
  font-size: 1.3rem;
}

.font-size-option__text {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.font-size-option__text strong {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-strong);
}

.font-size-option__text small {
  font-size: 0.66rem;
  line-height: 1.3;
  color: var(--text-muted);
}

.font-size-option__check {
  position: absolute;
  top: 0.55rem;
  right: 0.55rem;
  font-size: 0.8rem;
  color: var(--c-primary);
}

.profile-font-size__hint {
  margin: 0.6rem 0 0;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.profile-security i {
  color: var(--text-muted);
  font-size: 1rem;
  margin-top: 0.1rem;
}

@media (max-width: 991.98px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }

  .profile-card {
    padding: 1.35rem 1rem 1rem;
  }
}

@media (max-width: 575.98px) {
  .profile-data {
    grid-template-columns: 1fr;
  }

  .font-size-options {
    grid-template-columns: 1fr;
  }
}
</style>
