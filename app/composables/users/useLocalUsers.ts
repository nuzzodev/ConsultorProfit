import type { SafeUser } from '~~/shared/types'

export interface PaginationMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

interface UsersListResponse {
  success: boolean
  data: SafeUser[]
  pagination: PaginationMeta
}

interface UserDetailResponse {
  success: boolean
  data: SafeUser
}

export const useLocalUsers = () => {
  const users = ref<SafeUser[]>([])
  const user = ref<SafeUser | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Estado de paginación
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const totalPages = ref(1)
  const hasNext = ref(false)
  const hasPrev = ref(false)

  const search = ref<string>('')
  const sortBy = ref<string>('createdAt')
  const sortDir = ref<'asc' | 'desc'>('desc')

  // 1. Obtener usuarios paginados
  const fetchUsers = async (options?: {
    page?: number
    pageSize?: number
    search?: string
    sortBy?: string
    sortDir?: 'asc' | 'desc'
  }) => {
    loading.value = true
    error.value = null

    if (options?.page !== undefined) page.value = options.page
    if (options?.pageSize !== undefined) pageSize.value = options.pageSize
    if (options?.search !== undefined) search.value = options.search
    if (options?.sortBy !== undefined) sortBy.value = options.sortBy
    if (options?.sortDir !== undefined) sortDir.value = options.sortDir

    try {
      const response = await $fetch<UsersListResponse>('/api/users', {
        query: {
          page: page.value,
          pageSize: pageSize.value,
          search: search.value || undefined,
          sortBy: sortBy.value,
          sortDir: sortDir.value
        }
      })

      users.value = response.data

      const pag = response.pagination
      page.value = pag.page
      pageSize.value = pag.pageSize
      total.value = pag.total
      totalPages.value = pag.totalPages
      hasNext.value = pag.hasNext
      hasPrev.value = pag.hasPrev
    } catch (err: any) {
      error.value =
        err?.data?.message || err?.message || 'Error al obtener usuarios'
      users.value = []
      total.value = 0
      totalPages.value = 1
      hasNext.value = false
      hasPrev.value = false
    } finally {
      loading.value = false
    }
  }

  // 2. Cambiar de página
  const goToPage = async (newPage: number) => {
    if (newPage < 1 || newPage > totalPages.value) return
    await fetchUsers({ page: newPage })
  }

  // 3. Búsqueda
  const setSearch = async (value: string) => {
    search.value = value
    await fetchUsers({ page: 1, search: value })
  }

  // 4. Cambiar orden
  const setSort = async (key: string, dir: 'asc' | 'desc') => {
    await fetchUsers({ page: 1, sortBy: key, sortDir: dir })
  }

  // 5. Obtener detalle de un usuario por ID
  const fetchUserById = async (id: string) => {
    loading.value = true
    error.value = null

    try {
      const response = await $fetch<UserDetailResponse>(`/api/users/${id}`)
      user.value = response.data
    } catch (err: any) {
      error.value =
        err?.data?.message ||
        err?.message ||
        'Error al obtener la información del usuario'
      user.value = null
    } finally {
      loading.value = false
    }
  }

  // 6. Activar usuario
  const activateUser = async (id: string): Promise<boolean> => {
    loading.value = true
    error.value = null

    try {
      await $fetch(`/api/users/${id}/activate`, { method: 'PATCH' })
      return true
    } catch (err: any) {
      error.value =
        err?.data?.message || err?.message || 'No se pudo activar el usuario'
      return false
    } finally {
      loading.value = false
    }
  }

  // 7. Desactivar usuario
  const deactivateUser = async (id: string): Promise<boolean> => {
    loading.value = true
    error.value = null

    try {
      await $fetch(`/api/users/${id}`, { method: 'DELETE' })
      return true
    } catch (err: any) {
      error.value =
        err?.data?.message || err?.message || 'No se pudo desactivar el usuario'
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    // Datos
    users,
    user,
    loading,
    error,
    // Paginación
    page,
    pageSize,
    total,
    totalPages,
    hasNext,
    hasPrev,
    search,
    sortBy,
    sortDir,
    // Acciones
    fetchUsers,
    goToPage,
    setSearch,
    setSort,
    fetchUserById,
    activateUser,
    deactivateUser
  }
}