<!-- app/components/user/modal-form.vue -->
<template>
  <Teleport to="body">
    <div
      class="modal fade"
      id="userEditModal"
      tabindex="-1"
      aria-labelledby="userEditModalLabel"
      aria-hidden="true"
    >
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content custom-modal">
          <!-- Cabecera modal delimitada -->
          <div class="modal-header custom-modal-header">
            <h5 class="modal-title fs-6 fw-bold" id="userEditModalLabel">
              <i class="bi bi-pencil-square me-2 text-primary"></i>
              Editar Usuario
            </h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
              aria-label="Cerrar"
            ></button>
          </div>

          <div class="modal-body p-4">
            <form @submit.prevent="handleSubmit" novalidate>
              <!-- Nombre -->
              <div class="mb-3">
                <label for="editName" class="form-label fw-bold text-dark">
                  Nombre
                </label>
                <input
                  type="text"
                  class="form-control custom-input"
                  id="editName"
                  v-model="formData.name"
                  :class="{ 'is-invalid': errors.name }"
                  placeholder="Ingrese nombre"
                  :disabled="loading"
                />
                <div v-if="errors.name" class="invalid-feedback fw-bold">
                  {{ errors.name }}
                </div>
              </div>

              <!-- Apellido -->
              <div class="mb-3">
                <label for="editLastName" class="form-label fw-bold text-dark">
                  Apellido
                </label>
                <input
                  type="text"
                  class="form-control custom-input"
                  id="editLastName"
                  v-model="formData.lastName"
                  :class="{ 'is-invalid': errors.lastName }"
                  placeholder="Ingrese apellido"
                  :disabled="loading"
                />
                <div v-if="errors.lastName" class="invalid-feedback fw-bold">
                  {{ errors.lastName }}
                </div>
              </div>

              <!-- Cédula -->
              <div class="mb-3">
                <label for="editIdCard" class="form-label fw-bold text-dark">
                  Cédula / Documento
                </label>
                <input
                  type="text"
                  class="form-control custom-input"
                  id="editIdCard"
                  v-model="formData.idCard"
                  :class="{ 'is-invalid': errors.idCard }"
                  placeholder="V-12345678"
                  :disabled="loading"
                />
                <div v-if="errors.idCard" class="invalid-feedback fw-bold">
                  {{ errors.idCard }}
                </div>
              </div>

              <!-- Rol -->
              <div class="mb-3">
                <label for="editRole" class="form-label fw-bold text-dark">
                  Rol de Usuario
                </label>
                <select
                  class="form-select custom-select"
                  id="editRole"
                  v-model="formData.roleId"
                  :class="{ 'is-invalid': errors.roleId }"
                  :disabled="loading"
                >
                  <option :value="undefined" disabled>Seleccione un rol</option>
                  <option v-for="role in roles" :key="role.id" :value="role.id">
                    {{ role.name.toLocaleUpperCase() }}
                  </option>
                </select>
                <div v-if="errors.roleId" class="invalid-feedback fw-bold">
                  {{ errors.roleId }}
                </div>
              </div>
            </form>
          </div>

          <!-- Pie del modal -->
          <div class="modal-footer custom-modal-footer">
            <button
              type="button"
              class="btn btn-outline-secondary fw-semibold px-3"
              @click="closeModal"
              :disabled="loading"
            >
              <i class="bi bi-x-circle me-1"></i>
              Cancelar
            </button>
            <button
              type="button"
              class="btn btn-primary fw-bold px-4"
              @click="handleSubmit"
              :disabled="loading"
            >
              <UiInlineLoader v-if="loading" class="me-2" />
              <i v-else class="bi bi-check-circle me-1"></i>
              Guardar Cambios
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import type { Role } from "~~/shared/types/role";

const { $bootstrap } = useNuxtApp();

const props = defineProps<{
  user: SafeUser | null;
}>();

const emit = defineEmits<{
  saved: [user: SafeUser];
  error: [message: string];
}>();

// Estado del formulario
const formData = reactive<UpdateUserDTO>({
  name: "",
  lastName: "",
  idCard: "",
  roleId: undefined,
});

const errors = reactive({
  name: "",
  lastName: "",
  idCard: "",
  roleId: "",
});

const loading = ref(false);
const roles = ref<Role[]>([]);

// Instancia modal segura
const getModalInstance = () => {
  if (!import.meta.client) return null;
  const modalElement = document.getElementById("userEditModal");
  if (modalElement && $bootstrap?.Modal) {
    return $bootstrap.Modal.getOrCreateInstance(modalElement);
  }
  return null;
};

// Cargar roles disponibles
const loadRoles = async () => {
  try {
    // ✅ CORREGIDO: Extraer data de la respuesta
    const response = await $fetch<{ success: boolean; data: Role[] }>(
      "/api/roles",
    );
    roles.value = response.data || [];
  } catch (error) {
    console.error("Error al cargar roles:", error);
  }
};

// Sincronizar datos del usuario prop
watch(
  () => props.user,
  (newUser) => {
    if (newUser) {
      formData.name = newUser.name;
      formData.lastName = newUser.lastName;
      formData.idCard = newUser.idCard;
      formData.roleId = newUser.roleId;
    }
  },
  { immediate: true },
);

// Limpiar mensajes de error
const clearErrors = () => {
  errors.name = "";
  errors.lastName = "";
  errors.idCard = "";
  errors.roleId = "";
};

// Validación local de campos
const validateForm = (): boolean => {
  clearErrors();
  let isValid = true;

  if (!formData.name?.trim()) {
    errors.name = "El nombre es requerido";
    isValid = false;
  }

  if (!formData.lastName?.trim()) {
    errors.lastName = "El apellido es requerido";
    isValid = false;
  }

  if (!formData.idCard?.trim()) {
    errors.idCard = "La cédula es requerida";
    isValid = false;
  }

  if (!formData.roleId) {
    errors.roleId = "Debe seleccionar un rol";
    isValid = false;
  }

  return isValid;
};

// Enviar cambios
const handleSubmit = async () => {
  if (!validateForm()) return;

  loading.value = true;

  try {
    // ✅ CORREGIDO: Extraer data de la respuesta
    const response = await $fetch<{ success: boolean; data: SafeUser }>(
      `/api/users/${props.user?.id}`,
      {
        method: "PUT",
        body: formData,
      },
    );

    emit("saved", response.data);
    closeModal();

    const swal = useSwal();
    await swal.fire({
      title: "¡Éxito!",
      text: "Usuario actualizado correctamente",
      icon: "success",
      timer: 2000,
      showConfirmButton: false,
    });
  } catch (error: any) {
    console.error("Error al actualizar:", error);

    const errorMessage =
      error.data?.message ||
      error.statusMessage ||
      error.message ||
      "No se pudo actualizar el usuario";

    emit("error", errorMessage);

    const swal = useSwal();
    await swal.fire({
      icon: "error",
      title: "No se pudo actualizar",
      text: errorMessage,
      confirmButtonText: "Entendido",
      customClass: {
        confirmButton: "btn btn-primary px-4 py-2",
      },
      buttonsStyling: false,
    });
  } finally {
    loading.value = false;
  }
};

// Abrir modal
const openModal = () => {
  const modal = getModalInstance();
  modal?.show();
};

// Cerrar modal
const closeModal = () => {
  const modal = getModalInstance();
  modal?.hide();
};

// Limpieza previa al desmontar
onBeforeUnmount(() => {
  const modal = getModalInstance();
  modal?.hide();
  modal?.dispose();
});

// Exponer métodos al padre
defineExpose({
  openModal,
  closeModal,
});

onMounted(() => {
  loadRoles();
});
</script>

<style scoped>
.custom-modal {
  border: 2px solid var(--c-gris-aluminio, #9a9a9a);
  border-radius: 0.5rem;
  background-color: var(--c-blanco-puro, #ffffff);
}

.custom-modal-header {
  background-color: var(--c-gris-humo, #e0e0e0);
  border-bottom: 2px solid var(--c-gris-aluminio, #9a9a9a);
  color: var(--c-negro-carbon, #1c1c1c);
}

.custom-modal-footer {
  background-color: var(--c-gris-humo, #e0e0e0);
  border-top: 2px solid var(--c-gris-aluminio, #9a9a9a);
}

.custom-input,
.custom-select {
  border: 1.5px solid var(--c-gris-aluminio, #9a9a9a);
  color: var(--c-negro-carbon, #1c1c1c);
  font-weight: 500;
}

.custom-input:focus,
.custom-select:focus {
  border-color: var(--c-primary, #3B6E5C);
  box-shadow: 0 0 0 0.2rem rgba(59, 110, 92, 0.2);
}

.invalid-feedback {
  color: #d32f2f;
  font-size: 0.85rem;
}
</style>
