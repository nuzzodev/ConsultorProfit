<!-- app/components/articulos/stock-drawer.vue -->
<template>
  <UiDetailDrawer
    :model-value="modelValue"
    eyebrow="Detalle de artículo"
    :title="article?.co_art?.trim() || 'Artículo'"
    :subtitle="article?.art_des || ''"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header-actions>
      <button
        v-if="canEditPrice && hasPrice"
        type="button"
        class="drawer-icon-btn"
        title="Editar precio"
        aria-label="Editar precio"
        @click="goToEditPrice"
      >
        <i class="bi bi-pencil"></i>
      </button>

      <button
        v-else-if="canEditPrice && !hasPrice"
        type="button"
        class="drawer-icon-btn"
        title="Cargar nuevo precio"
        aria-label="Cargar nuevo precio"
        @click="goToCreatePrice"
      >
        <i class="bi bi-plus-lg"></i>
      </button>
    </template>

    <template #left-panel>
      <Transition name="zoom-panel">
        <div
          v-if="showImage && zoomVisible"
          class="zoom-panel"
          aria-hidden="true"
          @mouseenter="cancelCloseZoom"
          @mouseleave="scheduleCloseZoom"
        >
          <header class="zoom-panel__head">
            <span class="zoom-panel__title">
              <i class="bi bi-zoom-in"></i>
              Vista ampliada
            </span>
            <button
              type="button"
              class="zoom-panel__close"
              tabindex="-1"
              title="Cerrar vista ampliada"
              @click="closeZoom"
            >
              <i class="bi bi-x-lg"></i>
            </button>
          </header>

          <div class="zoom-panel__stage">
            <div
              ref="zoomFrameRef"
              class="zoom-panel__frame"
              @mousemove="onLensMove"
              @mouseleave="lensActive = false"
            >
              <img
                :src="imageUrl"
                :alt="article?.art_des || 'Artículo'"
                class="zoom-panel__img"
                draggable="false"
              />
              <div
                v-if="lensActive"
                class="zoom-panel__lens"
                :style="lensStyle"
                aria-hidden="true"
              />
            </div>
          </div>

          <p class="zoom-panel__hint">
            <i class="bi bi-search"></i>
            Pasá el cursor sobre la imagen para usar la lupa
          </p>
        </div>
      </Transition>
    </template>

    <div v-if="article" class="stock-detail">
      <!-- Imagen -->
      <button
        v-if="showImage"
        type="button"
        class="stock-detail__media stock-detail__media--zoomable"
        :aria-label="`Ampliar imagen de ${article.art_des}`"
        :aria-pressed="zoomPinned"
        @mouseenter="openZoom"
        @mouseleave="scheduleCloseZoom"
        @focus="openZoom"
        @blur="scheduleCloseZoom"
        @click="toggleZoomPin"
      >
        <img
          :src="imageUrl"
          :alt="article.art_des"
          class="stock-detail__img"
          @error="onImageError"
        />
        <span class="media-zoom-badge" aria-hidden="true">
          <i class="bi bi-zoom-in"></i>
          <span>{{ zoomPinned ? "Ampliando" : "Ampliar" }}</span>
        </span>
      </button>
      <div v-else class="stock-detail__media">
        <div class="stock-detail__fallback">
          <i class="bi bi-box-seam"></i>
        </div>
      </div>

      <!-- Precio principal -->
      <section v-if="canViewPrice && hasPrice" class="price-panel">
        <div class="price-panel__main">
          <span class="price-panel__label">Precio detal</span>
          <strong class="price-panel__value">
            {{ formatUSD(article.price) }}
          </strong>
        </div>
        <button
          v-if="hasPrice"
          type="button"
          class="copy-btn"
          :title="copied ? 'Copiado' : 'Copiar precio'"
          @click="copyPrice"
        >
          <i :class="copied ? 'bi bi-check2' : 'bi bi-clipboard'"></i>
          <span>{{ copied ? "Copiado" : "Copiar" }}</span>
        </button>
      </section>

      <div v-if="canViewPrice && hasPrice" class="price-secondary">
        <div class="price-secondary__item">
          <span class="price-panel__label">Mayor 1</span>
          <strong class="price-secondary__value price-secondary__value--major">
            {{
              article.majorPrice !== null && article.majorPrice !== undefined
                ? formatUSD(article.majorPrice)
                : "Sin asignar"
            }}
          </strong>
        </div>

        <div v-if="canViewCost" class="price-secondary__item">
          <span class="price-panel__label">Costo</span>
          <strong class="price-secondary__value">
            {{
              article.costo !== null && article.costo !== undefined
                ? formatUSD(article.costo)
                : "Sin costo"
            }}
          </strong>
        </div>
      </div>

      <!-- Sin registro de precio en la base local -->
      <section
        v-if="canViewPrice && !hasPrice"
        class="no-price-panel"
        aria-live="polite"
      >
        <i class="bi bi-tag-x no-price-panel__icon" aria-hidden="true"></i>

        <template v-if="canEditPrice">
          <p class="no-price-panel__message">
            Este artículo no tiene precio establecido
          </p>
          <button
            type="button"
            class="btn btn-primary"
            @click="goToCreatePrice"
          >
            <i class="bi bi-plus-circle me-1"></i>
            Cargar nuevo precio
          </button>
        </template>

        <p v-else class="no-price-panel__message">Precio no cargado</p>
      </section>

      <!-- Metadatos -->
      <div class="stock-detail__chips">
        <span v-if="article.lin_des" class="detail-chip">
          <i class="bi bi-diagram-3"></i>{{ article.lin_des }}
        </span>
        <span v-if="article.subl_des" class="detail-chip">
          <i class="bi bi-diagram-2"></i>{{ article.subl_des }}
        </span>
        <span v-if="article.cat_des" class="detail-chip">
          <i class="bi bi-tags"></i>{{ article.cat_des }}
        </span>
        <span v-if="article.des_color" class="detail-chip">
          <i class="bi bi-palette"></i>{{ article.des_color }}
        </span>
      </div>

      <!-- Stock -->
      <section class="stock-section">
        <div class="stock-section__head">
          <h3 class="stock-section__title">Stock por almacén</h3>
          <span class="stock-section__total">
            Total: <strong>{{ totalStock }}</strong>
          </span>
        </div>

        <div v-if="loadingStock" class="stock-skeleton" aria-hidden="true">
          <div v-for="row in 4" :key="row" class="stock-skeleton__row">
            <UiSkeleton width="45%" height="0.7rem" />
            <UiSkeleton width="2.5rem" height="0.7rem" />
          </div>
        </div>

        <ul v-else-if="stockConsolidado.length" class="stock-list">
          <li
            v-for="stock in stockConsolidado"
            :key="stock.des_alma"
            class="stock-list__item"
          >
            <span class="stock-list__name">{{ stock.des_alma }}</span>
            <span
              class="stock-list__value"
              :class="Number(stock.stock) > 0 ? 'is-positive' : 'is-zero'"
            >
              {{ Number(stock.stock).toLocaleString("es-VE") }}
            </span>
          </li>
        </ul>

        <div v-else class="stock-empty">
          <i class="bi bi-inbox"></i>
          <span>Sin stock registrado en ningún almacén</span>
        </div>
      </section>

      <p v-if="article.lastModAt" class="stock-detail__updated">
        <i class="bi bi-clock-history"></i>
        Actualizado {{ formatDateTimeMedium(article.lastModAt) }}
        <template v-if="article.lastModByName">
          · {{ article.lastModByName }}
        </template>
      </p>
    </div>

    <template #footer>
      <div class="d-flex gap-2">
        <template v-if="hasPrice">
          <button
            v-if="canViewPrice"
            type="button"
            class="btn btn-primary flex-grow-1"
            @click="copyPrice"
          >
            <i
              :class="copied ? 'bi bi-check2' : 'bi bi-clipboard'"
              class="me-1"
            ></i>
            {{ copied ? "Precio copiado" : "Copiar precio" }}
          </button>

          <button
            type="button"
            class="btn btn-outline-secondary"
            :disabled="!article"
            title="Copiar ficha completa del artículo"
            @click="copyArticleInfo"
          >
            <i
              :class="copiedInfo ? 'bi bi-check2' : 'bi bi-clipboard-check'"
              class="me-1"
            ></i>
            {{ copiedInfo ? "Copiado" : "Copiar ficha" }}
          </button>

          <button
            v-if="canEditPrice"
            type="button"
            class="btn btn-outline-secondary"
            @click="goToEditPrice"
          >
            Editar
          </button>
        </template>

        <template v-else>
          <button
            v-if="canEditPrice"
            type="button"
            class="btn btn-primary flex-grow-1"
            @click="goToCreatePrice"
          >
            <i class="bi bi-plus-circle me-1"></i>
            Cargar nuevo precio
          </button>

          <button
            v-else
            type="button"
            class="btn btn-outline-secondary flex-grow-1"
            disabled
          >
            <i class="bi bi-tag-x me-1"></i>
            Precio no cargado
          </button>

          <button
            type="button"
            class="btn btn-outline-secondary"
            :disabled="!article"
            title="Copiar ficha completa del artículo"
            @click="copyArticleInfo"
          >
            <i
              :class="copiedInfo ? 'bi bi-check2' : 'bi bi-clipboard-check'"
              class="me-1"
            ></i>
            {{ copiedInfo ? "Copiado" : "Copiar ficha" }}
          </button>
        </template>
      </div>
    </template>
  </UiDetailDrawer>
</template>

<script setup lang="ts">
import type { ArticuloConPrecioLocal } from "~~/shared/types/articles";
import { formatUSD, formatDateTimeMedium } from "~/utils/formatters";
import { consolidarStockPorAlmacen } from "~/utils/calculations";

interface Props {
  modelValue: boolean;
  article: ArticuloConPrecioLocal | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

const router = useRouter();
const { can } = usePermissions();
const { stockDetails, loadingStock, fetchStockByCode } = useProfitArticles();

const imageFailed = ref(false);
const copied = ref(false);
const copiedInfo = ref(false);
let copyTimer: ReturnType<typeof setTimeout> | null = null;
let copyInfoTimer: ReturnType<typeof setTimeout> | null = null;

const canViewPrice = computed(() => can("products:price"));
const canEditPrice = computed(() => can("products:price:edit"));
const canViewCost = computed(() => can("products:cost:view"));

const hasPrice = computed(() => {
  const p = props.article?.price;
  return p !== null && p !== undefined;
});

const showImage = computed(() => {
  const code = props.article?.co_art?.trim();
  return !!code && !!props.article?.imgUrl && !imageFailed.value;
});

const imageUrl = computed(() => {
  const code = props.article?.co_art?.trim();
  if (!code) return "";

  const version = props.article?.lastModAt;
  const v = version
    ? `?v=${encodeURIComponent(
        version instanceof Date ? version.getTime() : String(version),
      )}`
    : "";

  return `/api/articles/${encodeURIComponent(code)}/image${v}`;
});

const stockConsolidado = computed(() =>
  consolidarStockPorAlmacen(stockDetails.value || []),
);

const totalStock = computed(() =>
  stockConsolidado.value.reduce(
    (acc, item) => acc + Number(item.stock || 0),
    0,
  ),
);

const onImageError = () => {
  imageFailed.value = true;
};

/* ============ ZOOM / LUPA (escritorio) ============ */
const LENS_SIZE = 168;
const LENS_ZOOM = 2.4;
const ZOOM_CLOSE_DELAY = 220;

const zoomHovered = ref(false);
const zoomPinned = ref(false);
const zoomVisible = computed(() => zoomHovered.value || zoomPinned.value);

const zoomFrameRef = ref<HTMLElement | null>(null);
const lensActive = ref(false);
const lensStyle = ref<Record<string, string>>({});

let zoomCloseTimer: ReturnType<typeof setTimeout> | null = null;

const clearZoomCloseTimer = () => {
  if (zoomCloseTimer) {
    clearTimeout(zoomCloseTimer);
    zoomCloseTimer = null;
  }
};

const resetLens = () => {
  lensActive.value = false;
  lensStyle.value = {};
};

const resetZoom = () => {
  clearZoomCloseTimer();
  zoomHovered.value = false;
  zoomPinned.value = false;
  resetLens();
};

const openZoom = () => {
  clearZoomCloseTimer();
  zoomHovered.value = true;
};

const cancelCloseZoom = () => {
  clearZoomCloseTimer();
  zoomHovered.value = true;
};

const scheduleCloseZoom = () => {
  clearZoomCloseTimer();
  zoomCloseTimer = setTimeout(() => {
    zoomHovered.value = false;
    if (!zoomPinned.value) resetLens();
  }, ZOOM_CLOSE_DELAY);
};

const closeZoom = () => {
  resetZoom();
};

const toggleZoomPin = () => {
  if (zoomPinned.value) {
    resetZoom();
    return;
  }

  zoomPinned.value = true;
  clearZoomCloseTimer();
  zoomHovered.value = true;
};

const onLensMove = (event: MouseEvent) => {
  const frame = zoomFrameRef.value;
  if (!frame) return;

  const rect = frame.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
    lensActive.value = false;
    return;
  }

  // Mantener la lupa dentro de la imagen sin deformar el zoom.
  const half = LENS_SIZE / 2;
  const centerX = Math.min(
    Math.max(x, half),
    Math.max(half, rect.width - half),
  );
  const centerY = Math.min(
    Math.max(y, half),
    Math.max(half, rect.height - half),
  );

  lensActive.value = true;
  lensStyle.value = {
    left: `${centerX}px`,
    top: `${centerY}px`,
    width: `${LENS_SIZE}px`,
    height: `${LENS_SIZE}px`,
    backgroundImage: `url("${imageUrl.value}")`,
    backgroundSize: `${rect.width * LENS_ZOOM}px ${rect.height * LENS_ZOOM}px`,
    backgroundPosition: `${half - x * LENS_ZOOM}px ${half - y * LENS_ZOOM}px`,
  };
};

const writeToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
};

const copyPrice = async () => {
  if (!hasPrice.value) return;

  const value = formatUSD(props.article?.price);
  await writeToClipboard(value);

  copied.value = true;
  if (copyTimer) clearTimeout(copyTimer);
  copyTimer = setTimeout(() => {
    copied.value = false;
  }, 1800);
};

const buildArticleText = () => {
  const a = props.article;
  if (!a) return "";

  const lines: string[] = [];

  const code = a.co_art?.trim();
  if (code) lines.push(`Código: ${code}`);
  if (a.art_des) lines.push(`Nombre: ${a.art_des}`);
  if (a.lin_des) lines.push(`Línea: ${a.lin_des}`);
  if (a.subl_des) lines.push(`Sub-línea: ${a.subl_des}`);
  if (a.cat_des) lines.push(`Categoría: ${a.cat_des}`);
  if (a.des_color) lines.push(`Color: ${a.des_color}`);

  if (canViewPrice.value && hasPrice.value) {
    lines.push(`Precio detal: ${formatUSD(a.price)}`);
  }

  return lines.join("\n");
};

const copyArticleInfo = async () => {
  const text = buildArticleText();
  if (!text) return;

  await writeToClipboard(text);

  copiedInfo.value = true;
  if (copyInfoTimer) clearTimeout(copyInfoTimer);
  copyInfoTimer = setTimeout(() => {
    copiedInfo.value = false;
  }, 1800);
};

const goToEditPrice = () => {
  const code = props.article?.co_art?.trim();
  if (!code || !canEditPrice.value || !hasPrice.value) return;
  emit("update:modelValue", false);
  router.push(`/prices/${encodeURIComponent(code)}`);
};

const goToCreatePrice = () => {
  const code = props.article?.co_art?.trim();
  if (!code || !canEditPrice.value || hasPrice.value) return;
  emit("update:modelValue", false);
  router.push(`/prices/${encodeURIComponent(code)}/new`);
};

const loadStock = async () => {
  const code = props.article?.co_art?.trim();
  if (!code) return;

  imageFailed.value = false;

  try {
    await fetchStockByCode(code);
  } catch (error) {
    console.error("No se pudo cargar el stock:", error);
  }
};

watch(
  () => [props.modelValue, props.article?.co_art],
  ([isOpen]) => {
    resetZoom();
    if (isOpen) loadStock();
  },
  { immediate: true },
);

watch(
  () => props.article?.co_art,
  () => {
    copied.value = false;
    copiedInfo.value = false;
  },
);

onBeforeUnmount(() => {
  if (copyTimer) clearTimeout(copyTimer);
  if (copyInfoTimer) clearTimeout(copyInfoTimer);
  clearZoomCloseTimer();
});
</script>

<style scoped>
.drawer-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--border-radius-md);
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  transition: all var(--transition-fast);
}

.drawer-icon-btn:hover {
  background-color: var(--surface-subtle);
  border-color: var(--border-subtle);
  color: var(--text-strong);
}

/* ============ MEDIA ============ */
.stock-detail__media {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  max-height: 240px;
  padding: 0;
  border-radius: var(--border-radius-lg);
  overflow: hidden;
  background-color: var(--surface-subtle);
  border: 1px solid var(--border-subtle);
  margin-bottom: 1.1rem;
  font: inherit;
  color: inherit;
  text-align: center;
}

.stock-detail__media--zoomable {
  cursor: zoom-in;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.stock-detail__media--zoomable:hover {
  border-color: var(--c-primary);
  box-shadow: 0 0 0 3px rgba(59, 110, 92, 0.12);
}

.stock-detail__media--zoomable:focus-visible {
  outline: 2px solid var(--c-primary);
  outline-offset: 2px;
}

.stock-detail__img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 0.75rem;
  transition: transform var(--transition-base);
}

.stock-detail__media--zoomable:hover .stock-detail__img {
  transform: scale(1.04);
}

.stock-detail__fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  font-size: 2.5rem;
}

.media-zoom-badge {
  position: absolute;
  right: 0.6rem;
  bottom: 0.6rem;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.55rem;
  border-radius: var(--border-radius-full);
  background-color: rgba(0, 0, 0, 0.62);
  color: #fff;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  pointer-events: none;
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.stock-detail__media--zoomable:hover .media-zoom-badge,
.stock-detail__media--zoomable:focus-visible .media-zoom-badge {
  opacity: 1;
  transform: translateY(0);
}

/* ============ VISTA AMPLIADA + LUPA ============ */
.zoom-panel {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  width: clamp(260px, 34vw, 520px);
  max-width: 100%;
  padding: 0.9rem;
  background-color: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xl);
}

.zoom-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.zoom-panel__title {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.zoom-panel__title i {
  font-size: 0.85rem;
  color: var(--c-primary);
}

.zoom-panel__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border: none;
  border-radius: var(--border-radius-full);
  background-color: var(--surface-subtle);
  color: var(--text-muted);
  font-size: 0.7rem;
  transition: all var(--transition-fast);
}

.zoom-panel__close:hover {
  background-color: var(--border-subtle);
  color: var(--text-strong);
}

.zoom-panel__stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
  padding: 0.5rem;
  border-radius: var(--border-radius-lg);
  border: 1px solid var(--border-subtle);
  background-color: var(--surface-subtle);
}

.zoom-panel__frame {
  position: relative;
  width: fit-content;
  max-width: 100%;
  line-height: 0;
}

.zoom-panel__img {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: calc(100vh - 18rem);
  object-fit: contain;
  border-radius: var(--border-radius-md);
  user-select: none;
}

.zoom-panel__lens {
  position: absolute;
  z-index: 2;
  transform: translate(-50%, -50%);
  border-radius: 50%;
  border: 3px solid #fff;
  background-repeat: no-repeat;
  box-shadow:
    0 10px 28px rgba(0, 0, 0, 0.35),
    inset 0 0 0 1px rgba(0, 0, 0, 0.12);
  pointer-events: none;
}

.zoom-panel__hint {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0;
  font-size: 0.72rem;
  color: var(--text-muted);
}

.zoom-panel-enter-active,
.zoom-panel-leave-active {
  transition:
    opacity var(--transition-base),
    transform var(--transition-base);
}

.zoom-panel-enter-from,
.zoom-panel-leave-to {
  opacity: 0;
  transform: translateX(14px) scale(0.985);
}

/* ============ PRECIO ============ */
.price-panel {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 1rem 1.1rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  background-color: var(--surface-subtle);
}

.price-panel__label {
  display: block;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 0.2rem;
}

.price-panel__value {
  font-size: 1.85rem;
  font-weight: 600;
  line-height: 1;
  color: var(--text-strong);
  letter-spacing: -0.02em;
}

.copy-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  border: 1px solid var(--border-subtle);
  background: var(--surface-card);
  color: var(--text-base);
  border-radius: var(--border-radius-md);
  padding: 0.35rem 0.6rem;
  font-size: 0.75rem;
  font-weight: 500;
  transition: all var(--transition-fast);
}

.copy-btn:hover {
  border-color: var(--c-primary);
  color: var(--c-primary);
}

.price-secondary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin-top: 0.75rem;
}

.price-secondary__item {
  padding: 0.7rem 0.85rem;
  border-radius: var(--border-radius-md);
  background-color: var(--surface-card);
  border: 1px solid var(--border-subtle);
}

.price-secondary__value {
  font-size: 1rem;
  font-weight: 600;
  color: var(--text-strong);
}

.price-secondary__value--major {
  color: var(--c-price-major-text);
}

/* ============ SIN PRECIO ============ */
.no-price-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 1.25rem 1.1rem;
  border: 1px dashed var(--border-subtle);
  border-left: 4px solid var(--c-warning);
  border-radius: var(--border-radius-lg);
  background-color: var(--surface-subtle);
  text-align: center;
}

.no-price-panel__icon {
  font-size: 2rem;
  line-height: 1;
  color: var(--text-muted);
}

.no-price-panel__message {
  margin: 0 0 0.25rem;
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--text-strong);
}

/* ============ CHIPS ============ */
.stock-detail__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 1rem 0;
}

.detail-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.55rem;
  border-radius: var(--border-radius-full);
  border: 1px solid var(--border-subtle);
  background-color: var(--surface-card);
  color: var(--text-muted);
  font-size: 0.72rem;
  font-weight: 500;
}

.detail-chip i {
  font-size: 0.75rem;
}

/* ============ STOCK ============ */
.stock-section {
  border-top: 1px solid var(--border-subtle);
  padding-top: 0.9rem;
}

.stock-section__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.55rem;
}

.stock-section__title {
  margin: 0;
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.stock-section__total {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.stock-section__total strong {
  color: var(--text-strong);
}

.stock-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.stock-list__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--border-subtle);
  font-size: 0.84rem;
}

.stock-list__item:last-child {
  border-bottom: none;
}

.stock-list__name {
  color: var(--text-base);
}

.stock-list__value {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.stock-list__value.is-positive {
  color: var(--c-success);
}

.stock-list__value.is-zero {
  color: var(--text-muted);
}

.stock-empty {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 1rem;
  border: 1px dashed var(--border-subtle);
  border-radius: var(--border-radius-md);
  color: var(--text-muted);
  font-size: 0.82rem;
}

/* ============ SKELETON ============ */
.stock-skeleton__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.55rem 0;
  border-bottom: 1px solid var(--border-subtle);
}

.stock-detail__updated {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0.9rem 0 0;
  font-size: 0.72rem;
  color: var(--text-muted);
}
</style>
