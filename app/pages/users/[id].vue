<!-- app/pages/users/[id].vue -->
<template>
  <div class="page-container page-container--narrow">
    <!-- Volver -->
    <NuxtLink to="/users" class="back-link">
      <i class="bi bi-arrow-left"></i>
      Usuarios
    </NuxtLink>

    <!-- Cargando -->
    <div v-if="loading" class="user-detail-skeleton" aria-hidden="true">
      <div class="surface-card user-detail-skeleton__hero">
        <UiSkeleton variant="circle" width="96px" height="96px" />
        <div class="user-detail-skeleton__lines">
          <UiSkeleton width="40%" height="1.1rem" />
          <UiSkeleton width="25%" height="0.8rem" />
          <UiSkeleton width="30%" height="1.4rem" />
        </div>
      </div>
      <div class="surface-card user-detail-skeleton__grid">
        <UiSkeleton
          v-for="row in 6"
          :key="row"
          width="100%"
          height="3.2rem"
        />
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="alert alert-danger d-flex align-items-center">
      <i class="bi bi-exclamation-triangle-fill fs-4 me-3"></i>
      <div>
        <strong class="d-block">No se pudo cargar el usuario</strong>
        <p class="mb-0 small">{{ error }}</p>
      </div>
    </div>

    <!-- Detalle -->
    <template v-else-if="user">
      <div class="surface-card user-hero">
        <div class="user-hero__avatar">
          <UiUserAvatar
            :user-id="user.id"
            :name="user.name"
            :last-name="user.lastName"
            :has-image="!!user.imgUrl"
            :version="user.updatedAt"
            size="xl"
            :clickable="canManagePhoto"
            @click="openPhotoPicker"
          />
          <input
            ref="photoInput"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="d-none"
            @change="onPhotoSelected"
          />
        </div>

        <div class="user-hero__info">
          <h2 class="user-hero__name">
            {{ user.name }} {{ user.lastName }}
          </h2>
          <p class="user-hero__meta">
            C.I. {{ user.idCard }} · #{{ user.id }}
          </p>
          <div class="user-hero__badges">
            <span class="badge" :class="getRoleBadge(user.roleName)">
              {{ user.roleName }}
            </span>
            <span class="badge" :class="getActiveBadge(user.isActive)">
              {{ user.isActive ? "Activo" : "Inactivo" }}
            </span>
          </div>
        </div>

        <div v-if="canManagePhoto" class="user-hero__actions">
          <button
            type="button"
            class="btn btn-outline-secondary btn-sm"
            :disabled="uploading || deleting"
            @click="openPhotoPicker"
          >
            <UiInlineLoader v-if="uploading" size="sm" />
            <i v-else class="bi bi-camera me-1"></i>
            {{ uploading ? "Subiendo…" : "Foto" }}
          </button>
          <button
            v-if="user.imgUrl"
            type="button"
            class="btn btn-outline-danger btn-sm"
            :disabled="deleting || uploading"
            @click="confirmDeletePhoto"
          >
            <UiInlineLoader v-if="deleting" size="sm" />
            <i v-else class="bi bi-trash me-1"></i>
          </button>
        </div>
      </div>

      <!-- Datos -->
      <div class="surface-card user-section">
        <header class="user-section__head">
          <h3 class="user-section__title">Información</h3>
        </header>

        <dl class="user-data">
          <div class="user-data__row">
            <dt>ID</dt>
            <dd>#{{ user.id }}</dd>
          </div>
          <div class="user-data__row">
            <dt>Cédula</dt>
            <dd>{{ user.idCard }}</dd>
          </div>
          <div class="user-data__row">
            <dt>Nombre</dt>
            <dd>{{ user.name }}</dd>
          </div>
          <div class="user-data__row">
            <dt>Apellido</dt>
            <dd>{{ user.lastName }}</dd>
          </div>
          <div class="user-data__row">
            <dt>Rol</dt>
            <dd class="text-capitalize">{{ user.roleName }}</dd>
          </div>
          <div class="user-data__row">
            <dt>Estado</dt>
            <dd :class="user.isActive ? 'text-success' : 'text-danger'">
              {{ user.isActive ? "Activo" : "Inactivo" }}
            </dd>
          </div>
          <div class="user-data__row">
            <dt>Creado</dt>
            <dd>{{ formatDateTimeMedium(user.createdAt) }}</dd>
          </div>
          <div class="user-data__row">
            <dt>Actualizado</dt>
            <dd>{{ formatDateTimeMedium(user.updatedAt) }}</dd>
          </div>
        </dl>
      </div>

      <!-- Acciones -->
      <div class="surface-card user-section user-actions">
        <button class="btn btn-primary btn-sm" @click="editUser">
          <i class="bi bi-pencil me-1"></i>
          Editar
        </button>

        <button
          v-if="!user.isActive"
          class="btn btn-outline-secondary btn-sm"
          @click="confirmActivate"
        >
          <i class="bi bi-check-circle me-1"></i>
          Activar
        </button>

        <button
          v-else
          class="btn btn-outline-danger btn-sm"
          @click="confirmDelete"
        >
          <i class="bi bi-person-x me-1"></i>
          Desactivar
        </button>
      </div>
    </template>

    <!-- Modal de edición -->
    <UserModalForm
      v-if="user"
      ref="editModal"
      :user="user"
      @saved="handleUserSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { ROLES } from "~~/shared/types/role";
import { getRoleBadge, getActiveBadge } from "~/utils/badges";
import { formatDateTimeMedium } from "~/utils/formatters";
import { useUserImage } from "~/composables/users/useUserImage";

definePageMeta({
  middleware: "auth",
});

const route = useRoute();

const userId = route.params.id as string;

const { user, loading, error, fetchUserById, activateUser, deactivateUser } =
  useLocalUsers();

const auth = useAuth();

const editModal = ref();

// ==========================================
// FOTO DE PERFIL
// ==========================================
const { uploading, deleting, uploadUserImage, deleteUserImage } =
  useUserImage();
const photoInput = ref<HTMLInputElement | null>(null);

// Self o Admin (por nombre de rol, nunca por ID)
const canManagePhoto = computed(() => {
  const me = auth.user.value;
  if (!me) return false;
  return me.id === Number(userId) || me.role === ROLES.ADMIN;
});

const openPhotoPicker = () => {
  if (!canManagePhoto.value) return;
  photoInput.value?.click();
};

const onPhotoSelected = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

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
    await uploadUserImage(userId, file);
    await showSuccessAlert("¡Listo!", "Foto actualizada correctamente.");
    await fetchUserById(userId);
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
  const ok = await showConfirmAlert(
    "¿Quitar foto?",
    "Se eliminará la foto de perfil del usuario.",
    "Sí, quitar",
    "Cancelar",
  );
  if (!ok) return;

  try {
    await deleteUserImage(userId);
    await showSuccessAlert("¡Listo!", "Foto eliminada correctamente.");
    await fetchUserById(userId);
  } catch (err: any) {
    const message =
      err?.data?.statusMessage ||
      err?.data?.message ||
      err?.message ||
      "No se pudo eliminar la imagen.";
    await showErrorAlert("Error al eliminar", message);
  }
};

// ==========================================
// ACCIONES
// ==========================================
const editUser = () => {
  editModal.value?.openModal();
};

const handleUserSaved = async () => {
  await fetchUserById(userId);
};

const confirmActivate = async () => {
  const isConfirmed = await showConfirmAlert(
    "¿Activar usuario?",
    `Se habilitará el acceso al sistema para ${user.value?.name} ${user.value?.lastName}`,
    "Sí, activar",
    "Cancelar",
  );

  if (isConfirmed) {
    await handleActivate();
  }
};

const handleActivate = async () => {
  const success = await activateUser(userId);

  if (success) {
    await showSuccessAlert(
      "¡Activado!",
      "El usuario ha sido activado correctamente.",
    );
    await fetchUserById(userId);
  } else {
    await showErrorAlert(
      "Error al activar",
      error.value || "No se pudo activar el usuario",
    );
  }
};

const confirmDelete = async () => {
  const isConfirmed = await showConfirmAlert(
    "¿Desactivar cuenta?",
    `Se inhabilitará el acceso al sistema para ${user.value?.name} ${user.value?.lastName}`,
    "Sí, desactivar",
    "Cancelar",
  );

  if (isConfirmed) {
    await handleDelete();
  }
};

const handleDelete = async () => {
  const success = await deactivateUser(userId);

  if (success) {
    await showSuccessAlert(
      "¡Desactivado!",
      "El usuario ha sido desactivado correctamente.",
    );
    await fetchUserById(userId);
  } else {
    await showErrorAlert(
      "Acción no permitida",
      error.value || "No se pudo desactivar el usuario",
    );
  }
};

onMounted(async () => {
  await fetchUserById(userId);
});
</script>

<style scoped>
.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 1.1rem;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--text-muted);
  transition: color var(--transition-fast);
}

.back-link:hover {
  color: var(--c-primary);
}

/* ============ HERO ============ */
.user-hero {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  flex-wrap: wrap;
  padding: 1.35rem 1.5rem;
  margin-bottom: 1.15rem;
}

.user-hero__info {
  flex: 1;
  min-width: 0;
}

.user-hero__name {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  color: var(--text-strong);
}

.user-hero__meta {
  margin: 0.2rem 0 0.6rem;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.user-hero__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.user-hero__actions {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

/* ============ SECCIONES ============ */
.user-section {
  padding: 1.25rem 1.35rem;
  margin-bottom: 1.15rem;
}

.user-section__head {
  margin-bottom: 0.85rem;
}

.user-section__title {
  margin: 0;
  font-size: 0.76rem;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--text-muted);
}

/* ============ DATOS ============ */
.user-data {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem 1.5rem;
  margin: 0;
}

.user-data__row {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
  padding-bottom: 0.65rem;
  border-bottom: 1px solid var(--border-subtle);
}

.user-data__row dt {
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.user-data__row dd {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-strong);
  word-break: break-word;
}

/* ============ ACCIONES ============ */
.user-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

/* ============ SKELETON ============ */
.user-detail-skeleton {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.user-detail-skeleton__hero {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 1.35rem 1.5rem;
}

.user-detail-skeleton__lines {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  flex: 1;
}

.user-detail-skeleton__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
  padding: 1.25rem 1.35rem;
}

@media (max-width: 575.98px) {
  .user-data,
  .user-detail-skeleton__grid {
    grid-template-columns: 1fr;
  }
}
</style>
