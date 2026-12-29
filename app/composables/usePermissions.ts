// app/composables/usePermissions.ts

import { hasPermission, type Permission } from '~~/shared/utils/permissions'

export const usePermissions = () => {
  const { user } = useAuth()
  
  const can = (permission: Permission): boolean => {
    return hasPermission(user.value?.role, permission)
  }
  
  return {
    can,
    role: computed(() => user.value?.role)
  }
}