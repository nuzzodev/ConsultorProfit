export default defineNuxtRouteMiddleware((to, from) => {
  const { user } = useAuth()
  
  // Si hay usuario, redirigir al home
  if (user.value) {
    return navigateTo('/')
  }
})