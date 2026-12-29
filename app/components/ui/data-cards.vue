<!-- app/components/ui/DataCards.vue -->
<template>
  <div>
    <!-- Grid de cards -->
    <div class="row g-2 g-sm-3">
      <div
        v-for="(item, index) in data"
        :key="getItemKey(item, index)"
        class="col-12 col-md-6 col-lg-4 animate__animated animate__fadeInLeft animate__faster card-animated"
        :style="{ animationDelay: `${index * 40}ms` }"
      >
        <div
          class="card custom-data-card h-100 overflow-hidden"
          :class="{ 'cursor-pointer': clickable }"
          @click="handleItemClick(item)"
        >
          <div class="card-body p-3">
            <div class="d-flex justify-content-between align-items-start gap-2">
              <!-- Contenido principal -->
              <div class="flex-grow-1 min-w-0">
                <!-- Título principal -->
                <h6 class="card-title mb-2 fw-bold cell-strong text-break">
                  {{ getTitle(item) }}
                </h6>

                <!-- Campos configurados -->
                <div class="card-fields-grid">
                  <template v-for="field in visibleFields" :key="field.key">
                    <!-- Slot personalizado por campo -->
                    <slot
                      v-if="hasFieldSlot(field.key)"
                      :name="`field-${field.key}`"
                      :item="item"
                      :value="getValue(item, field.key)"
                      :field="field"
                    />

                    <!-- Status Badge (componente) -->
                    <UiStatusBadge
                      v-else-if="field.type === 'status-badge'"
                      :label="getValue(item, field.key)"
                      :variant="getBadgeClass(item, field)"
                    />

                    <!-- Badge personalizado -->
                    <span
                      v-else-if="field.type === 'badge'"
                      class="badge card-badge text-wrap text-break"
                      :class="getBadgeClass(item, field)"
                    >
                      <i v-if="field.icon" :class="field.icon" class="me-1"></i>
                      <span>{{ getValue(item, field.key) }}</span>
                    </span>

                    <!-- Código -->
                    <span
                      v-else-if="field.type === 'code'"
                      class="badge card-badge badge-code text-wrap text-break"
                    >
                      <i v-if="field.icon" :class="field.icon" class="me-1"></i>
                      <span>{{ getValue(item, field.key) }}</span>
                    </span>

                    <!-- Texto normal / Etiqueta generativa -->
                    <span
                      v-else
                      class="badge card-badge badge-text text-wrap text-break"
                    >
                      <i
                        v-if="field.icon"
                        :class="field.icon"
                        class="me-1 cell-soft"
                      ></i>
                      <span
                        v-if="field.label"
                        class="cell-soft fw-semibold me-1"
                      >
                        {{ field.label }}:
                      </span>
                      <span>{{ getValue(item, field.key) }}</span>
                    </span>
                  </template>
                </div>
              </div>

              <!-- Acciones -->
              <div
                v-if="$slots.actions"
                class="d-flex gap-1 flex-shrink-0 ms-1"
              >
                <slot name="actions" :item="item" :index="index" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Estado vacío -->
      <div v-if="data.length === 0" class="col-12">
        <div class="empty-state-card text-center py-5 px-3">
          <i class="bi bi-inbox display-4 d-block mb-3 cell-soft"></i>
          <p class="mb-0 fw-bold cell-strong fs-6">
            {{ emptyMessage || "Sin registros disponibles" }}
          </p>
        </div>
      </div>
    </div>

    <!-- Footer opcional -->
    <div v-if="$slots.footer" class="mt-3">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, useSlots } from "vue";

export interface CardField {
  key: string;
  label?: string;
  type?:
    | "text"
    | "badge"
    | "status-badge"
    | "code"
    | "currency"
    | "number"
    | "date";
  icon?: string;
  bold?: boolean;
  badgeClass?: (item: any) => string;
  visible?: boolean;
}

const props = defineProps<{
  data: any[];
  titleKey?: string;
  fields: CardField[];
  emptyMessage?: string;
  clickable?: boolean;
  itemKey?: string;
}>();

const emit = defineEmits<{
  "item-click": [item: any];
}>();

const slots = useSlots();

const hasFieldSlot = (key: string) => {
  return !!slots[`field-${key}`];
};

const visibleFields = computed(() => {
  return props.fields.filter((field) => field.visible !== false);
});

const getValue = (obj: any, key: string) => {
  if (!obj) return undefined;
  return key.split(".").reduce((acc, part) => acc?.[part], obj);
};

const getTitle = (item: any) => {
  if (props.titleKey) {
    return getValue(item, props.titleKey) || "Sin título";
  }
  return item.name || item.art_des || item.descripcion || "Sin título";
};

const getItemKey = (item: any, index: number) => {
  if (props.itemKey) {
    const keyValue = getValue(item, props.itemKey);
    if (keyValue !== undefined && keyValue !== null) {
      return keyValue;
    }
  }
  return item.id || index;
};

const getBadgeClass = (item: any, field: CardField) => {
  if (field.badgeClass) {
    return field.badgeClass(item);
  }
  const value = getValue(item, field.key);
  if (typeof value === "number") {
    return value > 0 ? "badge-success" : "badge-danger";
  }
  return "badge-default";
};

const handleItemClick = (item: any) => {
  if (props.clickable) {
    emit("item-click", item);
  }
};
</script>

<style scoped>
/* ============ CONTENEDOR DE CARD ============ */
.custom-data-card {
  background-color: var(--c-blanco-puro);
  border: 2px solid var(--c-gris-humo) !important;
  border-radius: var(--border-radius-md);
  transition: all var(--transition-fast);
}

.custom-data-card:hover {
  border-color: var(--c-gris-aluminio) !important;
  background-color: var(--c-blanco-hueso);
}

/* ============ TÍTULO ============ */
.card-title {
  font-size: 0.95rem;
  line-height: 1.35;
  font-weight: 700;
}

/* ============ GRID DE CAMPOS ============ */
.card-fields-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.5rem;
  align-items: center;
}

/* ============ BADGES DE CARD ============ */
.card-badge {
  font-weight: 600;
  font-size: 0.78rem;
  padding: 0.35em 0.65em;
  border-radius: var(--border-radius-sm);
  max-width: 100%;
  display: inline-flex;
  align-items: center;
  line-height: 1.25;
}

.badge-code {
  background-color: var(--c-gris-antracita);
  color: var(--c-blanco-puro);
}

.badge-text {
  background-color: var(--c-gris-humo);
  color: var(--c-negro-carbon);
  border: 1px solid var(--c-gris-aluminio);
}

/* ============ ESTADO VACÍO ============ */
.empty-state-card {
  background-color: var(--c-gris-humo);
  border: 2px dashed var(--c-gris-aluminio);
  border-radius: var(--border-radius-md);
}

/* ============ AJUSTES LOCALES ============ */
.custom-data-card .card-title {
  font-size: 1.1rem;
  line-height: 1.4;
}

.custom-data-card .card-badge {
  font-size: 0.8rem;
  padding: 0.4em 0.75em;
  line-height: 1.35;
}

.custom-data-card .card-badge i {
  font-size: 0.95rem;
}

.custom-data-card .badge-text .fw-semibold {
  font-size: 0.88rem;
}

.empty-state-card p {
  font-size: 1.05rem;
}

.empty-state-card i {
  font-size: 2.5rem;
}

.card-animated {
  opacity: 0;
  animation-fill-mode: both;
}

/* ============ HELPERS DE COLOR ADAPTATIVOS ============ */
.cell-strong {
  color: var(--c-negro-carbon);
}

.cell-muted {
  color: var(--c-gris-aluminio);
}

.cell-soft {
  color: var(--c-gris-antracita);
}
</style>
