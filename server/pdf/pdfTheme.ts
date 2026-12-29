// server/pdf/pdfTheme.ts

/* ==========================================
   TEMA DE PDFs
   ==========================================
   Paleta de colores y dimensiones compartidas
   entre todos los reportes PDF.

   Los colores están en hex para PDFKit, pero
   conceptualmente coinciden con los tokens CSS
   de la app web (--verde-salvia-margen, etc.).
   ========================================== */

export const PDF_THEME = {
  /* ============ COLORES DE MARCA ============ */
  brandPrimary: "#3B6E5C",        // banner principal
  brandPrimaryDark: "#2F594A",    // texto destacado
  brandPrimaryMedium: "#6F5D4B",  // header de tabla
  brandPrimaryLight: "#F7F2EC",   // fondo de filas pares
  brandPrimarySoft: "#D8C9B8",    // subtítulo sobre banner
  brandPrimaryBorder: "#D8C9B8",  // bordes suaves

  /* ============ ESTADOS ============ */
  success: "#3B6E5C",
  successSoft: "#E8EFEC",
  error: "#B4483C",
  errorSoft: "#F9ECE9",
  errorText: "#7A2E27",
  warning: "#B07A3E",
  warningSoft: "#F7EFE4",

  /* ============ NEUTRALES ============ */
  white: "#ffffff",
  black: "#231F1D",
  gray: "#6F5D4B",
  grayLight: "#8C7862",
  graySoft: "#E2D6C8",

  /* ============ DIMENSIONES ============ */
  pageSize: "LETTER" as const,
  pageLayout: "landscape" as const,
  margin: 20,
  pageWidth: 752,     // LETTER landscape - 2*margin
  pageHeight: 575,    // punto de inicio del footer

  /* ============ TIPOGRAFÍA ============ */
  fontBold: "Helvetica-Bold",
  fontRegular: "Helvetica",
  fontSizeTitle: 20,
  fontSizeSubtitle: 11,
  fontSizeHeader: 12,
  fontSizeBody: 11,
  fontSizeSmall: 9,

  /* ============ LAYOUT ============ */
  rowHeightTable: 30,
  rowHeightCompact: 22,
  bannerHeight: 55,
} as const;