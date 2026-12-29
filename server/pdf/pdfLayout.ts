// server/pdf/pdfLayout.ts

import { PDF_THEME as T } from "./pdfTheme";
import { drawMagnifierIcon, formatDatePdf } from "./pdfBase";

/* ==========================================
   COMPONENTES DE LAYOUT
   ==========================================
   Bloques reutilizables: banner, KPIs, footer.
   ========================================== */

export interface BannerOptions {
  title: string;
  subtitle?: string;
  showDate?: boolean;
  /** Coordenada Y de inicio (default: 15) */
  y?: number;
  /** Alto del banner (default: 55) */
  height?: number;
}

/**
 * Dibuja el banner superior con la lupa, título, subtítulo
 * y fecha (opcional).
 *
 * @returns Coordenada Y donde terminó el banner.
 */
export const drawBanner = (
  doc: PDFKit.PDFDocument,
  options: BannerOptions,
): number => {
  const { title, subtitle, showDate = true, y = 15, height = T.bannerHeight } = options;

  // Fondo principal
  doc.rect(T.margin, y, T.pageWidth, height).fill(T.brandPrimary);

  // Icono de lupa
  const textStartX = drawMagnifierIcon(doc, T.margin + 8, y + 5, 45, T.white);

  // Título
  doc
    .fillColor(T.white)
    .font(T.fontBold)
    .fontSize(T.fontSizeTitle - 2)
    .text(title, textStartX, y + 10);

  // Subtítulo
  if (subtitle) {
    doc
      .fillColor(T.brandPrimarySoft)
      .font(T.fontRegular)
      .fontSize(T.fontSizeSubtitle - 1)
      .text(subtitle, textStartX, y + 32);
  }

  // Fecha a la derecha
  if (showDate) {
    doc
      .fillColor(T.white)
      .font(T.fontBold)
      .fontSize(T.fontSizeSubtitle - 1)
      .text(`FECHA: ${formatDatePdf()}`, 575, y + 20, {
        width: 180,
        align: "right",
      });
  }

  return y + height;
};

/* ============ KPI CARDS ============ */

export interface KpiCardOptions {
  x: number;
  y: number;
  width: number;
  height?: number;
  title: string;
  value: string;
  /** Color del borde (default: paleta de marca) */
  borderColor?: string;
  /** Color del fondo (default: paleta de marca) */
  bgColor?: string;
  /** Color del título (default: paleta de marca) */
  titleColor?: string;
}

/**
 * Dibuja una tarjeta KPI (título arriba, valor grande abajo).
 */
export const drawKpiCard = (
  doc: PDFKit.PDFDocument,
  options: KpiCardOptions,
): void => {
  const {
    x,
    y,
    width,
    height = 45,
    title,
    value,
    borderColor = T.brandPrimaryBorder,
    bgColor = T.brandPrimaryLight,
    titleColor = T.brandPrimaryDark,
  } = options;

  doc.rect(x, y, width, height).fillAndStroke(bgColor, borderColor);

  doc
    .fillColor(titleColor)
    .font(T.fontBold)
    .fontSize(T.fontSizeSmall)
    .text(title.toUpperCase(), x + 12, y + 6);

  doc
    .fillColor(T.black)
    .font(T.fontBold)
    .fontSize(16)
    .text(value, x + 12, y + 21);
};

/* ============ FOOTER ============ */

export interface FooterOptions {
  text?: string;
}

/**
 * Aplica el footer con paginación a todas las páginas buffereadas.
 * Debe llamarse DESPUÉS de agregar todo el contenido.
 */
export const applyFooter = (
  doc: PDFKit.PDFDocument,
  options: FooterOptions = {},
): void => {
  const { text = "Reporte Confidencial • Generado por Consultor de Precios" } = options;

  const range = doc.bufferedPageRange();

  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);

    // Línea superior del footer
    doc
      .moveTo(T.margin, T.pageHeight)
      .lineTo(T.pageWidth + T.margin, T.pageHeight)
      .strokeColor(T.brandPrimaryBorder)
      .lineWidth(0.5)
      .stroke();

    // Texto izquierdo
    doc
      .fillColor(T.grayLight)
      .font(T.fontRegular)
      .fontSize(T.fontSizeSmall)
      .text(text, T.margin, T.pageHeight + 5);

    // Paginación derecha
    doc
      .fillColor(T.gray)
      .font(T.fontBold)
      .fontSize(T.fontSizeSmall)
      .text(`Página ${i + 1} de ${range.count}`, 647, T.pageHeight + 5, {
        width: 125,
        align: "right",
      });
  }
};