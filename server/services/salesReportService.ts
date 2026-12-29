// server/services/salesReportService.ts

import { parseSalesReport, type ParsedArticle } from "../utils/pdfParser";
import { stockRepo } from "../repositories/profit/stockRepo";
import { Errors } from "../utils/errors";
import ExcelJS from "exceljs";

// ⭐ Nuevos imports
import { createPdfDoc, capturePdfBuffer, formatNumberPdf } from "../pdf/pdfBase";
import { drawBanner, drawKpiCard, applyFooter } from "../pdf/pdfLayout";
import { drawTable, type TableColumn } from "../pdf/pdfTable";
import { PDF_THEME as T } from "../pdf/pdfTheme";

export interface SalesReportRow {
  coArt: string;
  artDes: string;
  unidadesVendidas: number;
  existenciaActual: number;
  porLlegar: number;
  promedioTrimestral: number;
  stockNecesario: number;
  encontrado: boolean;
}

export interface ProcessReportResult {
  buffer: Buffer;
  contentType: string;
  extension: "pdf" | "xlsx";
}

export class SalesReportService {
  async processReport(
    buffer: Buffer,
    format: "pdf" | "xlsx" = "pdf",
  ): Promise<ProcessReportResult> {
    // 1. Parsear
    let parsedArticles: ParsedArticle[];
    try {
      parsedArticles = await parseSalesReport(buffer);
    } catch (error: any) {
      throw Errors.badRequest(
        error.message || "No se pudo procesar el PDF. Verifica el formato.",
      );
    }

    if (!parsedArticles.length) {
      throw Errors.badRequest("El PDF no contiene artículos válidos");
    }

    // 2-4. Consultas + construcción de filas
    const coArts = parsedArticles.map((a) => a.coArt);
    const [stockMap, transitMap, descMap] = await Promise.all([
      stockRepo.getStockByArticles(coArts),
      stockRepo.getTransitStockByArticles(coArts),
      stockRepo.getArticleDescriptions(coArts),
    ]);

    const rows: SalesReportRow[] = parsedArticles.map((article) => {
      const artDes = descMap.get(article.coArt);
      const encontrado = artDes !== undefined;
      const existenciaActual = stockMap.get(article.coArt) || 0;
      const porLlegar = transitMap.get(article.coArt) || 0;
      const unidadesVendidas = article.cantidad;

      return {
        coArt: article.coArt,
        artDes: encontrado ? artDes : "NO ENCONTRADO",
        unidadesVendidas,
        existenciaActual,
        porLlegar,
        promedioTrimestral: Math.round(unidadesVendidas / 3),
        stockNecesario: Math.round(existenciaActual - unidadesVendidas / 3),
        encontrado,
      };
    });

    // 5. Generar
    if (format === "xlsx") {
      const excelBuffer = await this.generateExcel(rows);
      return {
        buffer: excelBuffer,
        contentType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        extension: "xlsx",
      };
    }

    const pdfBuffer = await this.generatePDF(rows);
    return {
      buffer: pdfBuffer,
      contentType: "application/pdf",
      extension: "pdf",
    };
  }

  private async generatePDF(rows: SalesReportRow[]): Promise<Buffer> {
    const doc = createPdfDoc();
    const bufferPromise = capturePdfBuffer(doc);

    // --- BANNER ---
    const bannerEndY = drawBanner(doc, {
      title: "REPORTE DE ANÁLISIS DE VENTAS Y STOCK",
      subtitle: "CONSULTOR DE PRECIOS • ANÁLISIS TRIMESTRAL",
    });

    // --- KPIs ---
    const totalArticulos = rows.length;
    const totalEncontrados = rows.filter((r) => r.encontrado).length;
    const totalNoEncontrados = totalArticulos - totalEncontrados;
    const totalUnidades = rows.reduce((sum, r) => sum + r.unidadesVendidas, 0);

    const kpiY = bannerEndY + 20;
    drawKpiCard(doc, {
      x: T.margin,
      y: kpiY,
      width: 180,
      title: "Total Artículos",
      value: String(totalArticulos),
    });
    drawKpiCard(doc, {
      x: 210,
      y: kpiY,
      width: 180,
      title: "Encontrados",
      value: String(totalEncontrados),
      borderColor: T.success,
      bgColor: T.successSoft,
    });
    drawKpiCard(doc, {
      x: 400,
      y: kpiY,
      width: 180,
      title: "No Encontrados",
      value: String(totalNoEncontrados),
      borderColor: T.error,
      bgColor: T.errorSoft,
    });
    drawKpiCard(doc, {
      x: 590,
      y: kpiY,
      width: 180,
      title: "Unidades Totales",
      value: formatNumberPdf(totalUnidades),
      borderColor: "#60a5fa",
      bgColor: "#eff6ff",
    });

    // --- TABLA ---
    const columns: TableColumn[] = [
      {
        name: "DESCRIPCIÓN",
        x: 20,
        width: 320,
        align: "left",
        formatter: (_v, row: SalesReportRow) => row.artDes,
      },
      {
        name: "UNID. VEND.",
        x: 340,
        width: 85,
        align: "right",
        formatter: (_v, row: SalesReportRow) => formatNumberPdf(row.unidadesVendidas),
        boldFn: () => true,
      },
      {
        name: "EXIST. ACT.",
        x: 425,
        width: 85,
        align: "right",
        formatter: (_v, row: SalesReportRow) => formatNumberPdf(row.existenciaActual),
      },
      {
        name: "POR LLEGAR",
        x: 510,
        width: 85,
        align: "right",
        formatter: (_v, row: SalesReportRow) => formatNumberPdf(row.porLlegar),
        colorFn: (row: SalesReportRow) => (row.porLlegar > 0 ? "#0288d1" : T.gray),
      },
      {
        name: "PROM. TRIM.",
        x: 595,
        width: 85,
        align: "right",
        formatter: (_v, row: SalesReportRow) => formatNumberPdf(row.promedioTrimestral),
        colorFn: () => "#7c3aed",
      },
      {
        name: "STOCK NEC.",
        x: 680,
        width: 92,
        align: "right",
        formatter: (_v, row: SalesReportRow) => formatNumberPdf(row.stockNecesario),
        boldFn: () => true,
        colorFn: (row: SalesReportRow) =>
          row.stockNecesario < 0 ? T.error : T.success,
      },
    ];

    drawTable(doc, {
      columns,
      rows,
      startY: kpiY + 60,
      rowsFirstPage: 11,
      rowsPerPage: 13,
      specialRowFn: (row) =>
        !row.encontrado ? { bg: T.errorSoft, textColor: T.errorText } : null,
    });

    // --- FOOTER ---
    applyFooter(doc);

    doc.end();
    return await bufferPromise;
  }

  /**
 * Genera el Excel de salida
 */
private async generateExcel(rows: SalesReportRow[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Consultor de Precios";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Análisis de Ventas", {
    views: [{ state: "frozen", ySplit: 6 }],
  });

  /* ============ ENCABEZADO ============ */
  sheet.mergeCells("A1:F1");
  const titleCell = sheet.getCell("A1");
  titleCell.value = "REPORTE DE ANÁLISIS DE VENTAS Y STOCK";
  titleCell.font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF6F5D4B" },
  };
  sheet.getRow(1).height = 30;

  /* ============ SUBTÍTULO ============ */
  sheet.mergeCells("A2:F2");
  const subtitleCell = sheet.getCell("A2");
  subtitleCell.value = `CONSULTOR DE PRECIOS • Fecha: ${new Date().toLocaleDateString("es-VE")}`;
  subtitleCell.font = { size: 11, italic: true, color: { argb: "FF8C7862" } };
  subtitleCell.alignment = { horizontal: "center" };
  sheet.getRow(2).height = 20;

  /* ============ KPIs ============ */
  const totalArticulos = rows.length;
  const totalEncontrados = rows.filter((r) => r.encontrado).length;
  const totalNoEncontrados = totalArticulos - totalEncontrados;
  const totalUnidades = rows.reduce((sum, r) => sum + r.unidadesVendidas, 0);

  sheet.mergeCells("A4:F4");
  const kpiCell = sheet.getCell("A4");
  kpiCell.value = `Total: ${totalArticulos} | Encontrados: ${totalEncontrados} | No encontrados: ${totalNoEncontrados} | Unidades vendidas: ${totalUnidades.toLocaleString("es-VE")}`;
  kpiCell.font = { bold: true, size: 11, color: { argb: "FF231F1D" } };
  kpiCell.alignment = { horizontal: "center", vertical: "middle" };
  kpiCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF7F2EC" },
  };
  sheet.getRow(4).height = 22;

  /* ============ HEADERS DE TABLA ============ */
  const headers = [
    "DESCRIPCIÓN",
    "UNID. VEND.",
    "EXIST. ACT.",
    "POR LLEGAR",
    "PROM. TRIM.",
    "STOCK NEC.",
  ];

  const headerRow = sheet.addRow(headers);
  headerRow.height = 25;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
    cell.alignment = { horizontal: "center", vertical: "middle" };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF6F5D4B" },
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF3B6E5C" } },
      bottom: { style: "thin", color: { argb: "FF3B6E5C" } },
      left: { style: "thin", color: { argb: "FF3B6E5C" } },
      right: { style: "thin", color: { argb: "FF3B6E5C" } },
    };
  });

  /* ============ FILAS DE DATOS ============ */
  rows.forEach((row, index) => {
    const dataRow = sheet.addRow([
      row.artDes,
      Math.round(row.unidadesVendidas),
      Math.round(row.existenciaActual),
      Math.round(row.porLlegar),
      Math.round(row.promedioTrimestral),
      Math.round(row.stockNecesario),
    ]);

    dataRow.height = 22;

    const bgColor = !row.encontrado
      ? "FFF9ECE9"
      : index % 2 === 0
        ? "FFF7F2EC"
        : "FFFFFFFF";

    dataRow.eachCell((cell, colNumber) => {
      cell.alignment = {
        vertical: "middle",
        horizontal: colNumber === 1 ? "left" : "right",
      };
      cell.font = {
        size: 11,
        color: { argb: row.encontrado ? "FF231F1D" : "FF7A2E27" },
        bold: !row.encontrado || colNumber === 2 || colNumber === 6,
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: bgColor },
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE2D6C8" } },
        bottom: { style: "thin", color: { argb: "FFE2D6C8" } },
        left: { style: "thin", color: { argb: "FFE2D6C8" } },
        right: { style: "thin", color: { argb: "FFE2D6C8" } },
      };

      if (colNumber > 1) {
        cell.numFmt = "#,##0";
      }
    });
  });

  /* ============ ANCHOS DE COLUMNA ============ */
  sheet.columns = [
    { width: 55 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
    { width: 14 },
  ];

  /* ============ FOOTER ============ */
  const footerRow = sheet.addRow([]);
  sheet.mergeCells(`A${footerRow.number}:F${footerRow.number}`);
  const footerCell = sheet.getCell(`A${footerRow.number}`);
  footerCell.value =
    "Reporte Confidencial • Generado por Consultor de Precios";
  footerCell.font = { size: 9, italic: true, color: { argb: "FF8C7862" } };
  footerCell.alignment = { horizontal: "center" };

  /* ============ EXPORTAR ============ */
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}
}

export const salesReportService = new SalesReportService();