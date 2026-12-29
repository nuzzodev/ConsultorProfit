export const useAudits = () => {
  const audits = ref<any[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  const fetchAudits = async (params?: Record<string, any>) => {
    loading.value = true;
    error.value = null;

    try {
      const response = await $fetch<any>('/api/audit', { query: params });


      if (Array.isArray(response)) {
        audits.value = response;
      } else if (Array.isArray(response?.data)) {
        audits.value = response.data;
      } else if (Array.isArray(response?.audits)) {
        audits.value = response.audits;
      } else if (Array.isArray(response?.items)) {
        audits.value = response.items;
      } else {
        audits.value = [];
      }
    } catch (err: any) {
      error.value = err?.data?.message || err?.message || 'Error al obtener registros de auditoría';
    } finally {
      loading.value = false;
    }
  };

  return {
    audits,
    loading,
    error,
    fetchAudits,
  };
};