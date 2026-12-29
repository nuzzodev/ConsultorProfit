<!-- app/components/articulos/StockModal.vue -->
<template>
  <Teleport to="body">
    <div
      class="modal fade"
      id="stockModal"
      tabindex="-1"
      aria-labelledby="stockModalLabel"
      aria-hidden="true"
    >
      <div
        class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable"
      >
        <div class="modal-content custom-modal">
          <div class="modal-header custom-modal-header">
            <h5 class="modal-title fs-6 fw-bold" id="stockModalLabel">
              <i class="bi bi-box-seam me-2 text-primary"></i>
              Stock por Almacén
            </h5>
            <button
              type="button"
              class="btn-close"
              data-bs-dismiss="modal"
              aria-label="Cerrar"
            ></button>
          </div>

          <div class="modal-body p-3 p-md-4">
            <div class="row g-3 g-md-4 align-items-stretch">
              <!-- COLUMNA IZQUIERDA: IMAGEN -->
              <div class="col-12 col-md-5 d-flex flex-column">
                <div class="native-image-container flex-grow-1 shadow-sm">
                  <img
                    v-if="showImage"
                    :src="imageUrl"
                    :alt="articuloSeleccionado?.art_des || 'Artículo'"
                    class="native-article-img"
                    @error="onImageError"
                  />
                  <div v-else class="native-image-fallback">
                    <i class="bi bi-box-seam display-4"></i>
                  </div>
                </div>

                <div class="article-image-caption mt-3">
                  <p class="article-image-caption__desc mb-2">
                    {{ articuloSeleccionado?.art_des }}
                  </p>
                  <span class="badge code-badge">
                    CÓDIGO: {{ articuloSeleccionado?.co_art?.trim() }}
                  </span>
                </div>
              </div>

              <!-- COLUMNA DERECHA: DATOS + STOCK -->
              <div class="col-12 col-md-7">
                <div class="article-data-column">
                  <!-- SECCIÓN DE PRECIO -->
                  <template v-if="canViewPrice">
                    <div v-if="hasPrice" class="price-info-card mb-3 p-3">
                      <div
                        class="d-flex justify-content-between align-items-center"
                      >
                        <div>
                          <label class="info-label mb-1">Precio Detal</label>
                          <span class="price-value fw-bold fs-5">
                            {{ formatUSD(articuloSeleccionado?.price) }}
                          </span>
                        </div>
                        <button
                          v-if="canEditPrice"
                          class="btn btn-sm btn-outline-primary"
                          @click="goToEditPrice"
                        >
                          <i class="bi bi-pencil me-1"></i>
                          Editar
                        </button>
                      </div>

                      <div
                        v-if="canEditPrice"
                        class="major-prices-section mt-3 pt-3 border-top"
                      >
                        <div class="row g-2">
                          <div class="col-6">
                            <label class="info-label mb-1">Mayor 1</label>
                            <span class="major-price-1-value fw-bold fs-6">
                              {{
                                preciosMayoristas.mayor1 !== null
                                  ? formatUSD(preciosMayoristas.mayor1)
                                  : "Sin asignar"
                              }}
                            </span>
                          </div>

                          <div class="col-6 visually-hidden">
                            <label class="info-label mb-1">Mayor 2</label>
                            <span class="major-price-2-value fw-bold fs-6">
                              {{
                                preciosMayoristas.mayor2 !== null
                                  ? formatUSD(preciosMayoristas.mayor2)
                                  : "Sin asignar"
                              }}
                            </span>
                          </div>

                          <div class="col-12 visually-hidden">
                            <label class="info-label mb-1">Mayor 3</label>
                            <span class="major-price-3-value fw-bold fs-6">
                              {{
                                preciosMayoristas.mayor3 !== null
                                  ? formatUSD(preciosMayoristas.mayor3)
                                  : "Sin asignar"
                              }}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div v-else class="no-price-card mb-3 p-3">
                      <div class="text-center">
                        <template v-if="canEditPrice">
                          <i
                            class="bi bi-tag-x display-6 d-block mb-2 cell-muted"
                          ></i>
                          <p class="mb-3 cell-strong fw-semibold">
                            Este artículo no tiene precio establecido
                          </p>
                          <button
                            class="btn btn-primary"
                            @click="goToCreatePrice"
                          >
                            <i class="bi bi-plus-circle me-1"></i>
                            Establecer Precio
                          </button>
                        </template>
                        <template v-else>
                          <i
                            class="bi bi-tag-x display-6 d-block mb-2 cell-muted"
                          ></i>
                          <p class="mb-0 cell-strong fw-semibold">
                            Precio no cargado
                          </p>
                        </template>
                      </div>
                    </div>
                  </template>

                  <!-- SECCIÓN DE COSTO -->
                  <div v-if="canViewCost" class="costo-info-card mb-3 p-3">
                    <div
                      class="d-flex justify-content-between align-items-center"
                    >
                      <div>
                        <label class="info-label mb-1">
                          <i class="bi bi-tags me-1"></i>
                          Costo (última entrada)
                        </label>
                        <span class="costo-value fw-bold fs-5">
                          {{
                            articuloSeleccionado?.costo !== null &&
                            articuloSeleccionado?.costo !== undefined
                              ? formatUSD(articuloSeleccionado.costo)
                              : "Sin costo registrado"
                          }}
                        </span>
                      </div>
                      <i
                        class="bi bi-info-circle cell-muted fs-5"
                        title="Costo de la última entrada"
                      ></i>
                    </div>
                  </div>

                  <!-- SECCIÓN DE STOCK -->
                  <div v-if="cargandoStock" class="py-1">
                    <UiTableSkeleton :rows="4" :columns="2" />
                  </div>

                  <div v-else class="table-responsive">
                    <table
                      class="table table-bordered align-middle mb-0 custom-table"
                    >
                      <thead>
                        <tr>
                          <th class="fw-bold cell-strong">Almacén</th>
                          <th
                            class="fw-bold cell-strong text-end"
                            style="width: 120px"
                          >
                            Stock
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          v-for="stock in stockConsolidado"
                          :key="stock.des_alma"
                        >
                          <td class="text-break fw-semibold cell-strong">
                            <i class="bi bi-building me-2 cell-soft"></i>
                            {{ stock.des_alma }}
                          </td>
                          <td class="text-end">
                            <span
                              class="badge stock-badge"
                              :class="
                                stock.stock > 0
                                  ? 'stock-available'
                                  : 'stock-empty'
                              "
                            >
                              {{ stock.stock }}
                            </span>
                          </td>
                        </tr>
                        <tr v-if="stockConsolidado.length === 0">
                          <td
                            colspan="2"
                            class="text-center cell-soft py-4 fw-semibold"
                          >
                            <i
                              class="bi bi-inbox display-6 d-block mb-2 cell-muted"
                            ></i>
                            Sin stock disponible en ningún almacén
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { calcularPreciosMayoristas } from "~/utils/calculations";
import { consolidarStockPorAlmacen } from "~/utils/calculations";
import { formatUSD } from "~/utils/formatters";
import {
  getBootstrapModal,
  hideModalAndNavigate,
  cleanupBootstrapModal,
} from "~/utils/bootstrap";

const router = useRouter();
const { can } = usePermissions();

const { stockDetails, loadingStock, fetchStockByCode } = useProfitArticles();

const articuloSeleccionado = ref<ArticuloConPrecioLocal | null>(null);
const imageFailed = ref(false);

const canViewPrice = computed(() => can("products:price"));
const canEditPrice = computed(() => can("products:price:edit"));
const canViewCost = computed(() => can("products:cost:view"));

const cargandoStock = computed(() => loadingStock.value);

const hasPrice = computed(() => {
  const p = articuloSeleccionado.value?.price;
  return p !== null && p !== undefined;
});

const preciosMayoristas = computed(() =>
  calcularPreciosMayoristas(articuloSeleccionado.value?.majorPrice ?? null),
);

const stockConsolidado = computed(() =>
  consolidarStockPorAlmacen(stockDetails.value),
);

/**
 * ✅ Gate: solo intentamos cargar la imagen si el backend nos dijo
 * que HAY imagen (imgUrl != null). Si no, render directo del fallback
 * sin disparar un 404 al endpoint.
 */
const showImage = computed(() => {
  const coArt = articuloSeleccionado.value?.co_art?.trim();
  const imgUrl = articuloSeleccionado.value?.imgUrl;
  return !!coArt && !!imgUrl && !imageFailed.value;
});

const imageUrl = computed(() => {
  const coArt = articuloSeleccionado.value?.co_art?.trim();
  if (!coArt) return "";
  const versionVal = articuloSeleccionado.value?.lastModAt;
  const v = versionVal
    ? `?v=${encodeURIComponent(
        versionVal instanceof Date ? versionVal.getTime() : String(versionVal),
      )}`
    : "";
  return `/api/articles/${encodeURIComponent(coArt)}/image${v}`;
});

const onImageError = () => {
  imageFailed.value = true;
};

watch(
  () => articuloSeleccionado.value?.co_art,
  () => {
    imageFailed.value = false;
  },
);

const getModalInstance = () => getBootstrapModal("#stockModal");

const openModal = async (articulo: ArticuloConPrecioLocal) => {
  articuloSeleccionado.value = articulo;
  imageFailed.value = false;

  getModalInstance()?.show();

  try {
    await fetchStockByCode(articulo.co_art.trim());
  } catch (error: any) {
    await showErrorAlert(
      "Error",
      error.data?.message || "No se pudo cargar el stock del artículo",
    );
  }
};

const goToEditPrice = () => {
  if (articuloSeleccionado.value && canEditPrice.value) {
    hideModalAndNavigate(
      "#stockModal",
      `/prices/${articuloSeleccionado.value.co_art.trim()}`,
    );
  }
};

const goToCreatePrice = () => {
  if (articuloSeleccionado.value && canEditPrice.value) {
    hideModalAndNavigate(
      "#stockModal",
      `/prices/${articuloSeleccionado.value.co_art.trim()}/new`,
    );
  }
};

const closeModal = () => {
  getModalInstance()?.hide();
};

onBeforeUnmount(() => {
  const modal = getModalInstance();
  if (modal) {
    modal.hide();
    modal.dispose();
  }
  cleanupBootstrapModal();
});

defineExpose({
  openModal,
  closeModal,
});
</script>

<style scoped>
/* ============ HELPERS DE COLOR ============ */
.cell-strong {
  color: var(--c-negro-carbon);
}

.cell-muted {
  color: var(--c-gris-aluminio);
}

.cell-soft {
  color: var(--c-gris-antracita);
}

/* ============ MODAL BASE ============ */
.custom-modal {
  border: 2px solid var(--c-gris-aluminio);
  border-radius: var(--border-radius-md);
  background-color: var(--c-blanco-puro);
}

.custom-modal-header {
  background-color: var(--c-gris-humo);
  border-bottom: 2px solid var(--c-gris-aluminio);
  color: var(--c-negro-carbon);
}

/* ============ IMAGEN ============ */
.native-image-container {
  width: 100%;
  min-height: 280px;
  max-height: 360px;
  border-radius: var(--border-radius-md);
  overflow: hidden;
  background-color: var(--c-blanco-hueso);
  border: 1px solid var(--c-gris-humo);
  display: flex;
  align-items: center;
  justify-content: center;
}

.native-article-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.native-image-fallback {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--c-gris-aluminio);
  min-height: 280px;
}

.article-image-caption {
  width: 100%;
}

.article-image-caption__desc {
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--c-negro-carbon);
  line-height: 1.3;
  word-break: break-word;
}

/* ============ COLUMNA DERECHA ============ */
.article-data-column {
  max-height: 65vh;
  overflow-y: auto;
  padding-right: 0.25rem;
}

@media (max-width: 767.98px) {
  .article-data-column {
    max-height: none;
    overflow-y: visible;
    padding-right: 0;
  }
  .native-image-container {
    min-height: 220px;
    max-height: 260px;
  }
}

.article-data-column::-webkit-scrollbar {
  width: 6px;
}
.article-data-column::-webkit-scrollbar-thumb {
  background-color: var(--c-gris-aluminio);
  border-radius: 3px;
}
.article-data-column::-webkit-scrollbar-track {
  background-color: transparent;
}

/* ============ CARDS ============ */
.price-info-card {
  background-color: var(--c-blanco-hueso);
  border: 1px solid var(--c-success);
  border-left: 4px solid var(--c-success);
  border-radius: var(--border-radius-sm);
}

.info-label {
  display: block;
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--c-gris-antracita);
}

.price-value {
  color: var(--c-success);
}

.major-prices-section {
  border-color: var(--c-major-border) !important;
}

.major-price-1-value {
  color: var(--c-major-1);
}
.major-price-2-value {
  color: var(--c-major-2);
}
.major-price-3-value {
  color: var(--c-major-3);
}

.no-price-card {
  background-color: var(--c-blanco-hueso);
  border: 1px solid var(--c-warning);
  border-left: 4px solid var(--c-warning);
  border-radius: var(--border-radius-sm);
}

.costo-info-card {
  background-color: var(--c-blanco-hueso);
  border: 1px solid var(--c-gris-aluminio);
  border-left: 4px solid var(--c-gris-antracita);
  border-radius: var(--border-radius-sm);
}

.costo-value {
  color: var(--c-negro-carbon);
}

.code-badge {
  background-color: var(--c-gris-antracita);
  color: var(--c-blanco-hueso);
  font-weight: 700;
  font-size: 0.75rem;
  letter-spacing: 0.5px;
  word-break: break-all;
  white-space: normal;
  max-width: 100%;
}

/* ============ TABLA DE STOCK ============ */
.custom-table {
  border-color: var(--c-gris-aluminio) !important;
}

.custom-table thead th {
  background-color: var(--c-gris-humo);
  border-bottom: 2px solid var(--c-gris-aluminio);
  color: var(--c-negro-carbon);
}

.custom-table tbody td {
  color: var(--c-negro-carbon);
  border-color: var(--c-gris-humo);
}

.stock-badge {
  font-size: 0.9rem;
  font-weight: 700;
  padding: 0.35em 0.65em;
  border-radius: var(--border-radius-sm);
  color: var(--c-blanco-hueso);
}

.stock-available {
  background-color: var(--c-success);
}
.stock-empty {
  background-color: var(--c-gris-antracita);
}
</style>
