// app/utils/bootstrap.ts

/* ==========================================
   HELPERS DE BOOTSTRAP
   ==========================================
   Wrappers para interactuar con los modales de
   Bootstrap 5 de forma segura (SSR-friendly).
   ========================================== */

/**
 * Obtiene (o crea) la instancia de un modal de Bootstrap.
 * Retorna null durante SSR (para no romper).
 *
 * @example
 * const modal = getBootstrapModal("#stockModal");
 * modal?.show();
 */
export const getBootstrapModal = (selector: string): any | null => {
  if (!import.meta.client) return null;

  const el = document.querySelector(selector);
  if (!el) return null;

  // @ts-ignore — $bootstrap viene del plugin
  const $bootstrap = useNuxtApp().$bootstrap;
  return $bootstrap?.Modal?.getOrCreateInstance(el) || null;
};

/**
 * Oculta un modal y navega a una ruta DESPUÉS de que se cierre
 * completamente. Útil para navegar sin dejar backdrop residual.
 *
 * @example
 * hideModalAndNavigate("#stockModal", "/prices/ART001");
 */
export const hideModalAndNavigate = (
  modalSelector: string,
  route: string,
): void => {
  if (!import.meta.client) return;

  const el = document.querySelector(modalSelector);
  const modal = getBootstrapModal(modalSelector);
  const router = useRouter();

  if (!el || !modal) {
    router.push(route);
    return;
  }

  const handleHidden = () => {
    el.removeEventListener("hidden.bs.modal", handleHidden);
    router.push(route);
  };

  el.addEventListener("hidden.bs.modal", handleHidden);
  modal.hide();
};

/**
 * Limpieza defensiva del DOM tras cerrar un modal.
 * Remueve backdrops huérfanos y restaura el scroll del body.
 * Debe llamarse en `onBeforeUnmount`.
 */
export const cleanupBootstrapModal = (): void => {
  if (!import.meta.client) return;

  document.body.classList.remove("modal-open");
  document.body.style.overflow = "";
  document.body.style.paddingRight = "";
  document.querySelectorAll(".modal-backdrop").forEach((el) => el.remove());
};