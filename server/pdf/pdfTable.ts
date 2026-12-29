// server/pdf/pdfTable.ts

import { PDF_THEME as T } from "./pdfTheme";
import { formatNumberPdf } from "./pdfBase";

/* ==========================================
   HELPER DE TABLA
   ==========================================
   Dibuja tablas con header repetido por página,
   filas alternas y control de paginación.
   ========================================== */

export interface TableColumn {
  name: string;
  x: number;
  width: number;
  align?: "left" | "center" | "right";
  /** Función para formatear el valor de la celda */
  formatter?: (value: any, row: any) => string;
  /** Función para color de texto según la fila */
  colorFn?: (row: any) => string;
  /** Función para estilo bold */
  boldFn?: (row: any) => boolean;
  /** Recorta el texto con "…" si no entra en el ancho de la columna */
  ellipsis?: boolean;
}

export interface TableOptions<T> {
  columns: TableColumn[];
  rows: T[];
  /** Y donde empieza la tabla */
  startY: number;
  /** Alto de cada fila */
  rowHeight?: number;
  /** Cantidad de filas en la primera página (después del banner) */
  rowsFirstPage?: number;
  /** Cantidad de filas en páginas siguientes */
  rowsPerPage?: number;
  /** Color de fondo para filas alternas */
  alternateBgColor?: string;
  /** Color de fondo para filas "especiales" (ej: no encontrado) */
  specialRowFn?: (row: T) => { bg: string; textColor: string } | null;
}

/**
 * Recorta un texto para que quepa en `maxWidth`, agregando "…".
 * Requiere que la fuente y el tamaño ya estén aplicados al documento.
 */
const fitText = (
  doc: PDFKit.PDFDocument,
  text: string,
  maxWidth: number,
): string => {
  if (!text || doc.widthOfString(text) <= maxWidth) return text;

  const ellipsis = "…";
  let low = 0;
  let high = text.length;

  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    const candidate = text.slice(0, mid) + ellipsis;

    if (doc.widthOfString(candidate) <= maxWidth) low = mid;
    else high = mid - 1;
  }

  return text.slice(0, low) + ellipsis;
};

/**
 * Dibuja una tabla paginada con header repetido por página.
 */
export const drawTable = <T>(
  doc: PDFKit.PDFDocument,
  options: TableOptions<T>,
): void => {
  const {
    columns,
    rows,
    startY,
    rowHeight = T.rowHeightTable,
    rowsFirstPage = 8,
    rowsPerPage = 10,
    alternateBgColor = T.brandPrimaryLight,
    specialRowFn,
  } = options;

  // Header de tabla
  const drawHeader = (y: number): void => {
    doc.rect(T.margin, y, T.pageWidth, 28).fill(T.brandPrimaryMedium);

    doc.fillColor(T.white).font(T.fontBold).fontSize(T.fontSizeHeader);

    columns.forEach((col) => {
      doc.text(col.name, col.x + 5, y + 8, {
        width: col.width - 10,
        align: col.align || "left",
      });
    });
  };

  // Estado de paginación
  let currentY = startY;
  let itemsInPage = 0;
  let isFirstPage = true;
  let currentRowsPerPage = rowsFirstPage;

  drawHeader(currentY);
  currentY += 28;

  // Dibujar filas
  rows.forEach((row, index) => {
    // Paginación
    if (itemsInPage >= currentRowsPerPage) {
      doc.addPage({ size: T.pageSize, layout: T.pageLayout, margin: T.margin });
      currentY = T.margin;
      drawHeader(currentY);
      currentY += 28;
      itemsInPage = 0;
      isFirstPage = false;
      currentRowsPerPage = rowsPerPage;
    }

    // Fondo de la fila (alterno o especial)
    const special = specialRowFn ? specialRowFn(row) : null;
    if (special) {
      doc.rect(T.margin, currentY, T.pageWidth, rowHeight).fill(special.bg);
    } else if (index % 2 === 0) {
      doc.rect(T.margin, currentY, T.pageWidth, rowHeight).fill(alternateBgColor);
    } else {
      doc.rect(T.margin, currentY, T.pageWidth, rowHeight).fill(T.white);
    }

    // Línea divisoria
    doc
      .moveTo(T.margin, currentY + rowHeight)
      .lineTo(T.pageWidth + T.margin, currentY + rowHeight)
      .strokeColor(T.brandPrimaryBorder)
      .lineWidth(0.5)
      .stroke();

    // Celdas
    columns.forEach((col) => {
      const rawValue = (row as any)[col.name.toLowerCase()] ?? (row as any)[col.name] ?? "";
      const value = col.formatter ? col.formatter(rawValue, row) : String(rawValue);

      const color = special?.textColor || (col.colorFn ? col.colorFn(row) : T.black);
      const bold = col.boldFn ? col.boldFn(row) : false;

      doc
        .font(bold ? T.fontBold : T.fontRegular)
        .fontSize(T.fontSizeBody)
        .fillColor(color);

      const cellText = col.ellipsis
        ? fitText(doc, value, col.width - 10)
        : value;

      doc
        .text(cellText, col.x + 5, currentY + 9, {
          width: col.width - 10,
          align: col.align || "left",
          lineBreak: false,
        });
    });

    currentY += rowHeight;
    itemsInPage++;
  });
};