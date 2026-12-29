<!-- app/components/ui/UserAvatar.vue -->
<template>
  <div
    class="user-avatar"
    :class="[`user-avatar--${size}`, { 'user-avatar--clickable': clickable }]"
    @click="clickable && $emit('click')"
  >
    <img
      v-if="showImage"
      :src="imageUrl"
      :alt="altText"
      class="user-avatar__img"
      @error="onImageError"
    />

    <span v-else class="user-avatar__initials">
      {{ initials }}
    </span>
  </div>
</template>

<script setup lang="ts">
interface Props {
  userId: number | null | undefined;
  name?: string | null;
  lastName?: string | null;
  /** Bumpea la URL para forzar recarga cuando se reemplaza la imagen */
  version?: string | number | Date | null;
  /**
   * Indica si el usuario tiene imagen. Si es `false` se muestran las
   * iniciales sin disparar un 404. Si es `null` se intenta cargar igual.
   */
  hasImage?: boolean | null;
  /** Tamaño visual */
  size?: "sm" | "md" | "lg" | "xl";
  /** Muestra cursor pointer y emite click */
  clickable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  name: "",
  lastName: "",
  version: null,
  hasImage: null,
  size: "md",
  clickable: false,
});

defineEmits<{ click: [] }>();

// Controla si la imagen falló (404, error de red, etc.)
const imageFailed = ref(false);

const showImage = computed(() => {
  if (!props.userId || imageFailed.value) return false;
  if (props.hasImage === false) return false;
  return true;
});

const imageUrl = computed(() => {
  if (!props.userId) return "";
  const v = props.version
    ? `?v=${encodeURIComponent(props.version instanceof Date ? props.version.getTime() : String(props.version))}`
    : "";
  return `/api/users/${props.userId}/image${v}`;
});

const initials = computed(() => {
  const n = (props.name || "").trim();
  const l = (props.lastName || "").trim();
  const first = n.charAt(0).toUpperCase();
  const second = l.charAt(0).toUpperCase();
  const result = `${first}${second}`.trim();
  return result || "?";
});

const altText = computed(() => {
  const full = `${props.name || ""} ${props.lastName || ""}`.trim();
  return full || "Usuario";
});

// Cuando la versión cambia (se reemplaza la imagen), reintentamos
watch(
  () => props.version,
  () => {
    imageFailed.value = false;
  },
);

watch(
  () => props.hasImage,
  (value) => {
    if (value) imageFailed.value = false;
  },
);

const onImageError = () => {
  imageFailed.value = true;
};
</script>

<style scoped>
.user-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  overflow: hidden;
  background-color: var(--c-primary-soft);
  color: var(--c-primary-dark);
  font-weight: 700;
  user-select: none;
  flex-shrink: 0;
  border: 2px solid var(--c-gris-humo);
}

.user-avatar--clickable {
  cursor: pointer;
  transition: transform var(--transition-fast, 0.15s ease);
}
.user-avatar--clickable:hover {
  transform: scale(1.05);
}

/* Tamaños */
.user-avatar--sm {
  width: 32px;
  height: 32px;
  font-size: 0.75rem;
}
.user-avatar--md {
  width: 48px;
  height: 48px;
  font-size: 1rem;
}
.user-avatar--lg {
  width: 80px;
  height: 80px;
  font-size: 1.5rem;
}
.user-avatar--xl {
  width: 120px;
  height: 120px;
  font-size: 2.5rem;
}

.user-avatar__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.user-avatar__initials {
  line-height: 1;
}
</style>
