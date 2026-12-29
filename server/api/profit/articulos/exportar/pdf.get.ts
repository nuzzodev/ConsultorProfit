// server/api/profit/articulos/exportar/pdf.get.ts
//
// Exportación de la lista de precios y stock a PDF.
//
// Las columnas económicas se construyen según los permisos del rol:
//   - products:price       → PRECIO DETAL
//   - products:major:view  → PRECIO MAYOR
//   - products:cost:view   → COSTO
//
// Solo los roles con `products:export` pueden generar el documento
// (cajero, vendedor, auditor, gestor y administrador). El consultor no.

import { requirePermission, userCan } from "../../../../utils/guard";
import { profitService } from "../../../../services/profitService";
import { sanitizeArticulos } from "../../../../utils/visibility";
import { Errors, AppError } from "../../../../utils/errors";

import {
  createPdfDoc,
  capturePdfBuffer,
  formatNumberPdf,
} from "../../../../pdf/pdfBase";
import { drawBanner, drawKpiCard, applyFooter } from "../../../../pdf/pdfLayout";
import { drawTable, type TableColumn } from "../../../../pdf/pdfTable";
import { PDF_THEME as T } from "../../../../pdf/pdfTheme";

/* ============ HELPERS DE COLUMNAS ============ */

const money = (value: unknown): string => {
  const numeric = Number(value);
  return value !== null && value !== undefined && Number.isFinite(numeric)
    ? `$ ${formatNumberPdf(numeric, 2)}`
    : "N/A";
};

export default defineEventHandler(async (event) => {
  try {
    /* ============ AUTORIZACIÓN ============ */
    // El permiso de exportación es la puerta de entrada. Los permisos de
    // precio definen qué columnas puede ver cada rol dentro del PDF.
    const user = requirePermission(event, "products:export");

    const canViewDetail = userCan(event, "products:price");
    const canViewMajor = userCan(event, "products:major:view");
    const canViewCost = userCan(event, "products:cost:view");

    const query = getQuery(event);

    const filtros = {
      busqueda: (query.busqueda as string) || "",
      linea: (query.linea as string) || "",
      sublinea: (query.sublinea as string) || "",
      color: (query.color as string) || "",
      categoria: (query.categoria as string) || "",
      almacen: (query.almacen as string) || "",
      soloConStock: query.soloConStock !== "false",
      ordenarPor: (query.ordenarPor as string) || "art_des",
      direccionOrden: (query.direccionOrden as "ASC" | "DESC") || "ASC",
    };

    const articulosRaw =
      await profitService.obtenerTodosArticulosParaReporte(filtros);

    // Defensa en profundidad: aunque el PDF solo dibuja las columnas
    // permitidas, se limpian los campos económicos antes de tocarlos.
    const articulos = sanitizeArticulos(articulosRaw, user);

    /* ============ NIVELES DE PRECIO DEL ROL ============ */
    const niveles: string[] = [];
    if (canViewDetail) niveles.push("DETAL");
    if (canViewMajor) niveles.push("MAYOR");
    if (canViewCost) niveles.push("COSTO");

    /* ============ TOTALES PARA KPIs ============ */
    const totalStock = articulos.reduce(
      (sum, item) => sum + (Number(item.almacenamiento) || 0),
      0,
    );
    const totalPorLlegar = articulos.reduce(
      (sum, item) => sum + (Number(item.porLlegar) || 0),
      0,
    );

    /* ============ TEXTO DE FILTROS APLICADOS ============ */
    const filtrosActivos: string[] = [];
    if (filtros.busqueda) filtrosActivos.push(`Búsqueda: ${filtros.busqueda}`);
    if (filtros.linea) filtrosActivos.push(`Línea: ${filtros.linea}`);
    if (filtros.sublinea) filtrosActivos.push(`Sub-Línea: ${filtros.sublinea}`);
    if (filtros.color) filtrosActivos.push(`Color: ${filtros.color}`);
    if (filtros.categoria) filtrosActivos.push(`Categoría: ${filtros.categoria}`);
    if (filtros.almacen) filtrosActivos.push(`Almacén: ${filtros.almacen}`);
    filtrosActivos.push(filtros.soloConStock ? "Solo con stock" : "Incluye sin stock");
    filtrosActivos.push(`Orden: ${filtros.ordenarPor} ${filtros.direccionOrden}`);
    const filtrosTexto = filtrosActivos.join(" | ");

    /* ============ CREAR PDF ============ */
    const doc = createPdfDoc();
    const bufferPromise = capturePdfBuffer(doc);

    /* ============ BANNER ============ */
    const bannerEndY = drawBanner(doc, {
      title: "LISTA DE PRECIOS Y STOCK",
      subtitle: `CONSULTOR DE PRECIOS • PRECIOS: ${niveles.join(" + ") || "SIN PRECIOS"}`,
    });

    /* ============ BANNER DE FILTROS ============ */
    doc
      .rect(T.margin, bannerEndY + 2, T.pageWidth, 28)
      .fillAndStroke(T.warningSoft, T.warning);
    doc
      .fillColor("#92400e")
      .font(T.fontBold)
      .fontSize(T.fontSizeSmall)
      .text("FILTROS APLICADOS:", 28, bannerEndY + 9, { width: 120 });
    doc
      .fillColor("#78350f")
      .font(T.fontRegular)
      .fontSize(T.fontSizeSmall)
      .text(filtrosTexto, 150, bannerEndY + 9, { width: 610, lineBreak: false });

    /* ============ KPIs (3 tarjetas) ============ */
    const kpiY = bannerEndY + 35;
    drawKpiCard(doc, {
      x: T.margin,
      y: kpiY,
      width: 245,
      title: "Total Productos",
      value: `${formatNumberPdf(articulos.length)} Ítems`,
    });
    drawKpiCard(doc, {
      x: 280,
      y: kpiY,
      width: 245,
      title: "Stock Actual",
      value: `${formatNumberPdf(totalStock)} Unids.`,
    });
    drawKpiCard(doc, {
      x: 540,
      y: kpiY,
      width: 232,
      title: "Por Llegar",
      value: `${formatNumberPdf(totalPorLlegar)} Unids.`,
      borderColor: "#0288d1",
      bgColor: "#e0f2fe",
      titleColor: "#0369a1",
    });

    /* ============ COLUMNAS DINÁMICAS ============ */
    const buildColumns = (): TableColumn[] => {
      const CODE_WIDTH = 105;
      const PRICE_WIDTH = 90;
      const STOCK_WIDTH = 62;
      const INCOMING_WIDTH = 90;

      const priceColumns: Array<Omit<TableColumn, "x">> = [];

      if (canViewDetail) {
        priceColumns.push({
          name: "DETAL",
          width: PRICE_WIDTH,
          align: "right",
          formatter: (_v, art: any) => money(art.price),
          boldFn: () => true,
        });
      }

      if (canViewMajor) {
        priceColumns.push({
          name: "MAYOR",
          width: PRICE_WIDTH,
          align: "right",
          formatter: (_v, art: any) => money(art.majorPrice),
          colorFn: () => T.brandPrimaryDark,
          boldFn: () => true,
        });
      }

      if (canViewCost) {
        priceColumns.push({
          name: "COSTO",
          width: PRICE_WIDTH,
          align: "right",
          formatter: (_v, art: any) => money(art.costo),
          colorFn: () => T.gray,
        });
      }

      const fixedWidth =
        CODE_WIDTH + priceColumns.length * PRICE_WIDTH + STOCK_WIDTH + INCOMING_WIDTH;
      const descriptionWidth = Math.max(140, T.pageWidth - fixedWidth);

      const specs: Array<Omit<TableColumn, "x">> = [
        {
          name: "CÓDIGO",
          width: CODE_WIDTH,
          align: "left",
          ellipsis: true,
          formatter: (_v, art: any) => String(art.co_art ?? "").trim(),
          colorFn: () => T.brandPrimary,
          boldFn: () => true,
        },
        {
          name: "DESCRIPCIÓN",
          width: descriptionWidth,
          align: "left",
          ellipsis: true,
          formatter: (_v, art: any) => art.art_des,
        },
        ...priceColumns,
        {
          name: "STOCK",
          width: STOCK_WIDTH,
          align: "center",
          formatter: (_v, art: any) => String(Number(art.almacenamiento) || 0),
          boldFn: () => true,
          colorFn: (art: any) =>
            Number(art.almacenamiento) > 0 ? "#047857" : "#be123c",
        },
        {
          name: "POR LLEGAR",
          width: INCOMING_WIDTH,
          align: "center",
          formatter: (_v, art: any) => String(Number(art.porLlegar) || 0),
          boldFn: () => true,
          colorFn: (art: any) =>
            Number(art.porLlegar) > 0 ? "#0288d1" : T.gray,
        },
      ];

      let cursor = T.margin;
      return specs.map((spec) => {
        const column: TableColumn = { ...spec, x: cursor };
        cursor += spec.width;
        return column;
      });
    };

    /* ============ DIBUJAR TABLA ============ */
    drawTable(doc, {
      columns: buildColumns(),
      rows: articulos,
      startY: kpiY + 60,
      rowHeight: 42,
      rowsFirstPage: 9,
      rowsPerPage: 11,
    });

    /* ============ FOOTER ============ */
    applyFooter(doc, {
      text: "Reporte Confidencial • Generado automáticamente por Consultor de Precios",
    });

    doc.end();
    const pdfBuffer = await bufferPromise;

    const nivelSlug = niveles.length
      ? niveles.join("_").toLowerCase()
      : "sin_precios";

    setResponseHeaders(event, {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="lista_precios_${nivelSlug}.pdf"`,
      // El contenido depende del rol y lleva precios: nunca debe quedar
      // guardado en la caché del navegador ni en proxies intermedios.
      "Cache-Control": "private, no-store, no-cache, max-age=0, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    });

    return pdfBuffer;
  } catch (error: any) {
    console.error("Error generando PDF:", error);
    if (error instanceof AppError) throw error;
    if (error?.statusCode) throw error;
    throw Errors.internal("Error al generar el reporte PDF");
  }
});
