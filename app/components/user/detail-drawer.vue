<!-- app/components/user/detail-drawer.vue -->
<template>
  <UiDetailDrawer
    :model-value="modelValue"
    eyebrow="Detalle de usuario"
    :title="fullName"
    :subtitle="user?.roleName ? `Rol: ${user.roleName}` : 'Usuario del sistema'"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="loading" class="user-detail-skeleton" aria-hidden="true">
      <div class="user-detail-skeleton__head">
        <UiSkeleton variant="circle" width="72px" height="72px" />
        <div class="user-detail-skeleton__lines">
          <UiSkeleton width="55%" height="0.9rem" />
          <UiSkeleton width="35%" height="0.7rem" />
        </div>
      </div>
      <UiSkeleton
        v-for="row in 5"
        :key="row"
        width="100%"
        height="3.2rem"
      />
    </div>

    <div v-else-if="user" class="user-detail">
      <div class="user-detail__hero">
        <UiUserAvatar
          :user-id="user.id"
          :name="user.name"
          :last-name="user.lastName"
          :has-image="!!user.imgUrl"
          :version="user.updatedAt"
          size="lg"
        />
        <div class="min-w-0">
          <h3 class="user-detail__name">{{ fullName }}</h3>
          <div class="user-detail__badges">
            <span class="badge" :class="getRoleBadge(user.roleName)">
              {{ user.roleName }}
            </span>
            <span class="badge" :class="getActiveBadge(user.isActive)">
              {{ user.isActive ? "Activo" : "Inactivo" }}
            </span>
          </div>
        </div>
      </div>

      <dl class="user-detail__grid">
        <div class="user-detail__row">
          <dt>ID</dt>
          <dd>#{{ user.id }}</dd>
        </div>
        <div class="user-detail__row">
          <dt>Cédula</dt>
          <dd>{{ user.idCard }}</dd>
        </div>
        <div class="user-detail__row">
          <dt>Nombre</dt>
          <dd>{{ user.name }}</dd>
        </div>
        <div class="user-detail__row">
          <dt>Apellido</dt>
          <dd>{{ user.lastName }}</dd>
        </div>
        <div class="user-detail__row">
          <dt>Rol</dt>
          <dd class="text-capitalize">{{ user.roleName }}</dd>
        </div>
        <div class="user-detail__row">
          <dt>Estado</dt>
          <dd :class="user.isActive ? 'text-success' : 'text-danger'">
            {{ user.isActive ? "Activo" : "Inactivo" }}
          </dd>
        </div>
        <div class="user-detail__row">
          <dt>Creado</dt>
          <dd>{{ formatDateTimeMedium(user.createdAt) }}</dd>
        </div>
        <div class="user-detail__row">
          <dt>Actualizado</dt>
          <dd>{{ formatDateTimeMedium(user.updatedAt) }}</dd>
        </div>
      </dl>
    </div>

    <template #footer>
      <NuxtLink
        v-if="user"
        :to="`/users/${user.id}`"
        class="btn btn-primary w-100"
        @click="emit('update:modelValue', false)"
      >
        Ver ficha completa
        <i class="bi bi-arrow-right ms-1"></i>
      </NuxtLink>
    </template>
  </UiDetailDrawer>
</template>

<script setup lang="ts">
import { getRoleBadge, getActiveBadge } from "~/utils/badges";
import { formatDateTimeMedium } from "~/utils/formatters";

interface Props {
  modelValue: boolean;
  userId: number | null;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  "update:modelValue": [value: boolean];
}>();

const { user, loading, fetchUserById } = useLocalUsers();

const fullName = computed(() => {
  if (!user.value) return "Usuario";
  return `${user.value.name} ${user.value.lastName}`.trim();
});

const loadUser = async () => {
  if (!props.userId) return;
  await fetchUserById(String(props.userId));
};

watch(
  () => [props.modelValue, props.userId],
  ([isOpen]) => {
    if (isOpen) loadUser();
  },
  { immediate: true },
);
</script>

<style scoped>
.min-w-0 {
  min-width: 0;
}

.user-detail__hero {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid var(--border-subtle);
  margin-bottom: 0.75rem;
}

.user-detail__name {
  margin: 0 0 0.35rem;
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--text-strong);
  letter-spacing: -0.01em;
}

.user-detail__badges {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.user-detail__grid {
  margin: 0;
}

.user-detail__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.65rem 0;
  border-bottom: 1px solid var(--border-subtle);
}

.user-detail__row:last-child {
  border-bottom: none;
}

.user-detail__row dt {
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--text-muted);
}

.user-detail__row dd {
  margin: 0;
  font-size: 0.86rem;
  font-weight: 500;
  color: var(--text-strong);
  text-align: right;
  word-break: break-word;
}

.user-detail-skeleton {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.user-detail-skeleton__head {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.user-detail-skeleton__lines {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  flex: 1;
}
</style>
