<template>
  <div class="register-form-container">
    <!-- Encabezado -->
    <div class="form-header mb-4">
      <h1 class="form-title">Crear cuenta</h1>
      <p class="form-subtitle">
        Completa el formulario para registrar un nuevo usuario
      </p>
    </div>

    <form @submit.prevent="handleRegister" novalidate>
      <!-- Nombre -->
      <div class="field">
        <label for="regName" class="field-label">Nombre</label>
        <div
          class="input-group-custom"
          :class="{
            'is-invalid': errors.name,
            'is-valid': form.name && !errors.name,
          }"
        >
          <span class="input-prefix">
            <i class="bi bi-person"></i>
          </span>
          <input
            v-model="form.name"
            type="text"
            id="regName"
            placeholder="Ingresa tu nombre"
            autocomplete="given-name"
            required
          />
        </div>
        <transition name="fade">
          <small v-if="errors.name" class="field-error">
            <i class="bi bi-exclamation-circle"></i> {{ errors.name }}
          </small>
        </transition>
      </div>

      <!-- Apellido -->
      <div class="field">
        <label for="regLastName" class="field-label">Apellido</label>
        <div
          class="input-group-custom"
          :class="{
            'is-invalid': errors.lastName,
            'is-valid': form.lastName && !errors.lastName,
          }"
        >
          <span class="input-prefix">
            <i class="bi bi-person"></i>
          </span>
          <input
            v-model="form.lastName"
            type="text"
            id="regLastName"
            placeholder="Ingresa tu apellido"
            autocomplete="family-name"
            required
          />
        </div>
        <transition name="fade">
          <small v-if="errors.lastName" class="field-error">
            <i class="bi bi-exclamation-circle"></i> {{ errors.lastName }}
          </small>
        </transition>
      </div>

      <!-- ✅ Cédula con selector V/E -->
      <UiIdInput
        v-model="form.idCard"
        v-model:prefix="form.idCardPrefix"
        :error="errors.idCard"
        input-id="regIdCard"
        label="Cédula de identidad"
        placeholder="12345678"
        autocomplete="off"
      />

      <!-- Contraseña -->
      <div class="field">
        <label for="regPassword" class="field-label">Contraseña</label>
        <div
          class="input-group-custom"
          :class="{
            'is-invalid': errors.password,
            'is-valid': form.password && !errors.password,
          }"
        >
          <span class="input-prefix">
            <i class="bi bi-lock"></i>
          </span>
          <input
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            id="regPassword"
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
          <small v-if="errors.password" class="field-error">
            <i class="bi bi-exclamation-circle"></i> {{ errors.password }}
          </small>
        </transition>
      </div>

      <!-- Confirmar Contraseña -->
      <div class="field">
        <label for="regConfirm" class="field-label">Confirmar contraseña</label>
        <div
          class="input-group-custom"
          :class="{
            'is-invalid': errors.confirmPassword,
            'is-valid': form.confirmPassword && !errors.confirmPassword,
          }"
        >
          <span class="input-prefix">
            <i class="bi bi-shield-lock"></i>
          </span>
          <input
            v-model="form.confirmPassword"
            :type="showPassword ? 'text' : 'password'"
            id="regConfirm"
            placeholder="Repite tu contraseña"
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

      <!-- Error General -->
      <transition name="fade">
        <div v-if="registerError" class="custom-alert-danger">
          <i class="bi bi-exclamation-octagon-fill"></i>
          <span>{{ registerError }}</span>
        </div>
      </transition>

      <!-- Botón -->
      <button type="submit" class="btn-login" :disabled="loading">
        <span v-if="!loading" class="d-inline-flex align-items-center gap-2">
          <i class="bi bi-person-check"></i>
          Registrar usuario
        </span>
        <span v-else class="d-inline-flex align-items-center gap-2">
          <UiInlineLoader size="md" label="Registrando" />
          Registrando...
        </span>
      </button>
    </form>

    <!-- Enlace de retorno -->
    <div class="auth-links">
      <span class="text-muted">¿Ya tienes cuenta?</span>
      <NuxtLink to="/login" class="link-register">Inicia sesión</NuxtLink>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  layout: "auth",
  middleware: "guest",
});

const router = useRouter();

interface RegisterDTO {
  name: string;
  lastName: string;
  idCard: string;
  idCardPrefix: "V" | "E";
  password: string;
  confirmPassword?: string;
}

const form = reactive<RegisterDTO>({
  name: "",
  lastName: "",
  idCard: "",
  idCardPrefix: "V",
  password: "",
  confirmPassword: "",
});

const errors = reactive({
  name: "",
  lastName: "",
  idCard: "",
  password: "",
  confirmPassword: "",
});

const loading = ref(false);
const registerError = ref("");
const showPassword = ref(false);

const validateForm = (): boolean => {
  errors.name = "";
  errors.lastName = "";
  errors.idCard = "";
  errors.password = "";
  errors.confirmPassword = "";
  registerError.value = "";

  let isValid = true;

  if (!form.name.trim()) {
    errors.name = "El nombre es requerido";
    isValid = false;
  }

  if (!form.lastName.trim()) {
    errors.lastName = "El apellido es requerido";
    isValid = false;
  }

  if (!form.idCard.trim()) {
    errors.idCard = "La cédula es requerida";
    isValid = false;
  } else if (!/^\d{7,8}$/.test(form.idCard.trim())) {
    errors.idCard = "Formato inválido. Debe contener 7 u 8 dígitos";
    isValid = false;
  }

  if (!form.password) {
    errors.password = "La contraseña es requerida";
    isValid = false;
  } else if (form.password.length < 6) {
    errors.password = "Mínimo 6 caracteres";
    isValid = false;
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = "Confirme su contraseña";
    isValid = false;
  } else if (form.password !== form.confirmPassword) {
    errors.confirmPassword = "Las contraseñas no coinciden";
    isValid = false;
  }

  return isValid;
};

const handleRegister = async () => {
  if (!validateForm()) return;

  loading.value = true;

  try {
    const { confirmPassword, idCardPrefix, ...rest } = form;

    const dataToSend = {
      ...rest,
      idCard: `${idCardPrefix}-${form.idCard}`,
    };

    await $fetch("/api/auth/register", {
      method: "POST",
      body: dataToSend,
    });

    await showSuccessAlert(
      "REGISTRO EXITOSO",
      "Su cuenta ha sido creada correctamente",
    );

    router.push("/login");
  } catch (error: any) {
    registerError.value =
      error.data?.data?.message ||
      error.data?.message ||
      error.statusMessage ||
      "Error al registrar usuario";
    console.error("Error de registro:", error);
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
   ALERTA ERROR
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
   ENLACES INFERIORES
   ============================================ */
.auth-links {
  text-align: center;
  padding-top: 1.25rem;
  border-top: 1px solid var(--c-gris-humo);
  font-size: 0.85rem;
}

.auth-links .text-muted {
  color: var(--c-gris-aluminio);
}

.link-register {
  margin-left: 0.35rem;
  color: var(--c-primary);
  font-weight: 700;
  text-decoration: none;
  transition: color 0.15s;
}

.link-register:hover {
  color: var(--c-primary-dark);
  text-decoration: underline;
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
