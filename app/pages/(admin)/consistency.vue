<!-- app/pages/(admin)/consistency.vue -->
<template>
  <div class="consistency-page">
    <AppHeader eyebrow="Administración">
      <template #title>Consistencia de datos</template>
      <template #subtitle>
        Verificación de integridad entre el sistema de origen y la base de datos local.
      </template>
    </AppHeader>

    <div class="page-container">
      <!-- Cargando estado inicial -->
      <template v-if="loading && !status">
        <div class="row g-3 mb-4">
          <div v-for="kpi in 3" :key="kpi" class="col-md-4">
            <div class="kpi-card kpi-card--skeleton">
              <UiSkeleton width="45%" height="0.7rem" class="mx-auto mb-2" />
              <UiSkeleton width="30%" height="1.8rem" class="mx-auto" />
            </div>
          </div>
        </div>
        <UiCardsSkeleton :cards="3" />
      </template>

      <template v-else>
        <!-- KPIs -->
        <div class="row g-3 mb-4">
          <div class="col-md-4">
            <div class="kpi-card">
              <p class="kpi-label">Total artículos</p>
              <p class="kpi-value">{{ status?.totalArticles || 0 }}</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="kpi-card kpi-success">
              <p class="kpi-label">Verificados</p>
              <p class="kpi-value">
                {{ (status?.totalArticles || 0) - (status?.orphans || 0) }}
              </p>
            </div>
          </div>
          <div class="col-md-4">
            <div
              class="kpi-card"
              :class="(status?.orphans || 0) > 0 ? 'kpi-danger' : 'kpi-success'"
            >
              <p class="kpi-label">Huérfanos</p>
              <p class="kpi-value">{{ status?.orphans || 0 }}</p>
            </div>
          </div>
        </div>

        <!-- Última verificación -->
        <div class="consistency-bar">
          <div>
            <p class="consistency-bar__label">Última verificación</p>
            <p class="consistency-bar__value">
              {{
                status?.lastVerification
                  ? formatDateTimeShort(status.lastVerification)
                  : "Nunca"
              }}
            </p>
          </div>

          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="verifying"
            @click="handleVerify"
          >
            <UiInlineLoader v-if="verifying" size="sm" />
            <i v-else class="bi bi-arrow-repeat me-1"></i>
            {{ verifying ? "Verificando…" : "Verificar ahora" }}
          </button>
        </div>

        <!-- Huérfanos -->
        <div v-if="orphans.length > 0">
          <div class="consistency-head">
            <h3 class="consistency-head__title">
              <i class="bi bi-exclamation-triangle-fill"></i>
              Registros huérfanos
              <span class="consistency-head__count">{{ orphans.length }}</span>
            </h3>
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm"
              @click="exportarPDF"
            >
              <i class="bi bi-file-earmark-pdf me-1"></i>
              Exportar PDF
            </button>
          </div>

          <div class="orphan-list">
            <div v-for="orphan in orphans" :key="orphan.id" class="orphan-card">
              <div class="orphan-card__top">
                <div class="orphan-card__codes">
                  <span class="orphan-code">{{ orphan.associationId }}</span>
                  <span class="orphan-price">
                    {{ formatUSD(orphan.price) }}
                  </span>
                </div>
                <small class="text-subtle">
                  <i class="bi bi-clock me-1"></i>
                  {{ formatDateTimeShort(orphan.orphanDetectedAt) }}
                </small>
              </div>
              <div class="orphan-card__meta">
                <small>
                  <i class="bi bi-person me-1"></i>
                  {{
                    orphan.userName
                      ? `${orphan.userName} ${orphan.userLastName || ""}`.trim()
                      : "N/A"
                  }}
                  <span class="mx-2">·</span>
                  <i class="bi bi-calendar me-1"></i>
                  {{ formatDateTimeShort(orphan.lastModAt) }}
                </small>
              </div>
            </div>
          </div>
        </div>

        <!-- Sin huérfanos -->
        <div v-else class="empty-state">
          <i class="bi bi-check-circle empty-state__icon text-success"></i>
          <p class="empty-state__title text-success">¡Todo en orden!</p>
          <p class="text-subtle small mb-0">
            No hay registros huérfanos en este momento.
          </p>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { formatUSD, formatDateTimeShort } from "~/utils/formatters";

definePageMeta({
  middleware: ["auth", "role"],
  requiredPermission: "consistency:manage",
});

const { status, orphans, loading, verifying, verify, loadAll } =
  useConsistency();

const handleVerify = async () => {
  try {
    const result = await verify();

    if (result) {
      await showSuccessAlert(
        "Verificación completada",
        `Total: ${result.total} | Huérfanos: ${result.orphans} | Duración: ${result.duration}`,
      );
    }
  } catch {
    await showErrorAlert("Error", "No se pudo completar la verificación");
  }
};

const exportarPDF = () => {
  window.open("/api/consistency/exportar/pdf", "_blank");
};

onMounted(() => {
  loadAll();
});
</script>

<style scoped>
.consistency-page {
  min-height: 100%;
}

/* ============ KPIs ============ */
.kpi-card {
  padding: 1.15rem 1.25rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  background-color: var(--surface-card);
  text-align: center;
}

.kpi-card--skeleton {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 104px;
  justify-content: center;
}

.kpi-card.kpi-success {
  border-color: var(--c-success-border-soft);
  background-color: var(--c-success-soft);
}

.kpi-card.kpi-danger {
  border-color: var(--c-error-border-soft);
  background-color: var(--c-error-soft);
}

.kpi-label {
  margin: 0 0 0.4rem;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.kpi-value {
  margin: 0;
  font-size: 1.9rem;
  font-weight: 600;
  line-height: 1;
  color: var(--text-strong);
  font-variant-numeric: tabular-nums;
}

/* ============ BARRA DE ESTADO ============ */
.consistency-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  padding: 1rem 1.25rem;
  margin-bottom: 1.25rem;
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-lg);
  background-color: var(--surface-card);
}

.consistency-bar__label {
  margin: 0 0 0.1rem;
  font-size: 0.7rem;
  font-weight: 600;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  color: var(--text-muted);
}

.consistency-bar__value {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-strong);
}

/* ============ CABECERA DE HUÉRFANOS ============ */
.consistency-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 0.85rem;
}

.consistency-head__title {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--text-strong);
}

.consistency-head__title i {
  color: var(--c-warning);
}

.consistency-head__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 0.35rem;
  border-radius: var(--border-radius-full);
  background-color: var(--c-warning-soft);
  color: var(--c-warning);
  font-size: 0.7rem;
  font-weight: 600;
}

/* ============ TARJETAS HUÉRFANAS ============ */
.orphan-list {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.orphan-card {
  padding: 0.9rem 1.1rem;
  border: 1px solid var(--c-warning-border-soft);
  border-radius: var(--border-radius-md);
  background-color: var(--c-warning-soft);
}

.orphan-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.orphan-card__codes {
  display: inline-flex;
  align-items: baseline;
  gap: 0.85rem;
}

.orphan-code {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-strong);
  letter-spacing: 0.02em;
}

.orphan-price {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--c-success);
}

.orphan-card__meta {
  margin-top: 0.45rem;
  padding-top: 0.45rem;
  border-top: 1px dashed var(--c-warning-border-soft);
  color: var(--text-muted);
}
</style>
