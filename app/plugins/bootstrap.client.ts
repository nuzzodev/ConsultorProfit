// plugins/bootstrap.client.ts
import * as bootstrap from 'bootstrap'

export default defineNuxtPlugin(() => {
  return {
    provide: {
      bootstrap // Permite usar useNuxtApp().$bootstrap si necesitas instancias JS (Modales, Tooltips)
    }
  }
})