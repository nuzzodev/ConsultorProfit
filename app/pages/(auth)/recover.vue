<template>
  <div class="recover-form-container">
    <!-- Encabezado -->
    <div class="form-header mb-4">
      <h1 class="form-title">Recuperar contraseña</h1>
      <p class="form-subtitle">
        Completa el formulario para restablecer tu contraseña
      </p>
    </div>

    <form @submit.prevent="handleRecover" novalidate>
      <!-- ✅ Cédula con selector V/E -->
      <UiIdInput
        v-model="form.idCard"
        v-model:prefix="form.idCardPrefix"
        :error="errors.idCard"
        input-id="recoverIdCard"
        label="Cédula de identidad"
        placeholder="12345678"
        autocomplete="off"
      />

      <!-- Código de Recuperación -->
      <div class="field">
        <label for="recoverCode" class="field-label"
          >Código de recuperación</label
        >
        <div
          class="input-group-custom"
          :class="{
            'is-invalid': errors.recoverCode,
            'is-valid': form.recoverCode && !errors.recoverCode,
          }"
        >
          <span class="input-prefix">
            <i class="bi bi-shield-lock"></i>
          </span>
          <input
            v-model="form.recoverCode"
            :type="showRecoverCode ? 'text' : 'password'"
            id="recoverCode"
            placeholder="Ingresa el código de recuperación"
            autocomplete="off"
            required
          />
          <button
            type="button"
            class="input-suffix"
            @click="showRecoverCode = !showRecoverCode"
            tabindex="-1"
            :aria-label="showRecoverCode ? 'Ocultar código' : 'Mostrar código'"
          >
            <i :class="showRecoverCode ? 'bi bi-eye-slash' : 'bi bi-eye'"></i>
          </button>
        </div>
        <transition name="fade">
          <small v-if="errors.recoverCode" class="field-error">
            <i class="bi bi-exclamation-circle"></i> {{ errors.recoverCode }}
          </small>
        </transition>
        <small class="field-hint">
          <i class="bi bi-info-circle"></i>
          Consulta con el departamento de Informática para obtener este código
        </small>
      </div>

      <!-- Nueva Contraseña -->
      <div class="field">
        <label for="newPassword" class="field-label">Nueva contraseña</label>
        <div
          class="input-group-custom"
          :class="{
            'is-invalid': errors.newPassword,
            'is-valid': form.newPassword && !errors.newPassword,
          }"
        >
          <span class="input-prefix">
            <i class="bi bi-lock"></i>
          </span>
          <input
            v-model="form.newPassword"
            :type="showPassword ? 'text' : 'password'"
            id="newPassword"
            placeholder="Mínimo 6 caracteres"
            autocomplete="new-password"
            required
          />
          <button
            type="button"
            class="input-suffix"
            @click="showPassword = !showPassword"
            tabindex="-1"
            :aria-label="
              showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
            "
          >
            <i :class="showPassword ? 'bi bi-eye-slash' : 'bi bi-eye'"></i>
          </button>
        </div>
        <transition name="fade">
          <small v-if="errors.newPassword" class="field-error">
            <i class="bi bi-exclamation-circle"></i> {{ errors.newPassword }}
          </small>
        </transition>
      </div>

      <!-- Confirmar Nueva Contraseña -->
      <div class="field">
        <label for="confirmNewPassword" class="field-label">
          Confirmar contraseña
        </label>
        <div
          class="input-group-custom"
          :class="{
            'is-invalid': errors.confirmPassword,
            'is-valid': form.confirmPassword && !errors.confirmPassword,
          }"
        >
          <span class="input-prefix">
            <i class="bi bi-shield-check"></i>
          </span>
          <input
            v-model="form.confirmPassword"
            :type="showPassword ? 'text' : 'password'"
            id="confirmNewPassword"
            placeholder="Repite la nueva contraseña"
            autocomplete="new-password"
            required
          />
        </div>
        <transition name="fade">
          <small v-if="errors.confirmPassword" class="field-error">
            <i class="bi bi-exclamation-circle"></i>
            {{ errors.confirmPassword }}
          </small>
        </transition>
      </div>

      <!-- Alerta de éxito -->
      <transition name="fade">
        <div v-if="successMessage" class="custom-alert-success">
          <i class="bi bi-check-circle-fill"></i>
          <span>{{ successMessage }}</span>
        </div>
      </transition>

      <!-- Error general -->
      <transition name="fade">
        <div v-if="recoverError" class="custom-alert-danger">
          <i class="bi bi-exclamation-octagon-fill"></i>
          <span>{{ recoverError }}</span>
        </div>
      </transition>

      <!-- Botón -->
      <button type="submit" class="btn-login" :disabled="loading">
        <span v-if="!loading" class="d-inline-flex align-items-center gap-2">
          <i class="bi bi-arrow-repeat"></i>
          Restablecer contraseña
        </span>
        <span v-else class="d-inline-flex align-items-center gap-2">
          <UiInlineLoader size="md" label="Procesando" />
          Procesando...
        </span>
      </button>
    </form>

    <!-- Enlace de retorno -->
    <div class="auth-links">
      <NuxtLink to="/login" class="link-back">
        <i class="bi bi-arrow-left"></i>
        Volver al inicio de sesión
      </NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: "auth",
  middleware: "guest",
});

const router = useRouter();

interface RecoverForm {
  idCard: string;
  idCardPrefix: "V" | "E";
  recoverCode: string;
  newPassword: string;
  confirmPassword: string;
}

const form = reactive<RecoverForm>({
  idCard: "",
  idCardPrefix: "V",
  recoverCode: "",
  newPassword: "",
  confirmPassword: "",
});

const errors = reactive({
  idCard: "",
  recoverCode: "",
  newPassword: "",
  confirmPassword: "",
});

const loading = ref(false);
const recoverError = ref("");
const successMessage = ref("");
const showPassword = ref(false);
const showRecoverCode = ref(false);

const validateForm = (): boolean => {
  errors.idCard = "";
  errors.recoverCode = "";
  errors.newPassword = "";
  errors.confirmPassword = "";
  recoverError.value = "";
  successMessage.value = "";

  let isValid = true;

  if (!form.idCard.trim()) {
    errors.idCard = "La cédula es requerida";
    isValid = false;
  } else if (!/^\d{7,8}$/.test(form.idCard.trim())) {
    errors.idCard = "Formato inválido. Debe contener 7 u 8 dígitos";
    isValid = false;
  }

  if (!form.recoverCode.trim()) {
    errors.recoverCode = "El código de recuperación es requerido";
    isValid = false;
  }

  if (!form.newPassword) {
    errors.newPassword = "La nueva contraseña es requerida";
    isValid = false;
  } else if (form.newPassword.length < 6) {
    errors.newPassword = "La contraseña debe tener mínimo 6 caracteres";
    isValid = false;
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = "Confirme la nueva contraseña";
    isValid = false;
  } else if (form.newPassword !== form.confirmPassword) {
    errors.confirmPassword = "Las contraseñas no coinciden";
    isValid = false;
  }

  return isValid;
};

const handleRecover = async () => {
  if (!validateForm()) return;

  loading.value = true;

  try {
    const response = await $fetch<{ success: boolean }>("/api/auth/recover", {
      method: "PUT",
      body: {
        idCard: `${form.idCardPrefix}-${form.idCard}`,
        recoverCode: form.recoverCode,
        newPassword: form.newPassword,
      },
    });

    if (response.success) {
      successMessage.value = "Contraseña restablecida correctamente";

      await showSuccessAlert(
        "CONTRASEÑA ACTUALIZADA",
        "Su contraseña ha sido restablecida exitosamente",
      );

      form.idCard = "";
      form.recoverCode = "";
      form.newPassword = "";
      form.confirmPassword = "";

      router.push("/login");
    }
  } catch (error: any) {
    if (error.statusCode === 401) {
      errors.recoverCode = "Código de recuperación inválido";
    } else if (error.statusCode === 404) {
      errors.idCard = "No se encontró un usuario con esta cédula";
    } else if (error.statusCode === 400) {
      recoverError.value =
        error.data?.data?.message ||
        error.data?.message ||
        error.statusMessage ||
        "Datos inválidos";
    } else {
      recoverError.value =
        error.data?.data?.message ||
        error.data?.message ||
        error.statusMessage ||
        "Error al restablecer la contraseña";
    }

    console.error("Error de recuperación:", error);
  } finally {
    loading.value = false;
  }
};
</script>

<style scoped>
/* ============================================
   ENCABEZADO
   ============================================ */
.form-header {
  margin-bottom: 1.75rem;
}

.form-title {
  font-size: 1.6rem;
  font-weight: 800;
  color: var(--c-negro-carbon);
  margin: 0 0 0.35rem;
  letter-spacing: -0.02em;
}

.form-subtitle {
  color: var(--c-gris-aluminio);
  font-size: 0.9rem;
  margin: 0;
  line-height: 1.5;
}

/* ============================================
   CAMPOS
   ============================================ */
.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.field-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--c-gris-antracita);
  letter-spacing: 0.01em;
}

.field-hint {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--c-gris-aluminio);
  font-size: 0.75rem;
  margin-top: 0.15rem;
}

/* ============================================
   INPUT GROUP
   ============================================ */
.input-group-custom {
  display: flex;
  align-items: center;
  background: var(--c-blanco-hueso);
  border: 1.5px solid var(--c-gris-humo);
  border-radius: 12px;
  padding: 0 0.85rem;
  height: 50px;
  transition: all 0.18s ease;
}

.input-group-custom:focus-within {
  border-color: var(--c-primary);
  background: var(--c-blanco-puro);
  box-shadow: 0 0 0 4px rgba(59, 110, 92, 0.12);
}

.input-group-custom.is-invalid {
  border-color: var(--c-error);
  background: var(--c-error-soft);
}

.input-group-custom.is-invalid:focus-within {
  box-shadow: 0 0 0 4px rgba(239, 68, 68, 0.12);
}

.input-group-custom.is-valid {
  border-color: var(--c-success);
}

.input-prefix,
.input-suffix {
  color: var(--c-gris-aluminio);
  font-size: 1.05rem;
  display: flex;
  align-items: center;
}

.input-group-custom:focus-within .input-prefix {
  color: var(--c-primary);
}

.input-suffix {
  background: transparent;
  border: none;
  cursor: pointer;
  padding: 0.25rem;
  border-radius: 6px;
  transition: color 0.15s;
}

.input-suffix:hover {
  color: var(--c-primary);
}

.input-group-custom input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  padding: 0 0.7rem;
  font-size: 0.95rem;
  color: var(--c-negro-carbon);
  height: 100%;
  letter-spacing: 0.02em;
}

.input-group-custom input::placeholder {
  color: var(--c-gris-aluminio);
  letter-spacing: normal;
  opacity: 0.7;
}

/* ============================================
   ERRORES
   ============================================ */
.field-error {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--c-error);
  font-size: 0.78rem;
  font-weight: 500;
}

/* ============================================
   ALERTAS
   ============================================ */
.custom-alert-danger {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.75rem 0.9rem;
  background: var(--c-error-soft);
  border: 1px solid var(--c-error-border-soft);
  border-left: 4px solid var(--c-error);
  border-radius: 10px;
  color: var(--c-error);
  font-size: 0.83rem;
  font-weight: 500;
  margin-bottom: 1rem;
}

.custom-alert-danger i {
  font-size: 1rem;
}

.custom-alert-success {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.75rem 0.9rem;
  background: var(--c-success-soft);
  border: 1px solid var(--c-success-border-soft);
  border-left: 4px solid var(--c-success);
  border-radius: 10px;
  color: var(--c-success);
  font-size: 0.83rem;
  font-weight: 500;
  margin-bottom: 1rem;
}

.custom-alert-success i {
  font-size: 1rem;
}

/* ============================================
   BOTÓN
   ============================================ */
.btn-login {
  width: 100%;
  height: 50px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(
    135deg,
    var(--c-primary),
    var(--c-primary-dark)
  );
  color: var(--c-blanco-puro);
  font-weight: 700;
  font-size: 0.95rem;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 8px 20px -8px rgba(59, 110, 92, 0.6);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.5rem;
  margin-top: 0.5rem;
}

.btn-login:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 12px 26px -8px rgba(59, 110, 92, 0.75);
}

.btn-login:active:not(:disabled) {
  transform: translateY(0);
}

.btn-login:disabled {
  opacity: 0.75;
  cursor: not-allowed;
}

/* ============================================
   ENLACE INFERIOR
   ============================================ */
.auth-links {
  text-align: center;
  padding-top: 1.25rem;
  border-top: 1px solid var(--c-gris-humo);
  font-size: 0.85rem;
}

.link-back {
  color: var(--c-gris-antracita);
  font-weight: 600;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  transition: color 0.15s;
}

.link-back:hover {
  color: var(--c-primary);
}

.link-back i {
  font-size: 0.9rem;
}

/* ============================================
   TRANSICIONES
   ============================================ */
.fade-enter-active,
.fade-leave-active {
  transition:
    opacity 0.2s,
    transform 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
</style>
