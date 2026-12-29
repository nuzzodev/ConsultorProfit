// server/pdf/pdfBase.ts

import PDFDocument from "pdfkit";
import { PDF_THEME } from "./pdfTheme";

/* ==========================================
   HELPERS BASE DE PDF
   ==========================================
   Funciones fundamentales para crear y manipular
   documentos PDF con PDFKit.
   ========================================== */

export interface PdfDocOptions {
  /** Tamaño (default: LETTER) */
  size?: "LETTER" | "A4";
  /** Orientación (default: landscape) */
  layout?: "portrait" | "landscape";
  /** Margen (default: 20) */
  margin?: number;
}

/**
 * Crea un PDFDocument con configuración estándar del proyecto.
 */
export const createPdfDoc = (options: PdfDocOptions = {}): PDFKit.PDFDocument => {
  return new PDFDocument({
    size: options.size || PDF_THEME.pageSize,
    layout: options.layout || PDF_THEME.pageLayout,
    margin: options.margin ?? PDF_THEME.margin,
    bufferPages: true,
  });
};

/**
 * Captura el PDF como Buffer.
 * Debe llamarse ANTES de `doc.end()`.
 *
 * @example
 * const doc = createPdfDoc();
 * const bufferPromise = capturePdfBuffer(doc);
 * // ... agregar contenido ...
 * doc.end();
 * const buffer = await bufferPromise;
 */
export const capturePdfBuffer = (doc: PDFKit.PDFDocument): Promise<Buffer> => {
  const chunks: Uint8Array[] = [];
  doc.on("data", (chunk: Uint8Array) => chunks.push(chunk));

  return new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
};

/**
 * Dibuja el icono de lupa (logo vectorial) en el PDF.
 * Retorna la coordenada X donde debe empezar el texto (para no solapar).
 *
 * @example
 * const textStartX = drawMagnifierIcon(doc, 28, 20, 45, "#ffffff");
 */
export const drawMagnifierIcon = (
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  size: number = 45,
  color: string = "#ffffff",
): number => {
  const cx = x + size * 0.42;
  const cy = y + size * 0.42;
  const radius = size * 0.27;
  const handleStart = radius * 0.72;

  doc.save();
  doc
    .lineWidth(Math.max(2, size * 0.09))
    .strokeColor(color)
    .lineCap("round")
    .circle(cx, cy, radius)
    .stroke();
  doc
    .moveTo(cx + handleStart, cy + handleStart)
    .lineTo(x + size * 0.88, y + size * 0.88)
    .stroke();
  doc.restore();

  return x + size + 12;
};

/**
 * Formatea un número con separador de miles (es-VE).
 * Para uso en PDFs (sin decimales por defecto).
 */
export const formatNumberPdf = (
  value: number,
  decimals: number = 0,
): string => {
  return value.toLocaleString("es-VE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

/**
 * Formatea una fecha en formato es-VE (DD/MM/YYYY).
 */
export const formatDatePdf = (date: Date = new Date()): string => {
  return date.toLocaleDateString("es-VE");
};