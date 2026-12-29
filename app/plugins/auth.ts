export default defineNuxtPlugin(async () => {
  const { fetchUser } = useAuth()

  // Restaura la sesión en la fase inicial de carga (tanto SSR como cliente).
  // Reintenta una vez ante un fallo transitorio de la DB: un 500 puntual
  // ya no debe dejar la app "deslogueada" hasta recargar.
  await fetchUser({ retries: 1 })
})
