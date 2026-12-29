<!-- app/pages/gestion/articulos-masivo.vue -->
<template>
  <div class="bulk-page">
    <AppHeader eyebrow="Gestión">
      <template #title>Actualización masiva</template>
      <template #subtitle>
        Subí un Excel con precios actualizados. Solo se actualizan artículos
        existentes.
      </template>
    </AppHeader>

    <div class="page-container">
      <NuxtLink to="/gestion" class="back-link">
        <i class="bi bi-arrow-left"></i>
        Volver a gestión
      </NuxtLink>

    <!-- ==============================
         PASO 1: SUBIR ARCHIVO
         ============================== -->
    <div v-if="!result" class="card shadow-sm mb-4">
      <div class="card-body p-4">
        <h5 class="fw-bold mb-3">
          <i class="bi bi-1-circle-fill text-primary me-2"></i>
          Seleccionar archivo
        </h5>

        <!-- Formato esperado -->
        <div class="alert alert-info">
          <h6 class="fw-bold mb-2">
            <i class="bi bi-info-circle me-1"></i>
            Formato del Excel
          </h6>
          <ul class="mb-0 small">
            <li>Archivo <strong>.xlsx</strong></li>
            <li>Sin límite de filas: se procesa el archivo completo</li>
            <li>
              Columnas requeridas (en la fila 1):
              <code>co_art</code>, <code>precio_detal</code>,
              <code>precio_mayor</code>, <code>costo</code>
            </li>
            <li><strong>Código de artículo</strong>: obligatorio.</li>
            <li>
              <strong>Precios y costo</strong>: opcionales. Si vienen vacíos, no
              se modifican.
            </li>
            <li>
              Si hay <code>co_art</code> duplicados, no se procesa ninguno de
              ellos.
            </li>
          </ul>
        </div>

        <!-- Info de las hojas del Excel -->
        <div class="alert alert-secondary">
          <h6 class="fw-bold mb-2">
            <i class="bi bi-layers me-1"></i>
            Hojas del archivo
          </h6>
          <ul class="mb-0 small">
            <li>
              <strong>Artículos</strong>: es la hoja que se procesa. Trae los
              códigos y descripciones prellenados.
            </li>
            <li>
              <strong>Consulta</strong>: solo lectura. Muestra todos los
              artículos con sus precios y costo actuales para que puedas
              consultarlos sin salir del Excel.
            </li>
            <li><strong>Instrucciones</strong>: las reglas del formato.</li>
          </ul>
        </div>

        <!-- Botón descargar plantilla -->
        <div class="d-flex justify-content-end mb-3">
          <button
            type="button"
            class="btn btn-sm btn-outline-success fw-semibold"
            :disabled="downloadingTemplate"
            @click="downloadTemplate"
          >
            <UiInlineLoader
              v-if="downloadingTemplate"
              size="sm"
              class="me-1"
            />
            <i v-else class="bi bi-file-earmark-arrow-down me-1"></i>
            Descargar plantilla
          </button>
        </div>

        <!-- Zona de carga reutilizable -->
        <UiUploadZone
          v-model="selectedFile"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          :disabled="uploading"
          :error="uploadZoneError"
          icon="bi bi-file-earmark-excel"
          icon-color="text-success"
          file-icon="bi bi-file-earmark-excel-fill"
          file-icon-color="text-success"
          placeholder-title="Arrastra el Excel aquí"
          placeholder-subtitle="o haz click para seleccionar"
          max-size-label="Archivo Excel (.xlsx)"
          @error="uploadZoneError = $event"
          @select="uploadZoneError = null"
          @clear="uploadZoneError = null"
        />

        <!-- Error de la zona de carga -->
        <div
          v-if="uploadZoneError"
          class="alert alert-danger mt-3 d-flex align-items-center"
        >
          <i class="bi bi-exclamation-octagon-fill fs-5 me-2"></i>
          <span>{{ uploadZoneError }}</span>
        </div>

        <!-- Botones -->
        <div class="d-flex gap-3 justify-content-end mt-4">
          <button
            type="button"
            class="btn btn-secondary"
            :disabled="uploading || !selectedFile"
            @click="clearFile"
          >
            Limpiar
          </button>
          <button
            type="button"
            class="btn btn-primary fw-bold"
            :disabled="!selectedFile || uploading"
            @click="handleUpload"
          >
            <UiInlineLoader v-if="uploading" size="sm" class="me-2" />
            <i v-else class="bi bi-cloud-upload me-2"></i>
            {{ uploading ? "Procesando..." : "Procesar Excel" }}
          </button>
        </div>
      </div>
    </div>

    <!-- ==============================
         PASO 2: REPORTE
         ============================== -->
    <div v-else>
      <!-- Resumen general -->
      <div class="card shadow-sm mb-4">
        <div class="card-header py-3">
          <h5 class="fw-bold mb-0">
            <i class="bi bi-clipboard-check text-primary me-2"></i>
            Reporte de actualización
          </h5>
        </div>
        <div class="card-body p-4">
          <div class="row g-3 text-center">
            <div class="col-6 col-md">
              <div class="summary-stat">
                <div class="summary-stat__value">{{ result.total }}</div>
                <small class="summary-stat__label">Total</small>
              </div>
            </div>
            <div class="col-6 col-md">
              <div class="summary-stat summary-stat--success">
                <div class="summary-stat__value">
                  {{ result.updated.length }}
                </div>
                <small class="summary-stat__label">Actualizados</small>
              </div>
            </div>
            <div class="col-6 col-md">
              <div class="summary-stat summary-stat--warning">
                <div class="summary-stat__value">
                  {{ result.notFound.length }}
                </div>
                <small class="summary-stat__label">No existen</small>
              </div>
            </div>
            <div class="col-6 col-md">
              <div class="summary-stat summary-stat--info">
                <div class="summary-stat__value">
                  {{ result.duplicates.length }}
                </div>
                <small class="summary-stat__label">Duplicados</small>
              </div>
            </div>
            <div class="col-6 col-md">
              <div class="summary-stat summary-stat--danger">
                <div class="summary-stat__value">
                  {{ result.invalid.length }}
                </div>
                <small class="summary-stat__label">Inválidos</small>
              </div>
            </div>
            <div v-if="result.errors.length > 0" class="col-6 col-md">
              <div class="summary-stat summary-stat--danger">
                <div class="summary-stat__value">
                  {{ result.errors.length }}
                </div>
                <small class="summary-stat__label">Errores</small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Tabs por bucket -->
      <div class="card shadow-sm">
        <div class="card-header p-0">
          <ul class="nav nav-tabs nav-fill" role="tablist">
            <li class="nav-item" role="presentation">
              <button
                class="nav-link"
                :class="{ active: activeTab === 'updated' }"
                @click="activeTab = 'updated'"
              >
                <i class="bi bi-check-circle me-1"></i>
                Actualizados
                <span class="badge bg-success ms-1">
                  {{ result.updated.length }}
                </span>
              </button>
            </li>
            <li class="nav-item" role="presentation">
              <button
                class="nav-link"
                :class="{ active: activeTab === 'notFound' }"
                @click="activeTab = 'notFound'"
              >
                <i class="bi bi-question-circle me-1"></i>
                No existen
                <span class="badge bg-warning text-dark ms-1">
                  {{ result.notFound.length }}
                </span>
              </button>
            </li>
            <li class="nav-item" role="presentation">
              <button
                class="nav-link"
                :class="{ active: activeTab === 'duplicates' }"
                @click="activeTab = 'duplicates'"
              >
                <i class="bi bi-files me-1"></i>
                Duplicados
                <span class="badge bg-primary ms-1">
                  {{ result.duplicates.length }}
                </span>
              </button>
            </li>
            <li class="nav-item" role="presentation">
              <button
                class="nav-link"
                :class="{ active: activeTab === 'invalid' }"
                @click="activeTab = 'invalid'"
              >
                <i class="bi bi-exclamation-circle me-1"></i>
                Inválidos
                <span class="badge bg-danger ms-1">
                  {{ result.invalid.length }}
                </span>
              </button>
            </li>
            <li
              v-if="result.errors.length > 0"
              class="nav-item"
              role="presentation"
            >
              <button
                class="nav-link"
                :class="{ active: activeTab === 'errors' }"
                @click="activeTab = 'errors'"
              >
                <i class="bi bi-x-octagon me-1"></i>
                Errores
                <span class="badge bg-danger ms-1">
                  {{ result.errors.length }}
                </span>
              </button>
            </li>
          </ul>
        </div>

        <div class="card-body p-0">
          <!-- ACTUALIZADOS -->
          <div v-if="activeTab === 'updated'">
            <div
              v-if="result.updated.length === 0"
              class="text-center py-5 text-muted"
            >
              <i class="bi bi-inbox display-4 d-block mb-2"></i>
              No se actualizó ningún artículo
            </div>
            <div v-else class="table-responsive">
              <table class="table table-sm table-hover mb-0 align-middle">
                <thead class="table-light">
                  <tr>
                    <th class="fw-bold">Fila</th>
                    <th class="fw-bold">Código</th>
                    <th class="fw-bold text-end">Precio Detal</th>
                    <th class="fw-bold text-center">Detal actualizado</th>
                    <th class="fw-bold text-end">Precio Mayor</th>
                    <th class="fw-bold text-center">Mayor actualizado</th>
                    <th class="fw-bold text-end">Costo</th>
                    <th class="fw-bold text-center">Costo actualizado</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="item in result.updated"
                    :key="`u-${item.rowNumber}`"
                  >
                    <td class="text-muted">#{{ item.rowNumber }}</td>
                    <td class="fw-bold">{{ item.co_art }}</td>
                    <td class="text-end">
                      <span
                        v-if="item.priceTouched"
                        class="d-block text-muted small"
                      >
                        {{ formatUSD(item.priceBefore) }} →
                      </span>
                      <span :class="{ 'fw-semibold': item.priceTouched }">
                        {{ formatUSD(item.price) }}
                      </span>
                    </td>
                    <td class="text-center">
                      <i
                        v-if="item.priceTouched"
                        class="bi bi-check-circle-fill text-success"
                        title="El precio detal fue actualizado"
                      ></i>
                      <i
                        v-else
                        class="bi bi-dash-circle text-muted"
                        title="El precio detal no fue tocado"
                      ></i>
                    </td>
                    <td class="text-end">
                      <span
                        v-if="item.majorPriceTouched"
                        class="d-block text-muted small"
                      >
                        {{
                          item.majorPriceBefore != null
                            ? formatUSD(item.majorPriceBefore)
                            : "—"
                        }}
                        →
                      </span>
                      <span :class="{ 'fw-semibold': item.majorPriceTouched }">
                        {{
                          item.majorPrice != null
                            ? formatUSD(item.majorPrice)
                            : "—"
                        }}
                      </span>
                    </td>
                    <td class="text-center">
                      <i
                        v-if="item.majorPriceTouched"
                        class="bi bi-check-circle-fill text-success"
                        title="El mayor fue actualizado"
                      ></i>
                      <i
                        v-else
                        class="bi bi-dash-circle text-muted"
                        title="El mayor no fue tocado"
                      ></i>
                    </td>
                    <td class="text-end">
                      <span
                        v-if="item.costoTouched"
                        class="d-block text-muted small"
                      >
                        {{
                          item.costoBefore != null
                            ? formatUSD(item.costoBefore)
                            : "—"
                        }}
                        →
                      </span>
                      <span :class="{ 'fw-semibold': item.costoTouched }">
                        {{ item.costo != null ? formatUSD(item.costo) : "—" }}
                      </span>
                    </td>
                    <td class="text-center">
                      <i
                        v-if="item.costoTouched"
                        class="bi bi-check-circle-fill text-success"
                        title="El costo fue actualizado"
                      ></i>
                      <i
                        v-else
                        class="bi bi-dash-circle text-muted"
                        title="El costo no fue tocado"
                      ></i>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- NO EXISTEN -->
          <div v-if="activeTab === 'notFound'">
            <div
              v-if="result.notFound.length === 0"
              class="text-center py-5 text-muted"
            >
              <i class="bi bi-inbox display-4 d-block mb-2"></i>
              Todos los códigos existen en la base local
            </div>
            <div v-else class="table-responsive">
              <table class="table table-sm table-hover mb-0 align-middle">
                <thead class="table-light">
                  <tr>
                    <th class="fw-bold">Fila</th>
                    <th class="fw-bold">Código</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="item in result.notFound"
                    :key="`nf-${item.rowNumber}`"
                  >
                    <td class="text-muted">#{{ item.rowNumber }}</td>
                    <td class="fw-bold">{{ item.co_art }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- DUPLICADOS -->
          <div v-if="activeTab === 'duplicates'">
            <div
              v-if="result.duplicates.length === 0"
              class="text-center py-5 text-muted"
            >
              <i class="bi bi-inbox display-4 d-block mb-2"></i>
              No hay códigos duplicados en el Excel
            </div>
            <div v-else class="table-responsive">
              <table class="table table-sm table-hover mb-0 align-middle">
                <thead class="table-light">
                  <tr>
                    <th class="fw-bold">Fila</th>
                    <th class="fw-bold">Código</th>
                    <th class="fw-bold">Primera aparición</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="item in result.duplicates"
                    :key="`d-${item.rowNumber}`"
                  >
                    <td class="text-muted">#{{ item.rowNumber }}</td>
                    <td class="fw-bold">{{ item.co_art }}</td>
                    <td class="text-muted">#{{ item.firstSeenAtRow }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- INVÁLIDOS -->
          <div v-if="activeTab === 'invalid'">
            <div
              v-if="result.invalid.length === 0"
              class="text-center py-5 text-muted"
            >
              <i class="bi bi-inbox display-4 d-block mb-2"></i>
              No hay filas inválidas
            </div>
            <div v-else class="table-responsive">
              <table class="table table-sm table-hover mb-0 align-middle">
                <thead class="table-light">
                  <tr>
                    <th class="fw-bold">Fila</th>
                    <th class="fw-bold">Código</th>
                    <th class="fw-bold">Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="item in result.invalid"
                    :key="`i-${item.rowNumber}`"
                  >
                    <td class="text-muted">#{{ item.rowNumber }}</td>
                    <td class="fw-bold">{{ item.co_art ?? "—" }}</td>
                    <td class="text-danger small">{{ item.reason }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- ERRORES -->
          <div v-if="activeTab === 'errors'">
            <div
              v-if="result.errors.length === 0"
              class="text-center py-5 text-muted"
            >
              <i class="bi bi-inbox display-4 d-block mb-2"></i>
              No hubo errores al procesar
            </div>
            <div v-else class="table-responsive">
              <table class="table table-sm table-hover mb-0 align-middle">
                <thead class="table-light">
                  <tr>
                    <th class="fw-bold">Fila</th>
                    <th class="fw-bold">Código</th>
                    <th class="fw-bold">Error</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="item in result.errors"
                    :key="`e-${item.rowNumber}`"
                  >
                    <td class="text-muted">#{{ item.rowNumber }}</td>
                    <td class="fw-bold">{{ item.co_art }}</td>
                    <td class="text-danger small">{{ item.reason }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- Botón volver a subir -->
      <div class="d-flex justify-content-end mt-4">
        <button class="btn btn-primary fw-bold" @click="handleReset">
          <i class="bi bi-cloud-upload me-2"></i>
          Subir otro archivo
        </button>
      </div>
    </div>
  </div>
</div>
</template>

<script setup lang="ts">
import { formatUSD } from "~/utils/formatters";
import { useArticleBulkUpload } from "~/composables/articulos/useArticleBulkUpload";

definePageMeta({
  middleware: ["auth", "role"],
  requiredPermission: "products:price:edit",
});

const { uploading, result, uploadExcel, reset } = useArticleBulkUpload();

const selectedFile = ref<File | null>(null);
const uploadZoneError = ref<string | null>(null);
const downloadingTemplate = ref(false);
const activeTab = ref<
  "updated" | "notFound" | "duplicates" | "invalid" | "errors"
>("updated");

/* ============================================
   PLANTILLA
   ============================================ */
const downloadTemplate = async () => {
  downloadingTemplate.value = true;
  try {
    const response = await fetch("/api/articles/bulk-upsert/template", {
      method: "GET",
    });

    if (!response.ok) {
      if (response.status === 401) {
        navigateTo("/login");
        return;
      }
      throw new Error("Error al descargar la plantilla");
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "plantilla_actualizacion_articulos.xlsx";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err: any) {
    console.error("Error al descargar plantilla:", err);
    await showErrorAlert("Error", "No se pudo descargar la plantilla.");
  } finally {
    downloadingTemplate.value = false;
  }
};

/* ============================================
   PROCESAMIENTO
   ============================================ */
const clearFile = () => {
  selectedFile.value = null;
  uploadZoneError.value = null;
};

const handleUpload = async () => {
  if (!selectedFile.value) return;

  try {
    await uploadExcel(selectedFile.value);
    activeTab.value = "updated";

    // Si NO hay updated pero sí otros buckets, mostrar el primero con datos
    const r = result.value;
    if (r && r.updated.length === 0) {
      if (r.notFound.length > 0) activeTab.value = "notFound";
      else if (r.duplicates.length > 0) activeTab.value = "duplicates";
      else if (r.invalid.length > 0) activeTab.value = "invalid";
      else if (r.errors.length > 0) activeTab.value = "errors";
    }

    await showSuccessAlert(
      "Proceso completado",
      "El Excel fue procesado correctamente.",
    );
  } catch (err: any) {
    const msg =
      err?.data?.message || err?.message || "No se pudo procesar el Excel.";
    await showErrorAlert("Error al procesar", msg);
  }
};

const handleReset = () => {
  reset();
  clearFile();
  activeTab.value = "updated";
};
</script>

<style scoped>
.bulk-page {
  min-height: 100%;
}

.back-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 1.1rem;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--text-muted);
  transition: color var(--transition-fast);
}

.back-link:hover {
  color: var(--c-primary);
}

/* ============ RESUMEN ============ */
.summary-stat {
  padding: 0.9rem 0.75rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-md);
  background-color: var(--surface-subtle);
  text-align: center;
}

.summary-stat__value {
  font-size: 1.7rem;
  font-weight: 600;
  line-height: 1;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

.summary-stat__label {
  display: block;
  margin-top: 0.3rem;
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.summary-stat--success {
  border-color: var(--c-success-border-soft);
  background-color: var(--c-success-soft);
}

.summary-stat--success .summary-stat__value {
  color: var(--c-success);
}

.summary-stat--warning {
  border-color: var(--c-warning-border-soft);
  background-color: var(--c-warning-soft);
}

.summary-stat--warning .summary-stat__value {
  color: var(--c-warning);
}

.summary-stat--info {
  border-color: rgba(2, 136, 209, 0.3);
  background-color: rgba(2, 136, 209, 0.1);
}

.summary-stat--info .summary-stat__value {
  color: var(--c-info);
}

.summary-stat--danger {
  border-color: var(--c-error-border-soft);
  background-color: var(--c-error-soft);
}

.summary-stat--danger .summary-stat__value {
  color: var(--c-error);
}
</style>
