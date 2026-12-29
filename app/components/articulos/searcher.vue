<!-- app/components/articulos/searcher.vue -->
<template>
  <section class="searcher">
    <!-- Buscador principal -->
    <div class="search-field" :class="{ 'is-loading': loading }">
      <i class="bi bi-search search-field__icon"></i>
      <input
        ref="searchInput"
        v-model="busqueda"
        type="text"
        class="search-field__input"
        placeholder="Buscar por código o descripción…"
        autocomplete="off"
        spellcheck="false"
        :aria-busy="loading"
        :aria-describedby="
          busqueda.trim() && !isSearchTermValid ? 'search-min-hint' : undefined
        "
        @keydown.enter.prevent="onEnter"
      />
      <button
        v-if="busqueda"
        type="button"
        class="search-field__clear"
        title="Limpiar búsqueda"
        aria-label="Limpiar búsqueda"
        @click="clearBusqueda"
      >
        <i class="bi bi-x-lg"></i>
      </button>
      <kbd v-else class="search-field__kbd">
        <span class="d-none d-md-inline">{{ shortcutLabel }}</span>
        <i class="bi bi-search d-md-none"></i>
      </kbd>
    </div>

    <p
      v-if="busqueda.trim() && !isSearchTermValid"
      id="search-min-hint"
      class="search-hint"
      aria-live="polite"
    >
      Escribí al menos {{ MIN_SEARCH_LENGTH }} caracteres para buscar.
    </p>

    <!-- Filtros rápidos -->
    <div class="filter-bar">
      <div class="filter-bar__group">
        <!-- Almacén -->
        <label class="filter-pill" :class="{ 'is-active': almacen }">
          <i class="bi bi-building"></i>
          <span class="filter-pill__text">{{ almacenLabel }}</span>
          <i class="bi bi-chevron-down filter-pill__chevron"></i>
          <select
            v-model="almacen"
            class="filter-pill__select"
            :disabled="loading"
            aria-label="Filtrar por almacén"
            @change="handleSearch"
          >
            <option value="">Todos los almacenes</option>
            <option
              v-for="alm in almacenes"
              :key="alm.codigo"
              :value="alm.codigo"
            >
              {{ alm.descripcion }}
            </option>
          </select>
        </label>

        <!-- Solo con stock -->
        <button
          type="button"
          class="filter-pill"
          :class="{ 'is-active': soloConStock }"
          :aria-pressed="soloConStock"
          :disabled="loading"
          @click="toggleStock"
        >
          <i
            :class="soloConStock ? 'bi bi-check-circle-fill' : 'bi bi-circle'"
          ></i>
          <span class="filter-pill__text">Solo con stock</span>
        </button>

        <!-- Línea -->
        <label class="filter-pill" :class="{ 'is-active': linea }">
          <i class="bi bi-diagram-3"></i>
          <span class="filter-pill__text">{{ lineaLabel }}</span>
          <i class="bi bi-chevron-down filter-pill__chevron"></i>
          <select
            v-model="linea"
            class="filter-pill__select"
            :disabled="loading"
            aria-label="Filtrar por línea"
            @change="handleLineaChange"
          >
            <option value="">Todas las líneas</option>
            <option v-for="lin in lineas" :key="lin.codigo" :value="lin.codigo">
              {{ lin.descripcion }}
            </option>
          </select>
        </label>

        <!-- Categoría -->
        <label class="filter-pill" :class="{ 'is-active': categoria }">
          <i class="bi bi-tags"></i>
          <span class="filter-pill__text">{{ categoriaLabel }}</span>
          <i class="bi bi-chevron-down filter-pill__chevron"></i>
          <select
            v-model="categoria"
            class="filter-pill__select"
            :disabled="loading"
            aria-label="Filtrar por categoría"
            @change="handleSearch"
          >
            <option value="">Todas las categorías</option>
            <option
              v-for="cat in categorias"
              :key="cat.codigo"
              :value="cat.codigo"
            >
              {{ cat.descripcion }}
            </option>
          </select>
        </label>

        <!-- Filtros avanzados -->
        <button
          type="button"
          class="filter-pill filter-pill--ghost"
          :class="{ 'is-active': advancedOpen || advancedCount > 0 }"
          :aria-expanded="advancedOpen"
          @click="advancedOpen = !advancedOpen"
        >
          <i class="bi bi-sliders"></i>
          <span class="filter-pill__text">Filtros avanzados</span>
          <span v-if="advancedCount" class="filter-pill__count">
            {{ advancedCount }}
          </span>
          <i
            class="bi filter-pill__chevron"
            :class="advancedOpen ? 'bi-chevron-up' : 'bi-chevron-down'"
          ></i>
        </button>
      </div>

      <div class="filter-bar__actions">
        <button
          v-if="canExport"
          type="button"
          class="filter-pill filter-pill--export"
          :disabled="exporting || loading"
          title="Exportar listado en PDF"
          @click="emit('export')"
        >
          <UiInlineLoader v-if="exporting" size="sm" />
          <i v-else class="bi bi-file-earmark-pdf"></i>
          <span class="filter-pill__text">
            {{ exporting ? "Generando…" : "Exportar PDF" }}
          </span>
        </button>
      </div>
    </div>

    <!-- Panel de filtros avanzados -->
    <Transition name="filter-panel">
      <div v-if="advancedOpen" class="advanced-panel">
        <div class="advanced-panel__grid">
          <div class="advanced-field">
            <label class="advanced-field__label" for="filter-sublinea">
              Sub-línea
            </label>
            <select
              id="filter-sublinea"
              v-model="sublinea"
              class="form-select form-select-sm"
              :disabled="loading || !linea"
              @change="handleSearch"
            >
              <option value="">Todas las sub-líneas</option>
              <option
                v-for="subl in sublineas"
                :key="subl.codigo"
                :value="subl.codigo"
              >
                {{ subl.descripcion }}
              </option>
            </select>
            <small v-if="!linea" class="advanced-field__hint">
              Elegí una línea para filtrar por sub-línea.
            </small>
          </div>

          <div class="advanced-field">
            <label class="advanced-field__label" for="filter-uso">Uso</label>
            <select
              id="filter-uso"
              v-model="color"
              class="form-select form-select-sm"
              :disabled="loading"
              @change="handleSearch"
            >
              <option value="">Todos los usos</option>
              <option
                v-for="col in colores"
                :key="col.codigo"
                :value="col.codigo"
              >
                {{ col.descripcion }}
              </option>
            </select>
          </div>

          <div class="advanced-field advanced-field--action">
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm w-100"
              :disabled="loading || !hasAnyFilter"
              @click="handleClear"
            >
              <i class="bi bi-arrow-counterclockwise me-1"></i>
              Restablecer
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- Chips de filtros activos -->
    <div v-if="activeChips.length" class="active-filters">
      <span class="active-filters__label">Filtros:</span>
      <button
        v-for="chip in activeChips"
        :key="chip.key"
        type="button"
        class="active-chip"
        :disabled="loading"
        @click="chip.clear"
      >
        {{ chip.label }}
        <i class="bi bi-x"></i>
      </button>
      <button
        type="button"
        class="active-filters__clear"
        :disabled="loading"
        @click="handleClear"
      >
        Limpiar todo
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
interface CatalogoItem {
  codigo: string;
  descripcion: string;
}

const props = withDefaults(
  defineProps<{
    lineas: CatalogoItem[];
    sublineas: CatalogoItem[];
    colores: CatalogoItem[];
    categorias: CatalogoItem[];
    almacenes: CatalogoItem[];
    loading: boolean;
    canExport?: boolean;
    exporting?: boolean;
  }>(),
  {
    canExport: false,
    exporting: false,
  },
);

const emit = defineEmits<{
  search: [
    filtros: {
      busqueda: string;
      linea: string;
      sublinea: string;
      color: string;
      categoria: string;
      almacen: string;
      soloConStock: boolean;
    },
  ];
  clear: [];
  loadSublineas: [linea: string];
  export: [];
}>();

const busqueda = ref("");
const linea = ref("");
const sublinea = ref("");
const color = ref("");
const categoria = ref("");
const almacen = ref("");
const soloConStock = ref(true);
const advancedOpen = ref(false);

const searchInput = ref<HTMLInputElement | null>(null);
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

// La búsqueda automática solo se dispara con 4+ caracteres.
// Con 0 caracteres se permite limpiar el filtro.
const MIN_SEARCH_LENGTH = 2;

const isSearchTermValid = computed(() => {
  const length = busqueda.value.trim().length;
  return length === 0 || length >= MIN_SEARCH_LENGTH;
});

const shortcutLabel = computed(() =>
  import.meta.client && /Mac|iPhone|iPad/.test(navigator.platform)
    ? "⌘ K"
    : "Ctrl K",
);

const findLabel = (items: CatalogoItem[], value: string) =>
  items.find((item) => item.codigo === value)?.descripcion || "";

const almacenLabel = computed(
  () => findLabel(props.almacenes, almacen.value) || "Almacén",
);
const lineaLabel = computed(
  () => findLabel(props.lineas, linea.value) || "Línea",
);
const categoriaLabel = computed(
  () => findLabel(props.categorias, categoria.value) || "Categoría",
);

const advancedCount = computed(
  () => [sublinea.value, color.value].filter(Boolean).length,
);

const hasAnyFilter = computed(
  () =>
    !!busqueda.value ||
    !!linea.value ||
    !!sublinea.value ||
    !!color.value ||
    !!categoria.value ||
    !!almacen.value ||
    !soloConStock.value,
);

interface ActiveChip {
  key: string;
  label: string;
  clear: () => void;
}

const activeChips = computed<ActiveChip[]>(() => {
  const chips: ActiveChip[] = [];

  if (busqueda.value) {
    chips.push({
      key: "busqueda",
      label: `“${busqueda.value}”`,
      clear: () => clearBusqueda(),
    });
  }

  if (almacen.value) {
    chips.push({
      key: "almacen",
      label: findLabel(props.almacenes, almacen.value) || "Almacén",
      clear: () => {
        almacen.value = "";
        handleSearch();
      },
    });
  }

  if (!soloConStock.value) {
    chips.push({
      key: "stock",
      label: "Sin stock incluido",
      clear: () => {
        soloConStock.value = true;
        handleSearch();
      },
    });
  }

  if (linea.value) {
    chips.push({
      key: "linea",
      label: findLabel(props.lineas, linea.value) || "Línea",
      clear: () => {
        linea.value = "";
        sublinea.value = "";
        handleSearch();
      },
    });
  }

  if (sublinea.value) {
    chips.push({
      key: "sublinea",
      label: findLabel(props.sublineas, sublinea.value) || "Sub-línea",
      clear: () => {
        sublinea.value = "";
        handleSearch();
      },
    });
  }

  if (categoria.value) {
    chips.push({
      key: "categoria",
      label: findLabel(props.categorias, categoria.value) || "Categoría",
      clear: () => {
        categoria.value = "";
        handleSearch();
      },
    });
  }

  if (color.value) {
    chips.push({
      key: "color",
      label: findLabel(props.colores, color.value) || "Uso",
      clear: () => {
        color.value = "";
        handleSearch();
      },
    });
  }

  return chips;
});

const handleSearch = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  emit("search", {
    busqueda: busqueda.value.trim(),
    linea: linea.value,
    sublinea: sublinea.value,
    color: color.value,
    categoria: categoria.value,
    almacen: almacen.value,
    soloConStock: soloConStock.value,
  });
};

const scheduleSearch = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }

  // No consultar con 1, 2 o 3 caracteres.
  if (!isSearchTermValid.value) return;

  debounceTimer = setTimeout(handleSearch, 500);
};

const onEnter = () => {
  if (!isSearchTermValid.value) return;
  handleSearch();
};

const handleLineaChange = () => {
  sublinea.value = "";
  if (linea.value) {
    emit("loadSublineas", linea.value);
  }
  handleSearch();
};

const toggleStock = () => {
  soloConStock.value = !soloConStock.value;
  handleSearch();
};

const handleClear = () => {
  busqueda.value = "";
  linea.value = "";
  sublinea.value = "";
  color.value = "";
  categoria.value = "";
  almacen.value = "";
  soloConStock.value = true;
  advancedOpen.value = false;

  emit("clear");
};

const clearBusqueda = () => {
  busqueda.value = "";
  handleSearch();
  // Devolver el foco al campo para seguir escribiendo sin clic extra.
  nextTick(() => searchInput.value?.focus());
};

const onShortcut = (event: KeyboardEvent) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput.value?.focus();
    searchInput.value?.select();
  }
};

watch(busqueda, () => {
  scheduleSearch();
});

onMounted(() => {
  window.addEventListener("keydown", onShortcut);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onShortcut);
  if (debounceTimer) clearTimeout(debounceTimer);
});
</script>

<style scoped>
.searcher {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

/* ============ BUSCADOR PRINCIPAL ============ */
.search-field {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  height: 56px;
  padding: 0 1rem 0 1.1rem;
  background-color: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    background-color var(--transition-fast);
}

.search-field:focus-within {
  border-color: var(--c-primary);
  box-shadow: 0 0 0 3px rgba(59, 110, 92, 0.14);
}

/* Mientras busca, el campo sigue habilitado para poder corregir
   sin perder el foco. Solo se marca el icono como activo. */
.search-field.is-loading .search-field__icon {
  color: var(--c-primary);
}

.search-field__icon {
  font-size: 1.1rem;
  color: var(--text-muted);
  flex-shrink: 0;
}

.search-field__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  background: transparent;
  color: var(--text-strong);
  font-size: 1.02rem;
  font-weight: 400;
  outline: none;
}

.search-field__input::placeholder {
  color: var(--text-muted);
  opacity: 0.75;
}

.search-field__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: var(--border-radius-full);
  background-color: var(--surface-subtle);
  color: var(--text-muted);
  font-size: 0.72rem;
  flex-shrink: 0;
  transition: all var(--transition-fast);
}

.search-field__clear:hover {
  background-color: var(--border-subtle);
  color: var(--text-strong);
}

.search-field__kbd {
  flex-shrink: 0;
  padding: 0.2rem 0.45rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-sm);
  background-color: var(--surface-subtle);
  color: var(--text-muted);
  font-family: inherit;
  font-size: 0.68rem;
  font-weight: 500;
  line-height: 1.4;
}

.search-hint {
  margin: 0.35rem 0 0;
  color: var(--text-muted);
  font-size: 0.82rem;
}

/* ============ BARRA DE FILTROS ============ */
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.filter-bar__group {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
  min-width: 0;
}

.filter-bar__actions {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-left: auto;
}

/* ============ PILLS ============ */
.filter-pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  height: 34px;
  padding: 0 0.75rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-full);
  background-color: var(--surface-card);
  color: var(--text-base);
  font-size: 0.8rem;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.filter-pill > i {
  font-size: 0.82rem;
  color: var(--text-muted);
  transition: color var(--transition-fast);
}

.filter-pill:hover:not(:disabled) {
  border-color: var(--border-strong);
  color: var(--text-strong);
}

.filter-pill:hover:not(:disabled) > i {
  color: var(--text-strong);
}

.filter-pill.is-active {
  border-color: var(--c-primary);
  background-color: var(--c-primary-soft);
  color: var(--c-primary-dark);
}

.filter-pill.is-active > i {
  color: var(--c-primary);
}

.filter-pill:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.filter-pill--ghost {
  border-style: dashed;
}

.filter-pill--export {
  border-color: rgba(211, 47, 47, 0.35);
  color: var(--c-error);
}

.filter-pill--export > i {
  color: var(--c-error);
}

.filter-pill--export:hover:not(:disabled) {
  border-color: var(--c-error);
  color: var(--c-error);
}

.filter-pill--export:hover:not(:disabled) > i {
  color: var(--c-error);
}

.filter-pill__text {
  max-width: 13rem;
  overflow: hidden;
  text-overflow: ellipsis;
}

.filter-pill__chevron {
  font-size: 0.62rem !important;
  opacity: 0.7;
}

.filter-pill__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 0.28rem;
  border-radius: var(--border-radius-full);
  background-color: var(--c-primary);
  color: #fff;
  font-size: 0.66rem;
  font-weight: 600;
}

.filter-pill__select {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  border: none;
  background: transparent;
}

.filter-pill__select:disabled {
  cursor: not-allowed;
}

/* ============ PANEL AVANZADO ============ */
.advanced-panel {
  padding: 0.9rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  background-color: var(--surface-card);
}

.advanced-panel__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 0.85rem;
  align-items: start;
}

.advanced-field__label {
  display: block;
  margin-bottom: 0.3rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.advanced-field__hint {
  display: block;
  margin-top: 0.3rem;
  font-size: 0.7rem;
  color: var(--text-muted);
}

.advanced-field--action {
  align-self: end;
}

/* ============ CHIPS ACTIVOS ============ */
.active-filters {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  flex-wrap: wrap;
}

.active-filters__label {
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.active-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  max-width: 16rem;
  padding: 0.22rem 0.55rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-full);
  background-color: var(--surface-subtle);
  color: var(--text-base);
  font-size: 0.74rem;
  font-weight: 500;
  transition: all var(--transition-fast);
}

.active-chip span,
.active-chip {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.active-chip i {
  font-size: 0.62rem;
  color: var(--text-muted);
}

.active-chip:hover:not(:disabled) {
  border-color: var(--c-error);
  color: var(--c-error);
}

.active-chip:hover:not(:disabled) i {
  color: var(--c-error);
}

.active-filters__clear {
  border: none;
  background: transparent;
  padding: 0.22rem 0.3rem;
  font-size: 0.74rem;
  font-weight: 600;
  color: var(--c-primary-dark);
}

.active-filters__clear:hover:not(:disabled) {
  color: var(--c-primary);
  text-decoration: underline;
}

/* ============ TRANSICIÓN DEL PANEL ============ */
.filter-panel-enter-active,
.filter-panel-leave-active {
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.filter-panel-enter-from,
.filter-panel-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

@media (max-width: 575.98px) {
  .search-field {
    height: 50px;
  }

  .filter-bar__actions {
    width: 100%;
    margin-left: 0;
  }

  .filter-pill__text {
    max-width: 8.5rem;
  }
}
</style>
