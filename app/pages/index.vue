<!-- app/pages/index.vue -->
<template>
  <div class="articulos-page">
    <AppHeader eyebrow="Inventario">
      <template #title>Buscador de artículos</template>
      <template #subtitle>
        Consultá stock, precios y datos de tus artículos desde un solo lugar.
      </template>

      <template #actions>
        <span v-if="tasa" class="rate-chip" title="Tasa de cambio actual">
          <i class="bi bi-currency-dollar"></i>
          <span class="rate-chip__value">{{ formatRate(tasa) }}</span>
          <span class="rate-chip__label">Bs/USD</span>
        </span>

        <button
          type="button"
          class="toolbar-btn"
          :disabled="loading"
          title="Actualizar resultados"
          aria-label="Actualizar resultados"
          @click="refreshResults"
        >
          <i class="bi bi-arrow-clockwise" :class="{ spinning: loading }"></i>
        </button>
      </template>
    </AppHeader>

    <div class="page-container">
      <ArticulosSearcher
        :lineas="lineas"
        :sublineas="sublineas"
        :colores="colores"
        :categorias="categorias"
        :almacenes="almacenes"
        :loading="loading"
        :can-export="canExport"
        :exporting="downloadingPdf"
        @search="handleSearch"
        @clear="handleClear"
        @load-sublineas="loadSublineas"
        @export="exportarPDF"
      />

      <!-- Barra de resultados -->
      <div class="results-bar">
        <p class="results-bar__count">
          <template v-if="loading">
            Buscando artículos…
          </template>
          <template v-else>
            <strong>{{ pagination.total }}</strong>
            {{ pagination.total === 1 ? "artículo" : "artículos" }}
          </template>
        </p>

        <div class="results-bar__tools">
          <span
            v-if="pagination.totalPaginas > 1"
            class="results-bar__page"
          >
            Página {{ pagination.pagina }} de {{ pagination.totalPaginas }}
          </span>

          <UiViewSelector
            v-model="viewMode"
            storage-key="articulos-view-mode"
          />
        </div>
      </div>

      <!-- Cargando -->
      <template v-if="loading">
        <UiTableSkeleton v-if="viewMode === 'table'" :rows="9" :columns="6" />
        <UiCardsSkeleton v-else :cards="6" />
      </template>

      <!-- Error -->
      <div v-else-if="error" class="alert alert-danger d-flex align-items-center">
        <i class="bi bi-exclamation-octagon-fill fs-4 me-3"></i>
        <div>
          <strong class="d-block">Error de conexión</strong>
          <p class="mb-0 small">No se pudieron obtener los artículos.</p>
        </div>
      </div>

      <!-- Resultados -->
      <template v-else>
        <UiDynamicTable
          v-if="viewMode === 'table'"
          :columns="articuloColumns"
          :data="articles"
          empty-message="No se encontraron artículos con los criterios seleccionados"
          row-key="co_art"
          clickable
          :sort-key="sortKey"
          :sort-direction="sortDirection"
          @row-click="verDetalleStock"
          @sort="handleSort"
        >
          <template #column-price="{ row }">
            <div class="d-flex align-items-center justify-content-center">
              <span
                v-if="row.price !== null && row.price !== undefined"
                class="fw-semibold text-nowrap price-detal-text"
              >
                {{ formatUSD(row.price) }}
              </span>
              <UiStatusBadge v-else label="Sin precio" variant="badge-warning" />
            </div>
          </template>

          <template #column-majorPrice="{ row }">
            <div class="d-flex align-items-center justify-content-center">
              <span
                v-if="row.majorPrice !== null && row.majorPrice !== undefined"
                class="fw-semibold text-nowrap price-major-text"
              >
                {{ formatUSD(row.majorPrice) }}
              </span>
              <UiStatusBadge v-else label="Sin asignar" variant="badge-warning" />
            </div>
          </template>

          <template #column-costo="{ row }">
            <div class="d-flex align-items-center justify-content-center">
              <span
                v-if="row.costo !== null && row.costo !== undefined"
                class="fw-semibold text-nowrap price-costo-text"
              >
                {{ formatUSD(row.costo) }}
              </span>
              <UiStatusBadge v-else label="Sin costo" variant="badge-warning" />
            </div>
          </template>

          <template #actions="{ row }">
            <button
              class="btn btn-sm btn-action"
              title="Ver detalle"
              aria-label="Ver detalle del artículo"
              @click="verDetalleStock(row)"
            >
              <i class="bi bi-arrow-right"></i>
            </button>
          </template>
        </UiDynamicTable>

        <UiDataCards
          v-else
          :data="articles"
          title-key="art_des"
          :fields="articuloCardFields"
          empty-message="No se encontraron artículos con los criterios seleccionados"
          item-key="co_art"
          clickable
          @item-click="verDetalleStock"
        >
          <template #field-price="{ item }">
            <span
              v-if="item.price !== null && item.price !== undefined"
              class="badge badge-price-highlight text-nowrap"
            >
              {{ formatUSD(item.price) }}
            </span>
            <UiStatusBadge v-else label="Sin precio" variant="badge-warning" />
          </template>

          <template #field-majorPrice="{ item }">
            <span
              v-if="item.majorPrice !== null && item.majorPrice !== undefined"
              class="badge badge-major-price-highlight text-nowrap"
            >
              {{ formatUSD(item.majorPrice) }}
            </span>
            <UiStatusBadge v-else label="Sin asignar" variant="badge-warning" />
          </template>

          <template #field-costo="{ item }">
            <span
              v-if="item.costo !== null && item.costo !== undefined"
              class="badge badge-costo-highlight text-nowrap"
            >
              {{ formatUSD(item.costo) }}
            </span>
            <UiStatusBadge v-else label="Sin costo" variant="badge-warning" />
          </template>

          <template #actions="{ item }">
            <button
              class="btn btn-sm btn-action"
              title="Ver detalle"
              aria-label="Ver detalle del artículo"
              @click.stop="verDetalleStock(item)"
            >
              <i class="bi bi-arrow-right"></i>
            </button>
          </template>
        </UiDataCards>

        <UiDataPagination
          v-model="filters.pagina"
          :total-pages="pagination.totalPaginas"
          @update:model-value="goToPage"
        />
      </template>
    </div>

    <!-- Modal (móvil / tablet) -->
    <ArticulosStockModal ref="stockModalRef" />

    <!-- Drawer (escritorio) -->
    <ArticulosStockDrawer
      v-model="drawerOpen"
      :article="selectedArticle"
      @update:model-value="onDrawerToggle"
    />
  </div>
</template>

<script setup lang="ts">
import { formatUSD } from "~/utils/formatters";
import {
  buildArticuloColumns,
  buildArticuloCardFields,
} from "~/composables/articulos";

definePageMeta({
  middleware: "auth",
});

const { can } = usePermissions();

const canViewDetailPrice = computed(() => can("products:price"));
const canViewMajorPrice = computed(() => can("products:major:view"));
const canViewCost = computed(() => can("products:cost:view"));
const canExport = computed(() => can("products:export"));

const { tasa } = useDolar();

const {
  articles,
  pagination,
  filters,
  loading,
  error,
  fetchArticles,
  goToPage,
} = useLocalArticles();

const {
  lineas,
  sublineas,
  colores,
  categorias,
  almacenes,
  fetchCatalogos,
  fetchSublineas,
  clearSublineas,
} = useProfitCatalogos();

const stockModalRef = ref();
const drawerOpen = ref(false);
const selectedArticle = ref<any>(null);
const isDesktop = ref(true);
const viewMode = ref<"table" | "cards">("table");
const sortKey = ref("art_des");
const sortDirection = ref<"asc" | "desc">("asc");
const downloadingPdf = ref(false);

const articuloColumns = computed(() =>
  buildArticuloColumns({
    canViewDetailPrice: canViewDetailPrice.value,
    canViewMajorPrice: canViewMajorPrice.value,
    canViewCost: canViewCost.value,
  }),
);

const articuloCardFields = computed(() =>
  buildArticuloCardFields({
    canViewDetailPrice: canViewDetailPrice.value,
    canViewMajorPrice: canViewMajorPrice.value,
    canViewCost: canViewCost.value,
  }),
);

const formatRate = (value: number) =>
  new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const loadSublineas = async (linea: string) => {
  await fetchSublineas(linea);
};

const handleSearch = (filtrosBusqueda: Record<string, any>) => {
  fetchArticles({ ...filtrosBusqueda, pagina: 1 });
};

const handleClear = () => {
  sortKey.value = "art_des";
  sortDirection.value = "asc";
  clearSublineas();

  fetchArticles({
    busqueda: "",
    linea: "",
    sublinea: "",
    color: "",
    categoria: "",
    almacen: "",
    soloConStock: true,
    pagina: 1,
    ordenarPor: "art_des",
    direccionOrden: "ASC",
  });
};

const handleSort = (key: string, direction: "asc" | "desc") => {
  sortKey.value = key;
  sortDirection.value = direction;
  fetchArticles({
    ordenarPor: key,
    direccionOrden: direction.toUpperCase() as "ASC" | "DESC",
    pagina: 1,
  });
};

const refreshResults = () => {
  fetchArticles({ ...(filters.value || {}), pagina: pagination.value.pagina });
};

const verDetalleStock = (articulo: any) => {
  selectedArticle.value = articulo;

  if (isDesktop.value) {
    drawerOpen.value = true;
  } else {
    stockModalRef.value?.openModal(articulo);
  }
};

const onDrawerToggle = (open: boolean) => {
  if (!open) {
    drawerOpen.value = false;
  }
};

const exportarPDF = async () => {
  try {
    downloadingPdf.value = true;

    const currentFilters = filters.value || {};
    const queryParams = new URLSearchParams({
      busqueda: currentFilters.busqueda || "",
      linea: currentFilters.linea || "",
      sublinea: currentFilters.sublinea || "",
      color: currentFilters.color || "",
      categoria: currentFilters.categoria || "",
      almacen: currentFilters.almacen || "",
      soloConStock: String(currentFilters.soloConStock ?? true),
      ordenarPor: sortKey.value,
      direccionOrden: sortDirection.value.toUpperCase(),
      tasaDolar: String(tasa.value || 0),
    });

    const response = await fetch(
      `/api/profit/articulos/exportar/pdf?${queryParams.toString()}`,
      { method: "GET" },
    );

    if (!response.ok) {
      if (response.status === 401) {
        await showErrorAlert(
          "Sesión expirada",
          "Iniciá sesión nuevamente para exportar la lista de precios.",
        );
        navigateTo("/login");
        return;
      }

      if (response.status === 403) {
        await showErrorAlert(
          "Exportación no disponible",
          "Tu rol no tiene permiso para exportar listas de precios.",
        );
        return;
      }

      throw new Error("Error al intentar generar el PDF");
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank");
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch (err) {
    console.error("Error al exportar reporte PDF:", err);
    await showErrorAlert(
      "Error al generar el PDF",
      "No se pudo generar la lista de precios. Intentá nuevamente.",
    );
  } finally {
    downloadingPdf.value = false;
  }
};

onMounted(async () => {
  isDesktop.value = window.matchMedia("(min-width: 992px)").matches;

  if (window.innerWidth < 992) {
    viewMode.value = "cards";
  }

  await Promise.all([fetchCatalogos(), fetchArticles()]);
});
</script>

<style scoped>
.articulos-page {
  min-height: 100%;
}

/* ============ ACCIONES DEL HEADER ============ */
.rate-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  height: 34px;
  padding: 0 0.7rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-full);
  background-color: var(--surface-card);
  font-size: 0.78rem;
  color: var(--text-muted);
}

.rate-chip i {
  color: var(--c-success);
  font-size: 0.85rem;
}

.rate-chip__value {
  font-weight: 600;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.rate-chip__label {
  font-size: 0.68rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.toolbar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-full);
  background-color: var(--surface-card);
  color: var(--text-muted);
  transition: all var(--transition-fast);
}

.toolbar-btn:hover:not(:disabled) {
  border-color: var(--border-strong);
  color: var(--text-strong);
}

.toolbar-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.toolbar-btn .spinning {
  animation: spin 0.9s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* ============ BARRA DE RESULTADOS ============ */
.results-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin: 1.25rem 0 0.75rem;
}

.results-bar__count {
  margin: 0;
  font-size: 0.84rem;
  color: var(--text-muted);
}

.results-bar__count strong {
  color: var(--text-strong);
  font-weight: 600;
}

.results-bar__tools {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.results-bar__page {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

/* ============ TABLA ============ */
/* La tabla debe caber completa: `fixed` reparte el ancho disponible
   entre las columnas y el texto envuelve en lugar de desbordar.
   Línea y sublínea usan un texto más compacto para liberar ancho. */
.articulos-page :deep(.custom-table) {
  table-layout: fixed;
  width: 100%;
}

.articulos-page :deep(.custom-table th),
.articulos-page :deep(.custom-table td) {
  padding-left: 0.45rem;
  padding-right: 0.45rem;
}

/* El código se ajusta dentro de su celda en lugar de invadir la descripción. */
.articulos-page :deep(.custom-table .badge-code) {
  max-width: 100%;
  font-size: 0.78rem;
  white-space: normal;
  overflow-wrap: anywhere;
}

/* Badges de estado compactos: liberan ancho en las columnas de precio. */
.articulos-page :deep(.custom-table .status-badge) {
  font-size: 0.72rem;
  padding: 0.3em 0.5em;
}

.articulos-page :deep(.custom-table th:nth-child(4)),
.articulos-page :deep(.custom-table th:nth-child(5)) {
  font-size: 0.66rem;
}

.articulos-page :deep(.custom-table tbody td:nth-child(4)),
.articulos-page :deep(.custom-table tbody td:nth-child(5)) {
  font-size: 0.76rem;
  line-height: 1.3;
  letter-spacing: -0.01em;
  color: var(--text-muted);
}

.btn-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-full);
  background-color: transparent;
  color: var(--text-muted);
  transition: all var(--transition-fast);
}

.btn-action:hover {
  border-color: var(--c-primary);
  background-color: var(--c-primary-soft);
  color: var(--c-primary);
}

/* ============ TEXTO DE PRECIOS ============ */
.price-detal-text {
  color: var(--c-price-detal);
}

.price-major-text {
  color: var(--c-price-major-text);
}

.price-costo-text {
  color: var(--c-price-costo-text);
}

/* ============ BADGES DE PRECIO ============ */
.badge-price-highlight {
  background-color: var(--c-price-detal-bg);
  color: var(--c-price-detal-fg);
  border: 1px solid var(--c-price-detal-border);
}

.badge-major-price-highlight {
  background-color: var(--c-price-major-bg);
  color: var(--c-price-major-fg);
  border: 1px solid var(--c-major-border);
}

.badge-costo-highlight {
  background-color: var(--c-price-costo-bg);
  color: var(--c-price-costo-fg);
  border: 1px solid var(--c-price-costo-bg);
}
</style>
