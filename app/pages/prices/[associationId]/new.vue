<!-- app/pages/prices/[associationId]/new.vue -->
<template>
  <div class="price-page">
    <AppHeader eyebrow="Precios">
      <template #title>Crear precio</template>
      <template #subtitle>
        Definí el precio detal, mayor y costo para este artículo.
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
                Crear precio del artículo
              </h4>
            </div>

          <div class="card-body p-4">
            <div class="mb-4">
              <h5 class="section-title">
                <i class="bi bi-box-seam me-2"></i>
                Información del Producto
              </h5>

              <div class="row g-3">
                <div class="col-md-6">
                  <div class="info-card p-3">
                    <label class="info-label">Código</label>
                    <span class="info-value">{{
                      profitArticle.co_art?.trim()
                    }}</span>
                  </div>
                </div>

                <div class="col-md-6">
                  <div class="info-card p-3">
                    <label class="info-label">Descripción</label>
                    <span class="info-value">{{ profitArticle.art_des }}</span>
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

            <div class="edit-section">
              <h5 class="section-title">
                <i class="bi bi-plus-circle me-2"></i>
                Establecer Precios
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
                    {{ saving ? "Guardando..." : "Crear Precios" }}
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
definePageMeta({
  middleware: ["auth", "role"],
  requiredPermission: "products:price:edit",
});

const route = useRoute();
const router = useRouter();

const associationId = route.params.associationId as string;

// ✅ Composable directo (mismo patrón que index.vue)
const {
  article: profitArticle,
  loadingArticle,
  errorArticle,
  fetchArticleByCode,
} = useProfitArticles();

const { createArticle } = useLocalArticles();

const newPrice = ref<number | null>(null);
const newMajorPrice = ref<number | null>(null);
const newCosto = ref<number | null>(null); // ✅ NUEVO
const saving = ref(false);
const priceError = ref("");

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
    await createArticle({
      associationId,
      price: Number(newPrice.value),
      majorPrice:
        newMajorPrice.value != null ? Number(newMajorPrice.value) : null,
      cost: newCosto.value != null ? Number(newCosto.value) : null, // ✅ NUEVO
    });

    await showSuccessAlert(
      "¡Precios creados!",
      "Los precios han sido creados correctamente.",
    );

    router.push("/");
  } catch (err: any) {
    const errorMessage =
      err.data?.data?.message ||
      err.data?.message ||
      err.statusMessage ||
      "No se pudieron crear los precios";

    await showErrorAlert("Error al crear", errorMessage);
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
  padding: 1.35rem 1.5rem;
}

.price-skeleton__lines {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.price-skeleton__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
  padding: 1.25rem 1.35rem;
}

@media (max-width: 575.98px) {
  .price-skeleton__grid {
    grid-template-columns: 1fr;
  }
}
</style>
