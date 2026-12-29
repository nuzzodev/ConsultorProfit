<template>
  <div class="field">
    <label :for="inputId" class="field-label">
      {{ label }}
    </label>

    <div
      class="input-group-custom"
      :class="{
        'is-invalid': error,
        'is-valid': modelValue && !error,
        'is-disabled': disabled,
      }"
    >
      <span class="input-prefix">
        <i class="bi bi-person-vcard"></i>
      </span>

      <!-- ✅ Selector V/E -->
      <select
        v-model="prefix"
        class="input-prefix-select"
        :disabled="disabled"
        @change="emitValue"
      >
        <option value="V">V-</option>
        <option value="E">E-</option>
      </select>

      <input
        :id="inputId"
        :value="modelValue"
        @input="handleInput"
        type="text"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :required="required"
        :disabled="disabled"
        maxlength="8"
        inputmode="numeric"
        pattern="[0-9]*"
      />
    </div>

    <transition name="fade">
      <small v-if="error" class="field-error">
        <i class="bi bi-exclamation-circle"></i> {{ error }}
      </small>
    </transition>
  </div>
</template>

<script setup lang="ts">
interface Props {
  modelValue: string;
  label?: string;
  placeholder?: string;
  error?: string;
  inputId?: string;
  autocomplete?: string;
  required?: boolean;
  disabled?: boolean;
  defaultPrefix?: "V" | "E";
}

const props = withDefaults(defineProps<Props>(), {
  label: "Cédula de identidad",
  placeholder: "12345678",
  inputId: "idCard",
  autocomplete: "username",
  required: true,
  disabled: false,
  defaultPrefix: "V",
});

const emit = defineEmits<{
  "update:modelValue": [value: string];
  "update:prefix": [prefix: "V" | "E"];
}>();

const prefix = ref<"V" | "E">(props.defaultPrefix);

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const numericValue = target.value.replace(/[^0-9]/g, "");
  const limitedValue = numericValue.slice(0, 8);
  emit("update:modelValue", limitedValue);
  emitValue();
};

const emitValue = () => {
  emit("update:prefix", prefix.value);
};

watch(
  () => props.defaultPrefix,
  (newVal) => {
    if (newVal) prefix.value = newVal;
  },
);

defineExpose({
  prefix,
});
</script>

<style scoped>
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

.input-group-custom.is-disabled {
  background: var(--c-gris-humo);
  cursor: not-allowed;
  opacity: 0.7;
}

.input-prefix {
  color: var(--c-gris-aluminio);
  font-size: 1.05rem;
  display: flex;
  align-items: center;
  transition: color 0.15s;
}

.input-group-custom:focus-within .input-prefix {
  color: var(--c-primary);
}

/* ✅ Selector V/E */
.input-prefix-select {
  font-weight: 800;
  color: var(--c-primary);
  font-size: 0.9rem;
  padding: 0 0.5rem;
  margin-left: 0.35rem;
  letter-spacing: 0.04em;
  border: none;
  border-right: 1.5px solid var(--c-gris-humo);
  background: transparent;
  cursor: pointer;
  height: 60%;
  outline: none;
  appearance: none;
  -webkit-appearance: none;
  -moz-appearance: none;
  text-align: center;
  font-family: inherit;
}

.input-prefix-select:disabled {
  cursor: not-allowed;
  opacity: 0.7;
}

.input-prefix-select:focus {
  color: var(--c-primary-dark);
}

.input-prefix-select option {
  color: var(--c-negro-carbon);
  background: var(--c-blanco-puro);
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
  font-weight: 500;
}

.input-group-custom input::placeholder {
  color: var(--c-gris-aluminio);
  letter-spacing: normal;
  font-weight: 400;
  opacity: 0.7;
}

.input-group-custom input:disabled {
  cursor: not-allowed;
}

.input-group-custom input::-webkit-outer-spin-button,
.input-group-custom input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.input-group-custom input[type="number"] {
  -moz-appearance: textfield;
}

.field-error {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--c-error);
  font-size: 0.78rem;
  font-weight: 500;
}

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
