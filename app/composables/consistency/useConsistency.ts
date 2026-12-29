// app/composables/consistency/useConsistency.ts

/* ==========================================
   USE CONSISTENCY
   ==========================================
   Composable para interactuar con los endpoints
   de verificación de consistencia entre el sistema
   de origen y PostgreSQL.

   Responsabilidades:
   - Fetch de status (total, huérfanos, última verificación)
   - Fetch de lista de huérfanos
   - Ejecutar verificación manual
   ========================================== */

interface ConsistencyStatus {
  totalArticles: number;
  orphans: number;
  lastVerification: string | null;
}

interface OrphanRecord {
  id: number;
  associationId: string;
  price: string | number | null;
  orphanDetectedAt: string | null;
  lastModAt: string | null;
  userName?: string | null;
  userLastName?: string | null;
}

interface VerifyResponse {
  total: number;
  orphans: number;
  duration: string;
}

export const useConsistency = () => {
  const status = ref<ConsistencyStatus | null>(null);
  const orphans = ref<OrphanRecord[]>([]);
  const loading = ref(false);
  const verifying = ref(false);
  const error = ref<string | null>(null);

  /* ==========================================
     FETCH STATUS
     ========================================== */
  const fetchStatus = async (): Promise<void> => {
    try {
      const response = await $fetch<{ success: boolean; data: ConsistencyStatus }>(
        "/api/consistency/status",
      );
      if (response.success) {
        status.value = response.data;
      }
    } catch (err: any) {
      console.error("Error al cargar status:", err);
      error.value = err?.data?.message || err?.message || "Error al cargar status";
    }
  };

  /* ==========================================
     FETCH ORPHANS
     ========================================== */
  const fetchOrphans = async (limit: number = 100): Promise<void> => {
    try {
      const response = await $fetch<{ success: boolean; data: OrphanRecord[] }>(
        `/api/consistency/orphans?porPagina=${limit}`,
      );
      if (response.success) {
        orphans.value = response.data || [];
      }
    } catch (err: any) {
      console.error("Error al cargar huérfanos:", err);
      error.value = err?.data?.message || err?.message || "Error al cargar huérfanos";
    }
  };

  /* ==========================================
     VERIFY (ejecuta verificación manual)
     ========================================== */
  const verify = async (): Promise<VerifyResponse | null> => {
    verifying.value = true;
    error.value = null;

    try {
      const response = await $fetch<{
        success: boolean;
        data: VerifyResponse;
        message: string;
      }>("/api/consistency/check", { method: "POST" });

      if (response.success) {
        await Promise.all([fetchStatus(), fetchOrphans()]);
        return response.data;
      }
      return null;
    } catch (err: any) {
      const message =
        err?.data?.message || err?.message || "No se pudo completar la verificación";
      error.value = message;
      throw err;
    } finally {
      verifying.value = false;
    }
  };

  /* ==========================================
     LOAD ALL (carga inicial)
     ========================================== */
  const loadAll = async (): Promise<void> => {
    loading.value = true;
    error.value = null;
    try {
      await Promise.all([fetchStatus(), fetchOrphans()]);
    } finally {
      loading.value = false;
    }
  };

  return {
    // Estado
    status,
    orphans,
    loading,
    verifying,
    error,
    // Acciones
    fetchStatus,
    fetchOrphans,
    verify,
    loadAll,
  };
};