// app/composables/useSidebar.ts
//
// Estado del sidebar de escritorio. Se guarda en cookie para que el layout
// se renderice desde el servidor con el ancho correcto (sin saltos visuales).

export const useSidebar = () => {
  const collapsed = useCookie<boolean>("sidebar-collapsed", {
    default: () => false,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
  });

  const toggle = () => {
    collapsed.value = !collapsed.value;
  };

  return { collapsed, toggle };
};
