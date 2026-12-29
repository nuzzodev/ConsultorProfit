// composables/useDolar.ts
export const useDolar = () => {
  const { data, pending, refresh } = useFetch('/api/dolar')

  const tasa = computed(() => data.value?.promedio || 0)

  const calcularEnVES = (montoUSD: number | string) => {
    const valor = Number(montoUSD) || 0
    if (!tasa.value) return 'Bs. -'
    
    const totalVES = valor * tasa.value
    return new Intl.NumberFormat('es-VE', {
      style: 'currency',
      currency: 'VES',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(totalVES)
  }

  const formatDualPrice = (montoUSD: number | string) => {
    const valor = Number(montoUSD) || 0
    const usdFormateado = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(valor)

    if (!tasa.value) return `${usdFormateado} / -`

    const vesFormateado = new Intl.NumberFormat('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(valor * tasa.value)

    return `${usdFormateado} / ${vesFormateado} Bs`
  }

  return {
    dolarData: data,
    tasa,
    pending,
    refresh,
    calcularEnVES,
    formatDualPrice
  }
}