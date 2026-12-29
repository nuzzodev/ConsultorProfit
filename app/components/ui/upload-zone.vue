<!-- app/components/ui/UploadZone.vue -->
<template>
  <div
    class="upload-zone"
    :class="{
      'upload-zone-dragover': isDragging && !disabled,
      'upload-zone-error': !!error,
      'upload-zone-disabled': disabled,
      'upload-zone-compact': compact,
    }"
    @dragover.prevent="onDragOver"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop"
    @click="onClick"
  >
    <input
      ref="fileInput"
      type="file"
      :accept="accept"
      class="d-none"
      :disabled="disabled"
      @change="onFileSelect"
    />

    <div v-if="!modelValue" class="upload-placeholder">
      <i
        :class="[
          icon,
          iconColorClass,
          'upload-icon',
          compact ? 'fs-1' : 'display-1',
          'mb-3',
        ]"
      ></i>
      <h5 :class="['fw-bold', 'text-dark', 'mb-2', compact ? 'fs-6' : '']">
        {{ placeholderTitle }}
      </h5>
      <p class="text-muted mb-3 small">{{ placeholderSubtitle }}</p>
      <span class="badge bg-secondary">{{ maxSizeLabel }}</span>
    </div>

    <div v-else class="upload-file-preview">
      <i
        :class="[
          fileIcon,
          fileIconColorClass,
          'upload-icon',
          compact ? 'fs-2' : 'display-4',
          'mb-3',
        ]"
      ></i>
      <h6 :class="['fw-bold', 'text-dark', 'mb-1', compact ? 'small' : '']">
        {{ modelValue.name }}
      </h6>
      <p class="text-muted small mb-3">
        {{ formatFileSize(modelValue.size) }}
      </p>
      <button
        type="button"
        class="btn btn-sm btn-outline-danger"
        :disabled="disabled"
        @click.stop="clearFile"
      >
        <i class="bi bi-x-lg me-1"></i>
        Quitar archivo
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  /** v-model con el archivo seleccionado */
  modelValue: File | null;
  /** Tipos MIME aceptados, ej: "application/pdf,.pdf" */
  accept: string;
  /** Tamaño máximo en bytes. Si se omite, no se valida tamaño. */
  maxSize?: number;
  /** Deshabilitado (ej: mientras se procesa) */
  disabled?: boolean;
  /** Mensaje de error externo (opcional) */
  error?: string | null;
  /** Ícono Bootstrap (placeholder) */
  icon?: string;
  /** Color del ícono del placeholder (clase Bootstrap, ej: "text-danger") */
  iconColor?: string;
  /** Ícono Bootstrap (archivo seleccionado) */
  fileIcon?: string;
  /** Color del ícono del archivo (clase Bootstrap, ej: "text-danger") */
  fileIconColor?: string;
  /** Título del placeholder */
  placeholderTitle?: string;
  /** Subtítulo del placeholder */
  placeholderSubtitle?: string;
  /** Etiqueta del tamaño máximo (ej: "Máximo 5MB") */
  maxSizeLabel?: string;
  /** Modo compacto (menos padding, íconos más chicos) */
  compact?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  maxSize: Number.POSITIVE_INFINITY,
  disabled: false,
  error: null,
  icon: "bi bi-cloud-upload",
  iconColor: "text-primary",
  fileIcon: "bi bi-file-earmark-fill",
  fileIconColor: "text-primary",
  placeholderTitle: "Arrastra el archivo aquí",
  placeholderSubtitle: "o haz click para seleccionar",
  maxSizeLabel: "Máximo 5MB",
  compact: false,
});

const emit = defineEmits<{
  "update:modelValue": [file: File | null];
  error: [message: string];
  select: [file: File];
  clear: [];
}>();

const fileInput = ref<HTMLInputElement | null>(null);
const isDragging = ref(false);

const iconColorClass = computed(() => props.iconColor);
const fileIconColorClass = computed(() => props.fileIconColor);

const onClick = () => {
  if (props.disabled) return;
  fileInput.value?.click();
};

const onDragOver = () => {
  if (props.disabled) return;
  isDragging.value = true;
};

const onDragLeave = () => {
  isDragging.value = false;
};

const onDrop = (event: DragEvent) => {
  isDragging.value = false;
  if (props.disabled) return;
  const file = event.dataTransfer?.files?.[0];
  if (file) validateAndSet(file);
};

const onFileSelect = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) validateAndSet(file);
};

const validateAndSet = (file: File) => {
  // Validar tipo MIME
  const acceptList = props.accept.split(",").map((s) => s.trim());
  const ext = "." + (file.name.split(".").pop() || "").toLowerCase();
  const mimeOk = acceptList.some((a) => {
    if (a.startsWith(".")) return a.toLowerCase() === ext;
    return a === file.type;
  });

  if (!mimeOk) {
    const readable = acceptList
      .map((a) => (a.startsWith(".") ? a.toUpperCase() : a))
      .join(", ");
    emit("error", `El archivo debe ser de tipo: ${readable}`);
    return;
  }

  // Validar tamaño (solo si se definió un máximo)
  if (Number.isFinite(props.maxSize) && file.size > props.maxSize) {
    const mb = (props.maxSize / 1024 / 1024).toFixed(0);
    emit("error", `El archivo no debe superar ${mb} MB`);
    return;
  }

  emit("update:modelValue", file);
  emit("select", file);
};

const clearFile = () => {
  emit("update:modelValue", null);
  emit("clear");
  if (fileInput.value) fileInput.value.value = "";
};

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
};

defineExpose({
  clear: clearFile,
});
</script>

<style scoped>
.upload-zone {
  border: 3px dashed var(--c-gris-humo);
  border-radius: var(--border-radius-xl);
  padding: 3rem 1.5rem;
  text-align: center;
  cursor: pointer;
  transition: all var(--transition-base);
  background-color: var(--c-blanco-hueso);
  min-height: 250px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.upload-zone-compact {
  padding: 1.5rem 1rem;
  min-height: 140px;
  border-width: 2px;
}

.upload-zone:hover:not(.upload-zone-disabled) {
  border-color: var(--c-primary);
  background-color: var(--c-warning-soft);
}

.upload-zone-dragover {
  border-color: var(--c-primary);
  background-color: var(--c-warning-soft);
  transform: scale(1.01);
}

.upload-zone-error {
  border-color: var(--c-error);
  background-color: var(--c-error-soft);
}

.upload-zone-disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.upload-icon {
  display: block;
}

.upload-placeholder,
.upload-file-preview {
  width: 100%;
}
</style>
