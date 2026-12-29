<!-- app/pages/(admin)/audits.vue -->
<template>
  <div class="audits-page">
    <AppHeader eyebrow="Administración">
      <template #title>Auditoría</template>
      <template #subtitle>
        Registro de accesos y acciones realizadas en el sistema.
      </template>
    </AppHeader>

    <div class="page-container">
      <div class="audits-toolbar">
        <span class="audits-toolbar__total">
          <strong>{{ audits?.length || 0 }}</strong>
          {{ (audits?.length || 0) === 1 ? "registro" : "registros" }}
        </span>

        <div class="audits-toolbar__tools">
          <button
            type="button"
            class="toolbar-btn"
            :disabled="loading"
            title="Refrescar auditoría"
            aria-label="Refrescar auditoría"
            @click="fetchAudits()"
          >
            <i class="bi bi-arrow-clockwise" :class="{ spinning: loading }"></i>
          </button>

          <UiViewSelector v-model="viewMode" storage-key="audits-view-mode" />
        </div>
      </div>

      <!-- Cargando -->
      <template v-if="loading && (!audits || !audits.length)">
        <UiTableSkeleton v-if="viewMode === 'table'" :rows="9" :columns="5" />
        <UiCardsSkeleton v-else :cards="6" />
      </template>

      <!-- Error -->
      <div
        v-else-if="error"
        class="alert alert-danger d-flex align-items-center"
      >
        <i class="bi bi-exclamation-triangle-fill fs-4 me-3"></i>
        <div>
          <strong class="d-block">Error al cargar la auditoría</strong>
          <p class="mb-0 small">{{ error }}</p>
        </div>
      </div>

      <!-- Resultados -->
      <template v-else>
        <UiDynamicTable
          v-if="viewMode === 'table'"
          :columns="AUDIT_TABLE_COLUMNS"
          :data="audits || []"
          empty-message="No hay registros de auditoría almacenados"
          row-key="id"
        >
          <template #column-createdAt="{ row }">
            <span class="font-monospace text-nowrap small">
              {{ formatDate(row.createdAt) }}
            </span>
          </template>

          <template #column-user="{ row }">
            <div v-if="row.user" class="lh-sm">
              <span class="fw-semibold d-block text-strong">
                {{ row.user.name }} {{ row.user.lastName }}
              </span>
              <small class="text-subtle font-monospace">
                C.I. {{ row.user.idCard }}
              </small>
            </div>
            <span v-else class="text-subtle fst-italic">Sistema</span>
          </template>

          <template #column-origin="{ row }">
            <span class="font-monospace text-nowrap small">
              <i
                v-if="row.originType === 'Cloudflare'"
                class="bi bi-globe me-1"
              ></i>
              <i v-else class="bi bi-house-door me-1"></i>
              {{ row.ip }}
            </span>
          </template>
        </UiDynamicTable>

        <UiDataCards
          v-else
          :data="audits || []"
          title-key="path"
          :fields="AUDIT_CARD_FIELDS"
          empty-message="No hay registros de auditoría almacenados"
          item-key="id"
        >
          <template #field-createdAt="{ item }">
            <span class="font-monospace text-nowrap">
              {{ formatDate(item.createdAt) }}
            </span>
          </template>

          <template #field-user="{ item }">
            <span v-if="item.user" class="fw-semibold text-strong">
              {{ item.user.name }} {{ item.user.lastName }} ({{
                item.user.idCard
              }})
            </span>
            <span v-else class="text-subtle fst-italic">Sistema</span>
          </template>

          <template #field-origin="{ item }">
            <span class="font-monospace">
              <i
                v-if="item.originType === 'Cloudflare'"
                class="bi bi-globe me-1"
              ></i>
              <i v-else class="bi bi-house-door me-1"></i>
              {{ item.ip }} ({{ item.originType }})
            </span>
          </template>
        </UiDataCards>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { AUDIT_TABLE_COLUMNS, AUDIT_CARD_FIELDS } from "~/composables/audits";
import { formatDate } from "~/utils/formatters";

definePageMeta({
  middleware: ["auth", "role"],
  requiredPermission: "audit:view",
});

const viewMode = ref<"table" | "cards">("table");

const { audits, loading, error, fetchAudits } = useAudits();

onMounted(async () => {
  if (window.innerWidth < 768) {
    viewMode.value = "cards";
  }
  await fetchAudits();
});
</script>

<style scoped>
.audits-page {
  min-height: 100%;
}

.audits-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 1rem;
}

.audits-toolbar__total {
  font-size: 0.82rem;
  color: var(--text-muted);
}

.audits-toolbar__total strong {
  color: var(--text-strong);
  font-weight: 600;
}

.audits-toolbar__tools {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.toolbar-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--border-subtle);
  border-radius: 50%;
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
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
