<!-- app/pages/users/index.vue -->
<template>
  <div class="page-container">
    <!-- Buscador + herramientas -->
    <div class="users-toolbar">
      <div class="users-search">
        <i class="bi bi-search users-search__icon"></i>
        <input
          v-model="searchTerm"
          type="search"
          class="users-search__input"
          placeholder="Buscar por nombre, apellido o cédula…"
          autocomplete="off"
          :disabled="loading"
        />
        <button
          v-if="searchTerm"
          type="button"
          class="users-search__clear"
          title="Limpiar búsqueda"
          aria-label="Limpiar búsqueda"
          @click="clearSearch"
        >
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <div class="users-toolbar__tools">
        <span class="users-toolbar__total">
          <strong>{{ total }}</strong>
          {{ total === 1 ? "usuario" : "usuarios" }}
        </span>
        <UiViewSelector v-model="viewMode" storage-key="users-view-mode" />
      </div>
    </div>

    <!-- Cargando -->
    <template v-if="loading">
      <UiTableSkeleton v-if="viewMode === 'table'" :rows="8" :columns="6" />
      <UiCardsSkeleton v-else :cards="6" />
    </template>

    <!-- Error -->
    <div
      v-else-if="error"
      class="alert alert-danger d-flex align-items-center"
    >
      <i class="bi bi-exclamation-triangle-fill fs-4 me-3"></i>
      <div>
        <strong class="d-block">Error de comunicación</strong>
        <p class="mb-0 small">{{ error }}</p>
      </div>
    </div>

    <!-- Resultados -->
    <template v-else>
      <UiDynamicTable
        v-if="viewMode === 'table'"
        :columns="USER_TABLE_COLUMNS"
        :data="users"
        empty-message="No hay usuarios registrados"
        row-key="id"
        clickable
        @row-click="handleSelect"
      >
        <template #actions="{ row }">
          <button
            class="btn btn-sm btn-user-action"
            title="Ver detalle"
            aria-label="Ver detalle del usuario"
            @click="handleSelect(row)"
          >
            <i class="bi bi-arrow-right"></i>
          </button>
        </template>
      </UiDynamicTable>

      <UiDataCards
        v-else
        :data="users"
        title-key="name"
        :fields="USER_CARD_FIELDS"
        empty-message="No hay usuarios registrados"
        item-key="id"
        clickable
        @item-click="handleSelect"
      >
        <template #actions="{ item }">
          <button
            class="btn btn-sm btn-user-action"
            title="Ver detalle"
            aria-label="Ver detalle del usuario"
            @click.stop="handleSelect(item)"
          >
            <i class="bi bi-arrow-right"></i>
          </button>
        </template>
      </UiDataCards>

      <UiDataPagination
        v-if="totalPages > 1"
        :model-value="page"
        :total-pages="totalPages"
        aria-label="Paginación de usuarios"
        @update:model-value="goToPage"
      />
    </template>

    <!-- Drawer de detalle (escritorio) -->
    <UserDetailDrawer v-model="drawerOpen" :user-id="selectedUserId" />
  </div>
</template>

<script setup lang="ts">
import { USER_TABLE_COLUMNS, USER_CARD_FIELDS } from "~/composables/users";

definePageMeta({
  middleware: "auth",
});

const viewMode = ref<"table" | "cards">("table");
const isDesktop = ref(true);
const drawerOpen = ref(false);
const selectedUserId = ref<number | null>(null);
const searchTerm = ref("");
let searchTimer: ReturnType<typeof setTimeout> | null = null;

const { users, loading, error, page, total, totalPages, fetchUsers, goToPage, setSearch } =
  useLocalUsers();

const handleSelect = (user: any) => {
  if (isDesktop.value) {
    selectedUserId.value = Number(user.id);
    drawerOpen.value = true;
    return;
  }

  navigateTo(`/users/${user.id}`);
};

const clearSearch = () => {
  searchTerm.value = "";
  if (searchTimer) clearTimeout(searchTimer);
  setSearch("");
};

watch(searchTerm, (value) => {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    setSearch(value.trim());
  }, 350);
});

onMounted(async () => {
  isDesktop.value = window.matchMedia("(min-width: 992px)").matches;

  if (window.innerWidth < 768) {
    viewMode.value = "cards";
  }

  await fetchUsers({ page: 1, pageSize: 20 });
});

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<style scoped>
.users-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 1.15rem;
}

.users-search {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  flex: 1;
  min-width: 220px;
  max-width: 440px;
  height: 42px;
  padding: 0 0.85rem;
  background-color: var(--surface-card);
  border: 1px solid var(--border-subtle);
  border-radius: var(--border-radius-full);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.users-search:focus-within {
  border-color: var(--c-primary);
  box-shadow: 0 0 0 3px rgba(59, 110, 92, 0.13);
}

.users-search__icon {
  font-size: 0.9rem;
  color: var(--text-muted);
}

.users-search__input {
  flex: 1;
  min-width: 0;
  height: 100%;
  border: none;
  background: transparent;
  color: var(--text-strong);
  font-size: 0.88rem;
  outline: none;
}

.users-search__input::placeholder {
  color: var(--text-muted);
  opacity: 0.75;
}

.users-search__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 50%;
  background-color: var(--surface-subtle);
  color: var(--text-muted);
  font-size: 0.62rem;
  transition: all var(--transition-fast);
}

.users-search__clear:hover {
  color: var(--text-strong);
}

.users-toolbar__tools {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.users-toolbar__total {
  font-size: 0.8rem;
  color: var(--text-muted);
  white-space: nowrap;
}

.users-toolbar__total strong {
  color: var(--text-strong);
  font-weight: 600;
}

.btn-user-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid var(--border-subtle);
  border-radius: 50%;
  background-color: transparent;
  color: var(--text-muted);
  transition: all var(--transition-fast);
}

.btn-user-action:hover {
  border-color: var(--c-primary);
  background-color: var(--c-primary-soft);
  color: var(--c-primary);
}
</style>
