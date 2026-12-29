<!-- app/components/ui/ArticleImage.vue -->
<template>
  <div
    class="article-image"
    :class="[
      `article-image--${size}`,
      { 'article-image--clickable': clickable },
    ]"
    @click="clickable && $emit('click')"
  >
    <img
      v-if="showImage"
      :src="imageUrl"
      :alt="altText"
      class="article-image__img"
      @error="onImageError"
    />

    <i v-else class="bi bi-box-seam article-image__icon"></i>
  </div>
</template>

<script setup lang="ts">
interface Props {
  associationId: string | null | undefined;
  /**
   * Si es false, NO intenta cargar la imagen (evita 404).
   * Pasalo desde el padre usando `!!article.imgUrl` cuando lo tengas.
   * Default: true (comportamiento optimista para usos genéricos).
   */
  hasImage?: boolean;
  /** Bumpea la URL para forzar recarga cuando se reemplaza la imagen */
  version?: string | number | Date | null;
  /** Tamaño visual */
  size?: "sm" | "md" | "lg" | "xl";
  /** Muestra cursor pointer y emite click */
  clickable?: boolean;
  /** Texto alt (si no se pasa, usa associationId) */
  alt?: string;
}

const props = withDefaults(defineProps<Props>(), {
  hasImage: true,
  version: null,
  size: "md",
  clickable: false,
  alt: "",
});

defineEmits<{ click: [] }>();

const imageFailed = ref(false);

const showImage = computed(() => {
  return !!props.associationId && props.hasImage && !imageFailed.value;
});

const imageUrl = computed(() => {
  if (!props.associationId) return "";
  const v = props.version
    ? `?v=${encodeURIComponent(props.version instanceof Date ? props.version.getTime() : String(props.version))}`
    : "";
  return `/api/articles/${encodeURIComponent(props.associationId)}/image${v}`;
});

const altText = computed(() => {
  return props.alt || props.associationId || "Artículo";
});

watch(
  () => props.version,
  () => {
    imageFailed.value = false;
  },
);

watch(
  () => props.hasImage,
  () => {
    imageFailed.value = false;
  },
);

const onImageError = () => {
  imageFailed.value = true;
};
</script>

<style scoped>
.article-image {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-md);
  overflow: hidden;
  background-color: var(--c-blanco-hueso);
  color: var(--c-gris-aluminio);
  flex-shrink: 0;
  border: 1px solid var(--c-gris-humo);
}

.article-image--clickable {
  cursor: pointer;
  transition: transform var(--transition-fast, 0.15s ease);
}
.article-image--clickable:hover {
  transform: scale(1.03);
}

/* Tamaños */
.article-image--sm {
  width: 48px;
  height: 48px;
  font-size: 1.25rem;
}
.article-image--md {
  width: 80px;
  height: 80px;
  font-size: 2rem;
}
.article-image--lg {
  width: 140px;
  height: 140px;
  font-size: 3rem;
}
.article-image--xl {
  width: 200px;
  height: 200px;
  font-size: 4rem;
}

.article-image__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.article-image__icon {
  line-height: 1;
}
</style>
