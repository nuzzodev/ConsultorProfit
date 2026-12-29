<!-- components/app/DolarFloatingBadge.vue -->
<template>
  <!-- Solo visible en pantallas grandes (lg y superior) -->
  <div class="d-none d-lg-block position-fixed bottom-0 end-0 p-3 z-3">
    <button
      type="button"
      class="btn btn-dark shadow-lg rounded-pill d-flex align-items-center gap-2 px-3 py-2 border border-secondary border-opacity-25"
      @click="mostrarDetalles"
    >
      <span class="badge bg-success rounded-circle p-2">
        <i class="bi bi-currency-dollar"></i>
      </span>
      <div class="text-start leading-tight">
        <small class="d-block text-secondary fs-7">Tasa Oficial</small>
        <strong class="fs-6 text-light" v-if="pending"> Cargando... </strong>
        <strong class="fs-6 text-light" v-else-if="data?.promedio">
          Bs. {{ formatearMonto(data.promedio) }}
        </strong>
        <strong class="fs-6 text-danger" v-else> N/D </strong>
      </div>
    </button>
  </div>
</template>

<script setup lang="ts">
// Instanciamos el composable de tu proyecto
const swal = useSwal();

// Consultamos nuestra API centralizada en server/api/dolar.get.ts
const { data, pending, refresh } = await useFetch("/api/dolar");

// Horarios de actualización definidos
const horariosHardcodeados = [
  "8:00 AM",
  "10:00 AM",
  "1:00 PM",
  "3:00 PM",
  "4:00 PM",
];

const formatearMonto = (valor: number) => {
  return new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
};

const formatearFecha = (fechaISO?: string | null) => {
  if (!fechaISO) return "No disponible";
  const fecha = new Date(fechaISO);
  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(fecha);
};

const mostrarDetalles = () => {
  const montoTexto = data.value?.promedio
    ? `Bs. ${formatearMonto(data.value.promedio)}`
    : "No disponible";

  const fechaTexto = formatearFecha(data.value?.fechaActualizacion);

  // Usamos la instancia devuelta por useSwal()
  swal
    .fire({
      title: "Información del Dólar",
      html: `
      <div class="text-start">
        <p class="fs-5 mb-2"><strong>Tasa Oficial BCV:</strong> <span class="text-success fw-bold">${montoTexto}</span></p>
        <p class="text-muted mb-3"><small><strong>Última actualización oficial:</strong> ${fechaTexto}</small></p>
        <hr />
        <p class="mb-1 text-secondary"><strong>Horarios habituales de actualización:</strong></p>
        <ul class="list-group list-group-flush mb-0">
          ${horariosHardcodeados.map((h) => `<li class="list-group-item py-1 bg-transparent">• ${h}</li>`).join("")}
        </ul>
      </div>
    `,
      icon: "info",
      confirmButtonText: "Entendido",
      showCancelButton: true,
      cancelButtonText: "Actualizar consulta",
      focusConfirm: false,
      customClass: {
        confirmButton: "btn btn-primary me-2",
        cancelButton: "btn btn-outline-secondary",
      },
      buttonsStyling: false,
    })
    .then((result) => {
      if (result.dismiss === swal.DismissReason.cancel) {
        refresh();
        swal.fire({
          toast: true,
          position: "bottom-end",
          icon: "success",
          title: "Tasa verificada",
          showConfirmButton: false,
          timer: 2000,
        });
      }
    });
};

onMounted(() => {
  setInterval(
    () => {
      refresh();
    },
    5 * 60 * 1000,
  );
});
</script>

<style scoped>
.fs-7 {
  font-size: 0.75rem;
}
</style>
