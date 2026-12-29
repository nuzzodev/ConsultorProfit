<!-- app/pages/reports/vendidas.vue -->
<template>
  <div>
    <app-header>
      <template #title>
        <i class="bi bi-file-earmark-bar-graph me-2"></i>
        Análisis de Ventas y Stock
      </template>
      <template #subtitle>
        Sube el reporte de ventas para generar el análisis trimestral
      </template>
    </app-header>

    <div class="page-container page-container--narrow">
      <div class="row justify-content-center">
        <div class="col-lg-10">
          <!-- Card principal -->
          <div class="card shadow-sm mb-4">
            <div class="card-header py-3">
              <h5 class="mb-0 fw-bold">
                <i class="bi bi-cloud-upload me-2 text-primary"></i>
                Cargar Reporte PDF
              </h5>
            </div>

            <div class="card-body p-4">
              <!-- Instrucciones -->
              <div class="alert alert-info d-flex align-items-start mb-4">
                <i class="bi bi-info-circle-fill fs-5 me-3 mt-1"></i>
                <div>
                  <strong class="d-block mb-1">¿Cómo funciona?</strong>
                  <ol class="mb-0 ps-3 small">
                    <li>
                      Sube el reporte
                      <strong>"Artículos con más ventas"</strong> en formato PDF
                      exportado desde tu sistema de gestión.
                    </li>
                    <li>
                      El sistema extraerá los códigos y las unidades vendidas.
                    </li>
                    <li>
                      Consultará el stock actual y el stock en tránsito (almacén
                      90).
                    </li>
                    <li>
                      Calculará el promedio trimestral y el stock necesario.
                    </li>
                    <li>
                      Descargarás el análisis en PDF o Excel según prefieras.
                    </li>
                  </ol>
                </div>
              </div>

              <!-- Zona de carga reutilizable -->
              <UiUploadZone
                v-model="selectedFile"
                accept="application/pdf,.pdf"
                :max-size="MAX_SIZE"
                :disabled="processing"
                :error="errorMessage"
                icon="bi bi-file-earmark-pdf"
                icon-color="text-danger"
                file-icon="bi bi-file-earmark-pdf-fill"
                file-icon-color="text-danger"
                placeholder-title="Arrastra el PDF aquí"
                placeholder-subtitle="o haz click para seleccionar"
                max-size-label="Máximo 5MB"
                @error="errorMessage = $event"
                @select="onFileSelected"
                @clear="onFileCleared"
              />

              <!-- Error -->
              <div
                v-if="errorMessage"
                class="alert alert-danger mt-3 d-flex align-items-center"
              >
                <i class="bi bi-exclamation-octagon-fill fs-5 me-2"></i>
                <span>{{ errorMessage }}</span>
              </div>

              <!-- Botones de procesar -->
              <div
                v-if="selectedFile"
                class="mt-4 d-flex gap-2 justify-content-end flex-wrap"
              >
                <button
                  class="btn btn-outline-danger btn-lg px-4 fw-bold"
                  :disabled="processing"
                  @click="processReport('pdf')"
                >
                  <UiInlineLoader
                    v-if="processing && currentFormat === 'pdf'"
                    size="sm"
                    class="me-2"
                  />
                  <i v-else class="bi bi-file-earmark-pdf-fill me-2"></i>
                  {{
                    processing && currentFormat === "pdf"
                      ? "Procesando..."
                      : "Generar PDF"
                  }}
                </button>
                <button
                  class="btn btn-success btn-lg px-4 fw-bold"
                  :disabled="processing"
                  @click="processReport('xlsx')"
                >
                  <UiInlineLoader
                    v-if="processing && currentFormat === 'xlsx'"
                    size="sm"
                    class="me-2"
                  />
                  <i v-else class="bi bi-file-earmark-excel-fill me-2"></i>
                  {{
                    processing && currentFormat === "xlsx"
                      ? "Procesando..."
                      : "Generar Excel"
                  }}
                </button>
              </div>
            </div>
          </div>

          <!-- Resultado -->
          <div v-if="resultReady" class="card shadow-sm border-success">
            <div class="card-header bg-success text-white py-3">
              <h5 class="mb-0 fw-bold">
                <i class="bi bi-check-circle-fill me-2"></i>
                ¡Análisis Generado!
              </h5>
            </div>
            <div class="card-body p-4 text-center">
              <i
                :class="
                  resultFormat === 'pdf'
                    ? 'bi bi-file-earmark-pdf-fill text-danger'
                    : 'bi bi-file-earmark-excel-fill text-success'
                "
                class="display-3 mb-3"
              ></i>
              <h6 class="fw-bold mb-3">
                Tu reporte
                {{ resultFormat === "pdf" ? "PDF" : "Excel" }} está listo
              </h6>
              <button
                :class="resultFormat === 'pdf' ? 'btn-danger' : 'btn-success'"
                class="btn btn-lg px-4 fw-bold"
                @click="downloadResult"
              >
                <i class="bi bi-download me-2"></i>
                Descargar {{ resultFormat === "pdf" ? "PDF" : "Excel" }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({
  middleware: ["auth", "role"],
  requiredPermission: "products:price:edit",
});

const MAX_SIZE = 5 * 1024 * 1024;

const selectedFile = ref<File | null>(null);
const processing = ref(false);
const currentFormat = ref<"pdf" | "xlsx">("pdf");
const errorMessage = ref("");
const resultReady = ref(false);
const resultBlob = ref<Blob | null>(null);
const resultFilename = ref("");
const resultFormat = ref<"pdf" | "xlsx">("pdf");

/* ============================================
   EVENTOS DE LA ZONA DE CARGA
   ============================================ */
const onFileSelected = () => {
  errorMessage.value = "";
  resultReady.value = false;
};

const onFileCleared = () => {
  errorMessage.value = "";
  resultReady.value = false;
};

/* ============================================
   PROCESAMIENTO
   ============================================ */
const processReport = async (format: "pdf" | "xlsx") => {
  if (!selectedFile.value) return;

  processing.value = true;
  currentFormat.value = format;
  errorMessage.value = "";
  resultReady.value = false;

  try {
    const formData = new FormData();
    formData.append("file", selectedFile.value);

    const response = await $fetch<Blob>(
      `/api/reports/vendidas/process?format=${format}`,
      {
        method: "POST",
        body: formData,
        responseType: "blob",
      },
    );

    resultBlob.value = response;
    resultFormat.value = format;
    resultFilename.value = `reporte_vendidas_${new Date().toISOString().slice(0, 10)}.${format}`;
    resultReady.value = true;

    await showSuccessAlert(
      "Análisis completado",
      `El reporte ${format === "pdf" ? "PDF" : "Excel"} se generó correctamente`,
    );
  } catch (error: any) {
    console.error("Error al procesar:", error);

    let message = "Error al procesar el reporte";
    if (error.data instanceof Blob) {
      try {
        const text = await error.data.text();
        const json = JSON.parse(text);
        message = json.statusMessage || json.message || message;
      } catch {}
    } else {
      message =
        error.data?.statusMessage ||
        error.data?.message ||
        error.message ||
        message;
    }

    errorMessage.value = message;
    await showErrorAlert("Error", message);
  } finally {
    processing.value = false;
  }
};

/* ============================================
   DESCARGA
   ============================================ */
const downloadResult = () => {
  if (!resultBlob.value) return;

  const url = URL.createObjectURL(resultBlob.value);
  const link = document.createElement("a");
  link.href = url;
  link.download = resultFilename.value;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
</script>
