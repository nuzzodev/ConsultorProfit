<!-- app/pages/prices/[associationId]/index.vue -->
<template>
  <div class="price-page">
    <AppHeader eyebrow="Precios">
      <template #title>Editar precio</template>
      <template #subtitle>
        Actualizá los precios detal, mayor y costo del artículo.
      </template>
    </AppHeader>

    <div class="page-container page-container--narrow">
      <NuxtLink to="/" class="back-link">
        <i class="bi bi-arrow-left"></i>
        Volver al buscador
      </NuxtLink>

      <!-- Cargando -->
      <div v-if="loadingArticle" class="price-skeleton" aria-hidden="true">
        <div class="surface-card price-skeleton__hero">
          <UiSkeleton width="132px" height="132px" />
          <div class="price-skeleton__lines">
            <UiSkeleton width="55%" height="1rem" />
            <UiSkeleton width="35%" height="0.8rem" />
            <UiSkeleton width="70%" height="0.8rem" />
            <UiSkeleton width="45%" height="0.8rem" />
          </div>
        </div>
        <div class="surface-card price-skeleton__grid">
          <UiSkeleton
            v-for="row in 6"
            :key="row"
            width="100%"
            height="3.4rem"
          />
        </div>
      </div>

      <div v-else-if="errorArticle" class="alert alert-danger d-flex align-items-center">
        <i class="bi bi-exclamation-triangle-fill fs-4 me-3"></i>
        <div>
          <strong class="d-block">No se pudo cargar el artículo</strong>
          <p class="mb-0 small">{{ errorArticle }}</p>
        </div>
      </div>

      <div v-else-if="profitArticle" class="row">
        <div class="col-lg-10 mx-auto">
          <div class="card">
            <div class="card-header py-3">
              <h4 class="mb-0 fs-5">
                <i class="bi bi-cash-coin text-primary me-2"></i>
                Editar precio del artículo
              </h4>
            </div>

          <div class="card-body p-4">
            <!-- INFORMACIÓN DEL PRODUCTO -->
            <div class="mb-4">
              <h5 class="section-title">
                <i class="bi bi-box-seam me-2"></i>
                Información del Producto
              </h5>

              <div class="row g-3">
                <!-- IMAGEN -->
                <div class="col-md-4">
                  <div
                    class="info-card p-3 h-100 d-flex flex-column align-items-center justify-content-center"
                  >
                    <UiArticleImage
                      :association-id="profitArticle.co_art?.trim()"
                      :has-image="!!profitArticle.imgUrl"
                      :version="profitArticle.lastModAt"
                      size="lg"
                      :clickable="canEditPrice"
                      @click="openPhotoPicker"
                    />

                    <input
                      ref="photoInput"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      class="d-none"
                      @change="onPhotoSelected"
                    />

                    <div
                      v-if="canEditPrice"
                      class="d-flex gap-2 mt-3 justify-content-center"
                    >
                      <button
                        type="button"
                        class="btn btn-sm btn-outline-primary"
                        :disabled="uploading"
                        @click="openPhotoPicker"
                      >
                        <UiInlineLoader
                          v-if="uploading"
                          size="sm"
                          class="me-1"
                        />
                        <i v-else class="bi bi-camera me-1"></i>
                        {{ profitArticle.imgUrl ? "Cambiar" : "Subir" }}
                      </button>
                      <button
                        v-if="profitArticle.imgUrl"
                        type="button"
                        class="btn btn-sm btn-outline-danger"
                        :disabled="deleting"
                        @click="confirmDeletePhoto"
                      >
                        <UiInlineLoader
                          v-if="deleting"
                          size="sm"
                          class="me-1"
                        />
                        <i v-else class="bi bi-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>

                <!-- DATOS -->
                <div class="col-md-8">
                  <div class="row g-3">
                    <div class="col-md-12">
                      <div class="info-card p-3">
                        <label class="info-label">Código</label>
                        <span class="info-value">{{
                          profitArticle.co_art?.trim()
                        }}</span>
                      </div>
                    </div>

                    <div class="col-md-12">
                      <div class="info-card p-3">
                        <label class="info-label">Descripción</label>
                        <span class="info-value">{{
                          profitArticle.art_des
                        }}</span>
                      </div>
                    </div>

                    <div class="col-md-4">
                      <div class="info-card p-3">
                        <label class="info-label">Color</label>
                        <span class="info-value">{{
                          profitArticle.des_color || "-"
                        }}</span>
                      </div>
                    </div>

                    <div class="col-md-4">
                      <div class="info-card p-3">
                        <label class="info-label">Categoría</label>
                        <span class="info-value">{{
                          profitArticle.cat_des || "-"
                        }}</span>
                      </div>
                    </div>

                    <div class="col-md-4">
                      <div class="info-card p-3">
                        <label class="info-label">Stock Total</label>
                        <span class="info-value info-value--info">
                          {{ profitArticle.almacenamiento ?? 0 }}
                        </span>
                      </div>
                    </div>

                    <div class="col-md-6">
                      <div class="info-card p-3">
                        <label class="info-label">Línea</label>
                        <span class="info-value">{{
                          profitArticle.lin_des || "-"
                        }}</span>
                      </div>
                    </div>

                    <div class="col-md-6">
                      <div class="info-card p-3">
                        <label class="info-label">Sub-Línea</label>
                        <span class="info-value">{{
                          profitArticle.subl_des || "-"
                        }}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- PRECIOS ACTUALES -->
            <div class="mb-4">
              <h5 class="section-title">
                <i class="bi bi-tag me-2"></i>
                Precios Actuales
              </h5>

              <div class="row g-3">
                <div class="col-md-6">
                  <div class="info-card p-3">
                    <label class="info-label">Precio Detal</label>
                    <span class="info-value info-value--success">
                      {{ formatUSD(profitArticle.price) }}
                    </span>
                  </div>
                </div>

                <div class="col-md-6">
                  <div class="info-card p-3">
                    <label class="info-label">Mayor 1</label>
                    <span class="info-value info-value--warning">
                      {{
                        profitArticle.majorPrice != null
                          ? formatUSD(profitArticle.majorPrice)
                          : "Sin asignar"
                      }}
                    </span>
                  </div>
                </div>

                <!-- ✅ NUEVO: Costo -->
                <div class="col-md-6">
                  <div class="info-card p-3">
                    <label class="info-label">
                      <i class="bi bi-tags me-1"></i>
                      Costo
                    </label>
                    <span class="info-value">
                      {{
                        profitArticle.costo != null
                          ? formatUSD(profitArticle.costo)
                          : "Sin asignar"
                      }}
                    </span>
                  </div>
                </div>

                <div class="col-md-6">
                  <div class="info-card p-3">
                    <label class="info-label">Última Modificación</label>
                    <span class="info-value">
                      {{ formatDateTimeMedium(profitArticle.lastModAt) }}
                    </span>
                  </div>
                </div>

                <div class="col-md-12">
                  <div class="info-card p-3">
                    <label class="info-label">Modificado Por</label>
                    <span class="info-value text-capitalize">
                      {{ profitArticle.lastModByName || "No disponible" }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- FORMULARIO -->
            <div class="edit-section">
              <h5 class="section-title">
                <i class="bi bi-pencil-square me-2"></i>
                Editar Precios
              </h5>

              <form @submit.prevent="savePrice">
                <div class="row g-3">
                  <div class="col-md-4">
                    <label for="newPrice" class="form-label fw-bold">
                      Precio Detal <span class="text-danger">*</span>
                    </label>
                    <div class="input-group">
                      <span class="input-group-text">$</span>
                      <input
                        id="newPrice"
                        v-model.number="newPrice"
                        type="number"
                        class="form-control"
                        step="0.01"
                        min="0.01"
                        required
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <div class="col-md-4">
                    <label for="newMajorPrice" class="form-label fw-bold">
                      Mayor 1
                      <small class="text-muted fw-normal">(opcional)</small>
                    </label>
                    <div class="input-group">
                      <span class="input-group-text">$</span>
                      <input
                        id="newMajorPrice"
                        v-model.number="newMajorPrice"
                        type="number"
                        class="form-control"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                      />
                    </div>
                  </div>

                  <!-- ✅ NUEVO: Costo -->
                  <div class="col-md-4">
                    <label for="newCosto" class="form-label fw-bold">
                      Costo
                      <small class="text-muted fw-normal">(opcional)</small>
                    </label>
                    <div class="input-group">
                      <span class="input-group-text">$</span>
                      <input
                        id="newCosto"
                        v-model.number="newCosto"
                        type="number"
                        class="form-control"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                </div>

                <div v-if="priceError" class="text-danger mt-3 small fw-bold">
                  <i class="bi bi-exclamation-circle me-1"></i>
                  {{ priceError }}
                </div>

                <div class="alert alert-info mt-3">
                  <i class="bi bi-info-circle me-2"></i>
                  <div>
                    <strong>Precio Detal</strong> es obligatorio (mayor a 0).<br />
                    <strong>Mayor 1</strong> y <strong>Costo</strong> son
                    opcionales y pueden quedar vacíos.
                  </div>
                </div>

                <div class="d-flex gap-3 justify-content-end mt-3">
                  <button
                    type="button"
                    class="btn btn-secondary"
                    :disabled="saving"
                    @click="goBack"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    class="btn btn-primary"
                    :disabled="saving"
                  >
                    <UiInlineLoader v-if="saving" size="sm" class="me-2" />
                    {{ saving ? "Guardando..." : "Guardar Precios" }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
</template>

<script setup lang="ts">
import { formatUSD, formatDateTimeMedium } from "~/utils/formatters";
import { useArticleImage } from "../../../composables/articulos/useArticleImage";

definePageMeta({
  middleware: ["auth", "role"],
  requiredPermission: "products:price:edit",
});

const route = useRoute();
const router = useRouter();

const associationId = route.params.associationId as string;

const {
  article: profitArticle,
  loadingArticle,
  errorArticle,
  fetchArticleByCode,
} = useProfitArticles();

const { updateArticle } = useLocalArticles();

const newPrice = ref<number | null>(null);
const newMajorPrice = ref<number | null>(null);
const newCosto = ref<number | null>(null); // ✅ NUEVO
const saving = ref(false);
const priceError = ref("");

const { can } = usePermissions();
const { uploading, deleting, uploadArticleImage, deleteArticleImage } =
  useArticleImage();
const photoInput = ref<HTMLInputElement | null>(null);

const canEditPrice = computed(() => can("products:price:edit"));

const openPhotoPicker = () => {
  if (!canEditPrice.value) return;
  photoInput.value?.click();
};

const onPhotoSelected = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  input.value = "";

  const MAX = 5 * 1024 * 1024;
  if (file.size > MAX) {
    await showErrorAlert("Archivo muy grande", "El máximo permitido es 5 MB.");
    return;
  }
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) {
    await showErrorAlert("Formato no permitido", "Usá JPG, PNG o WEBP.");
    return;
  }

  try {
    await uploadArticleImage(associationId, file);
    await showSuccessAlert("¡Listo!", "Imagen actualizada correctamente.");
    await fetchArticleByCode(associationId);
  } catch (err: any) {
    const msg =
      err?.data?.statusMessage ||
      err?.data?.message ||
      err?.message ||
      "No se pudo subir la imagen.";
    await showErrorAlert("Error al subir", msg);
  }
};

const confirmDeletePhoto = async () => {
  const ok = await showConfirmAlert(
    "¿Quitar imagen?",
    "Se eliminará la imagen del artículo.",
    "Sí, quitar",
    "Cancelar",
  );
  if (!ok) return;

  try {
    await deleteArticleImage(associationId);
    await showSuccessAlert("¡Listo!", "Imagen eliminada correctamente.");
    await fetchArticleByCode(associationId);
  } catch (err: any) {
    const msg =
      err?.data?.statusMessage ||
      err?.data?.message ||
      err?.message ||
      "No se pudo eliminar la imagen.";
    await showErrorAlert("Error al eliminar", msg);
  }
};

watch(
  profitArticle,
  (art) => {
    if (!art) return;
    if (art.price != null) {
      newPrice.value =
        typeof art.price === "string" ? parseFloat(art.price) : art.price;
    }
    if (art.majorPrice != null) {
      newMajorPrice.value =
        typeof art.majorPrice === "string"
          ? parseFloat(art.majorPrice)
          : art.majorPrice;
    } else {
      newMajorPrice.value = null;
    }
    // ✅ NUEVO
    if (art.costo != null) {
      newCosto.value =
        typeof art.costo === "string" ? parseFloat(art.costo) : art.costo;
    } else {
      newCosto.value = null;
    }
  },
  { immediate: true },
);

const goBack = () => {
  router.push("/");
};

const savePrice = async () => {
  if (!newPrice.value || newPrice.value <= 0) {
    priceError.value = "El precio detal debe ser un número mayor a 0";
    return;
  }

  if (newMajorPrice.value != null && newMajorPrice.value < 0) {
    priceError.value = "El precio Mayor 1 no puede ser negativo";
    return;
  }

  if (newCosto.value != null && newCosto.value < 0) {
    priceError.value = "El costo no puede ser negativo";
    return;
  }

  saving.value = true;
  priceError.value = "";

  try {
    await updateArticle(associationId, {
      price: Number(newPrice.value),
      majorPrice:
        newMajorPrice.value != null ? Number(newMajorPrice.value) : null,
      cost: newCosto.value != null ? Number(newCosto.value) : null, // ✅ NUEVO
    });

    await showSuccessAlert(
      "¡Precios actualizados!",
      "Los precios han sido actualizados correctamente.",
    );

    router.push("/");
  } catch (err: any) {
    const errorMessage =
      err.data?.data?.message ||
      err.data?.message ||
      err.statusMessage ||
      "No se pudieron actualizar los precios";

    await showErrorAlert("Error al actualizar", errorMessage);
  } finally {
    saving.value = false;
  }
};

onMounted(async () => {
  try {
    await fetchArticleByCode(associationId);
  } catch {}
});
</script>

<style scoped>
.price-page {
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

.price-skeleton {
  display: flex;
  flex-direction: column;
  gap: 1.15rem;
}

.price-skeleton__hero {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  padding: 1.35rem 1.5rem;
}

.price-skeleton__lines {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  flex: 1;
}

.price-skeleton__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
  padding: 1.25rem 1.35rem;
}

@media (max-width: 575.98px) {
  .price-skeleton__hero {
    flex-direction: column;
    align-items: flex-start;
  }

  .price-skeleton__grid {
    grid-template-columns: 1fr;
  }
}
</style>
