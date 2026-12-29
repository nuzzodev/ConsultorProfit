<!-- components/ui/DynamicTable.vue -->
<template>
  <div class="custom-table-card">
    <!-- Header opcional -->
    <div
      v-if="hasHeaderSlot"
      class="custom-table-header px-3 py-2 border-bottom"
    >
      <slot name="header" />
    </div>

    <div class="table-responsive">
      <table class="table custom-table mb-0 align-middle table-striped">
        <!-- Encabezado -->
        <thead class="table-header-styled">
          <tr>
            <th
              v-for="column in columns"
              :key="column.key"
              class="fw-bold text-uppercase"
              :class="getColumnClass(column)"
              :style="column.width ? { width: column.width } : undefined"
            >
              <div
                v-if="column.sortable"
                class="d-flex align-items-center gap-1 cursor-pointer user-select-none"
                @click="toggleSort(column.key)"
              >
                <span>{{ column.label }}</span>
                <i
                  v-if="sortKey === column.key"
                  :class="
                    sortDirection === 'asc' ? 'bi-arrow-up' : 'bi-arrow-down'
                  "
                  class="bi ms-1 active-sort-icon"
                ></i>
                <i
                  v-else
                  class="bi bi-arrow-down-up ms-1 cell-muted opacity-50"
                ></i>
              </div>
              <template v-else>
                {{ column.label }}
              </template>
            </th>

            <!-- Columna de acciones -->
            <th
              v-if="hasActionsSlot"
              class="fw-bold text-uppercase text-center"
            >
              <span class="visually-hidden">Acciones</span>
            </th>
          </tr>
        </thead>

        <!-- Cuerpo -->
        <tbody :key="animationKey">
          <tr
            v-for="(row, rowIndex) in data"
            :key="getRowKey(row, rowIndex)"
            class="animate__animated animate__fadeIn animate__faster table-row-animated"
            :style="{ animationDelay: `${rowIndex * 40}ms` }"
            :class="{ 'clickable-row': clickable }"
            @click="handleRowClick(row)"
          >
            <td
              v-for="column in columns"
              :key="column.key"
              :class="getColumnClass(column)"
            >
              <!-- Slot personalizado por columna -->
              <slot
                v-if="hasColumnSlot(column.key)"
                :name="`column-${column.key}`"
                :row="row"
                :value="getValue(row, column.key)"
                :index="rowIndex"
              />

              <!-- Renderizado por tipo -->
              <template v-else>
                <!-- Status Badge (componente) -->
                <StatusBadge
                  v-if="column.type === 'status-badge'"
                  :label="getValue(row, column.key)"
                  :variant="getBadgeClass(row, column)"
                />

                <!-- Badge (inline) -->
                <span
                  v-else-if="column.type === 'badge'"
                  class="badge custom-badge"
                  :class="getBadgeClass(row, column)"
                >
                  {{ getValue(row, column.key) }}
                </span>

                <!-- Código -->
                <span
                  v-else-if="column.type === 'code'"
                  class="badge custom-badge badge-code"
                >
                  {{ getValue(row, column.key) }}
                </span>

                <!-- Moneda -->
                <span
                  v-else-if="column.type === 'currency'"
                  class="fw-bold cell-strong font-monospace"
                >
                  {{ formatCurrency(getValue(row, column.key)) }}
                </span>

                <!-- Número -->
                <span
                  v-else-if="column.type === 'number'"
                  class="font-monospace"
                  :class="{ 'fw-bold cell-strong': column.bold }"
                >
                  {{ formatNumber(getValue(row, column.key)) }}
                </span>

                <!-- Fecha -->
                <span v-else-if="column.type === 'date'" class="text-nowrap">
                  {{ formatDate(getValue(row, column.key)) }}
                </span>

                <!-- Texto normal -->
                <span v-else :class="{ 'fw-bold cell-strong': column.bold }">
                  {{ getValue(row, column.key) }}
                </span>
              </template>
            </td>

            <!-- Slot de acciones -->
            <td v-if="hasActionsSlot" class="text-center" @click.stop>
              <slot name="actions" :row="row" :index="rowIndex" />
            </td>
          </tr>

          <!-- Estado vacío -->
          <tr v-if="data.length === 0">
            <td :colspan="totalColumns" class="text-center cell-muted py-5">
              <i class="bi bi-inbox display-4 d-block mb-3 cell-soft"></i>
              <p class="mb-0 fw-bold cell-strong fs-6">
                {{ emptyMessage || "Sin registros disponibles" }}
              </p>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Footer opcional -->
    <div v-if="hasFooterSlot" class="custom-table-footer px-3 py-2 border-top">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useSlots, watch } from "vue";
import StatusBadge from "~/components/ui/status-badge.vue";

export interface TableColumn {
  key: string;
  label: string;
  type?:
    | "text"
    | "badge"
    | "status-badge"
    | "code"
    | "currency"
    | "number"
    | "date";
  sortable?: boolean;
  bold?: boolean;
  align?: "start" | "center" | "end";
  width?: string;
  badgeClass?: (row: any) => string;
}

const props = defineProps<{
  columns: TableColumn[];
  data: any[];
  emptyMessage?: string;
  clickable?: boolean;
  rowKey?: string;
  sortKey?: string;
  sortDirection?: "asc" | "desc";
}>();

const emit = defineEmits<{
  "row-click": [row: any];
  sort: [key: string, direction: "asc" | "desc"];
}>();

const slots = useSlots();

const internalSortKey = ref("");
const internalSortDirection = ref<"asc" | "desc">("asc");

const animationKey = ref(0);

watch(
  () => props.data,
  () => {
    animationKey.value++;
  },
  { deep: false },
);

const sortKey = computed(() => props.sortKey || internalSortKey.value);
const sortDirection = computed(
  () => props.sortDirection || internalSortDirection.value,
);

const hasHeaderSlot = computed(() => !!slots.header);
const hasFooterSlot = computed(() => !!slots.footer);
const hasActionsSlot = computed(() => !!slots.actions);

const totalColumns = computed(() => {
  return props.columns.length + (hasActionsSlot.value ? 1 : 0);
});

const getValue = (obj: any, key: string) => {
  if (!obj) return undefined;
  return key.split(".").reduce((acc, part) => acc?.[part], obj);
};

const getRowKey = (row: any, index: number) => {
  if (props.rowKey && row) {
    const keyValue = getValue(row, props.rowKey);
    if (keyValue !== undefined && keyValue !== null) {
      return keyValue;
    }
  }
  return row?.id || index;
};

const getColumnClass = (column: TableColumn) => {
  const alignMap: Record<string, string> = {
    start: "text-start",
    center: "text-center",
    end: "text-end",
  };

  const classes = [alignMap[column.align || "start"]];

  if (column.width) {
    classes.push(`width-${column.width}`);
  }

  return classes.join(" ");
};

const hasColumnSlot = (key: string) => {
  return !!slots[`column-${key}`];
};

const getBadgeClass = (row: any, column: TableColumn) => {
  if (column.badgeClass) {
    return column.badgeClass(row);
  }

  const value = getValue(row, column.key);

  if (typeof value === "number") {
    return value > 0 ? "badge-success" : "badge-danger";
  }

  return "badge-default";
};

const toggleSort = (key: string) => {
  let newDirection: "asc" | "desc" = "asc";

  if (sortKey.value === key && sortDirection.value === "asc") {
    newDirection = "desc";
  }

  internalSortKey.value = key;
  internalSortDirection.value = newDirection;
  emit("sort", key, newDirection);
};

const handleRowClick = (row: any) => {
  if (props.clickable) {
    emit("row-click", row);
  }
};

const formatCurrency = (value: any) => {
  if (value === null || value === undefined) return "-";
  return new Intl.NumberFormat("es-VE", {
    style: "currency",
    currency: "VES",
  }).format(Number(value));
};

const formatNumber = (value: any) => {
  if (value === null || value === undefined) return "-";
  return new Intl.NumberFormat("es-VE").format(Number(value));
};

const formatDate = (value: any) => {
  if (!value) return "-";
  return new Intl.DateTimeFormat("es-VE", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(value));
};
</script>

<style scoped>
/* Encabezados de tabla más legibles */
:deep(.table-header-styled th) {
  font-size: 0.82rem;
  padding: 0.75rem 0.85rem;
  letter-spacing: 0.03em;
}

:deep(.custom-table td) {
  font-size: 0.95rem;
  padding: 0.7rem 0.85rem;
  line-height: 1.5;
  white-space: normal;
  overflow-wrap: break-word;
}

:deep(.custom-badge) {
  font-size: 0.85rem;
  font-weight: 600;
  padding: 0.35em 0.7em;
}

:deep(.badge-code) {
  font-size: 0.85rem;
  letter-spacing: 0.02em;
}

:deep(.font-monospace) {
  font-size: 0.95rem;
  letter-spacing: 0.01em;
}

:deep(td .fw-bold) {
  font-size: 0.95rem;
}

:deep(.btn-sm) {
  font-size: 0.85rem;
  padding: 0.3rem 0.6rem;
}

:deep(.active-sort-icon) {
  font-size: 0.8rem;
}

:deep(.bi-arrow-down-up) {
  font-size: 0.8rem;
}

:deep(.custom-table tr) {
  border-bottom-width: 1.5px;
}

:deep(.custom-table td p) {
  font-size: 1.05rem;
}

:deep(.table-row-animated) {
  opacity: 0;
  animation-fill-mode: both;
}

/* ============ HELPERS DE COLOR ADAPTATIVOS ============ */
.cell-strong {
  color: var(--c-negro-carbon);
}

.cell-muted {
  color: var(--c-gris-aluminio);
}

.cell-soft {
  color: var(--c-gris-antracita);
}
</style>
