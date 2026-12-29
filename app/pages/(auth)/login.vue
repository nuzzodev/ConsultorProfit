<template>
  <div class="login-form-container">
    <!-- Encabezado -->
    <div class="form-header mb-4">
      <h1 class="form-title">Iniciar sesión</h1>
      <p class="form-subtitle">
        Ingresa tus credenciales para acceder al sistema
      </p>
    </div>

    <form @submit.prevent="handleLogin" novalidate>
      <!-- Usuario (Cédula) - Con selector V/E -->
      <UiIdInput
        v-model="form.idCard"
        v-model:prefix="form.idCardPrefix"
        :error="errors.idCard"
        input-id="loginUser"
        label="Cédula de identidad"
        placeholder="12345678"
        autocomplete="username"
      />

      <!-- Contraseña -->
      <div class="field">
        <label for="loginPassword" class="field-label">Contraseña</label>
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
            id="loginPassword"
            placeholder="••••••••"
            autocomplete="current-password"
            required
            @blur="validateField('password')"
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

      <!-- Recordarme / Olvidé contraseña -->
      <div class="login-extras">
        <NuxtLink to="/recover" class="link-forgot">
          ¿Olvidaste tu contraseña?
        </NuxtLink>
      </div>

      <!-- Error general -->
      <transition name="fade">
        <div v-if="loginError" class="custom-alert-danger">
          <i class="bi bi-exclamation-octagon-fill"></i>
          <span>{{ loginError }}</span>
        </div>
      </transition>

      <!-- Botón de Envío -->
      <button type="submit" class="btn-login" :disabled="loading">
        <span v-if="!loading" class="d-inline-flex align-items-center gap-2">
          <i class="bi bi-box-arrow-in-right"></i>
          Ingresar al sistema
        </span>
        <span v-else class="d-inline-flex align-items-center gap-2">
          <UiInlineLoader size="md" label="Autenticando" />
          Autenticando...
        </span>
      </button>
    </form>

    <!-- Enlaces de Navegación -->
    <div class="auth-links">
      <p class="mb-0">
        <span class="text-muted">¿No tienes cuenta?</span>
        <NuxtLink to="/register" class="link-register">Regístrate</NuxtLink>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LoginDTO } from "~~/shared/types/auth";

definePageMeta({
  layout: "auth",
  middleware: "guest",
});

const { login } = useAuth();
const router = useRouter();

interface LoginForm extends LoginDTO {
  idCardPrefix: "V" | "E";
}

const form = reactive<LoginForm>({
  idCard: "",
  idCardPrefix: "V",
  password: "",
});

const errors = reactive({
  idCard: "",
  password: "",
});

const loading = ref(false);
const loginError = ref("");
const showPassword = ref(false);

const validateField = (field: "idCard" | "password") => {
  if (field === "idCard") {
    errors.idCard = "";
    if (!form.idCard.trim()) {
      errors.idCard = "La cédula es requerida";
    } else if (!/^\d{7,8}$/.test(form.idCard.trim())) {
      errors.idCard = "Formato inválido. Debe contener 7 u 8 dígitos";
    }
    return !errors.idCard;
  }

  if (field === "password") {
    errors.password = "";
    if (!form.password) {
      errors.password = "La contraseña es requerida";
    }
    return !errors.password;
  }

  return true;
};

const validateForm = (): boolean => {
  loginError.value = "";
  const isIdCardValid = validateField("idCard");
  const isPasswordValid = validateField("password");
  return isIdCardValid && isPasswordValid;
};

const handleLogin = async () => {
  if (!validateForm()) return;

  loading.value = true;

  try {
    const loginData = {
      idCard: `${form.idCardPrefix}-${form.idCard}`,
      password: form.password,
    };

    const response = await login(loginData);

    if (response.success) {
      await showSuccessAlert(
        "ACCESO AUTORIZADO",
        `Bienvenido, ${response.user?.name} ${response.user?.lastName}`,
      );

      router.push("/");
    }
  } catch (error: any) {
    loginError.value =
      error.data?.data?.message ||
      error.data?.message ||
      error.statusMessage ||
      "Error al iniciar sesión";

    console.error("Error de login:", error);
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
  font-size: 1.75rem;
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
  margin-bottom: 1.15rem;
}

.field-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--c-gris-antracita);
  letter-spacing: 0.01em;
}

/* ============================================
   INPUT GROUP (Contraseña)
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
   EXTRAS (Recordarme + Olvidé)
   ============================================ */
.login-extras {
  display: flex;
  align-items: center;
  justify-content: end;
  margin-bottom: 1.25rem;
  font-size: 0.83rem;
}

.checkbox-custom {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  user-select: none;
  color: var(--c-gris-antracita);
}

.checkbox-custom input {
  display: none;
}

.checkbox-box {
  width: 18px;
  height: 18px;
  border-radius: 5px;
  border: 1.5px solid var(--c-gris-humo);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--c-blanco-puro);
  transition: all 0.15s;
  color: transparent;
  font-size: 0.7rem;
}

.checkbox-custom input:checked + .checkbox-box {
  background: var(--c-primary);
  border-color: var(--c-primary);
  color: var(--c-blanco-puro);
}

.link-forgot {
  color: var(--c-primary);
  font-weight: 600;
  text-decoration: none;
  transition: color 0.15s;
}

.link-forgot:hover {
  color: var(--c-primary-dark);
  text-decoration: underline;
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
   BOTÓN PRINCIPAL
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
