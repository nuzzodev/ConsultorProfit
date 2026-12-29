type DateInput = string | Date | number | null | undefined;

/**
 * Formatea una fecha a la configuración local de Venezuela ('es-VE').
 *
 * Por defecto: fecha y hora completa (DD/MM/YYYY, hh:mm:ss a. m./p. m.)
 *
 * ⚠️ IMPORTANTE: si pasas `dateStyle` o `timeStyle`, NO se aplican
 * los defaults de day/month/year/hour/etc. porque Intl.DateTimeFormat
 * los considera mutuamente excluyentes.
 */
export const formatDate = (
  date: DateInput,
  options?: Intl.DateTimeFormatOptions,
): string => {
  if (!date) return "---";

  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) return "---";

  // Si el caller pidió dateStyle/timeStyle, respetamos SOLO eso.
  // Los defaults de abajo serían incompatibles.
  const usesStyle = !!(options?.dateStyle || options?.timeStyle);

  const finalOptions: Intl.DateTimeFormatOptions = usesStyle
    ? { ...options } // Solo lo que el caller pasó
    : {
        // Defaults completos
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
        ...options, // Permitir override parcial
      };

  return new Intl.DateTimeFormat("es-VE", finalOptions).format(parsedDate);
};

/**
 * Formatea únicamente la fecha (DD/MM/YYYY) sin hora.
 */
export const formatDateOnly = (date: DateInput): string => {
  return formatDate(date, {
    hour: undefined,
    minute: undefined,
    second: undefined,
    hour12: undefined,
  });
};

/**
 * Formatea únicamente la hora (hh:mm:ss a. m. / p. m.)
 */
export const formatTimeOnly = (date: DateInput): string => {
  return formatDate(date, {
    day: undefined,
    month: undefined,
    year: undefined,
  });

  
};
/**
 * Formato corto: fecha y hora compactas.
 * Ej: "20/09/26, 14:30"
 */
export const formatDateTimeShort = (date: DateInput): string => {
  if (!date) return "---";
  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) return "---";

  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(parsedDate);
};
// app/utils/formatters/date.ts (agregar al final)


export const formatDateTimeMedium = (date: DateInput): string => {
  if (!date) return "---";
  const parsedDate = new Date(date);
  if (isNaN(parsedDate.getTime())) return "---";

  return new Intl.DateTimeFormat("es-VE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsedDate);
};