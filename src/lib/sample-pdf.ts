import { createHash } from "crypto";
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { ensureSchema, getSql } from "./db";

export interface MergedPdfCacheEntry {
  etag: string;
  bytes: Uint8Array;
}

const globalForPdfCache = globalThis as unknown as {
  __tmMergedPdfCache?: MergedPdfCacheEntry | null;
};

export function getWarmMergedSamplePdf(): MergedPdfCacheEntry | null {
  return globalForPdfCache.__tmMergedPdfCache ?? null;
}

export function setWarmMergedSamplePdf(
  etag: string,
  bytes: Uint8Array
): void {
  // Cache in memory up to 12 MB per server instance
  if (bytes.byteLength <= 12 * 1024 * 1024) {
    globalForPdfCache.__tmMergedPdfCache = { etag, bytes };
  }
}

export function clearMergedSamplePdfCache(): void {
  globalForPdfCache.__tmMergedPdfCache = null;
}

export async function mergeWithTestMasterWatermark(
  pdfSources: Uint8Array[]
): Promise<Uint8Array> {
  const merged = await PDFDocument.create();

  for (const source of pdfSources) {
    const pdf = await PDFDocument.load(source);
    const pages = await merged.copyPages(pdf, pdf.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }

  const fontBold = await merged.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await merged.embedFont(StandardFonts.Helvetica);

  const indigo = rgb(0.06, 0.09, 0.30);
  const amber = rgb(0.82, 0.52, 0.04);

  const angleDeg = -33;
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rot = degrees(angleDeg);

  // Maps a local point (lx, ly) around center (cx, cy) rotated by angleDeg
  const toPagePoint = (cx: number, cy: number, lx: number, ly: number) => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  });

  for (const page of merged.getPages()) {
    const { width, height } = page.getSize();
    const scale = Math.min(width / 595, height / 842, 1.15);
    const cx = width / 2;
    const cy = height / 2;

    // 1. Subtle Top & Bottom Editorial Running Ribbons
    const topText =
      "TEST MASTER PUBLICATION   |   BANK ANALYTICAL SKILLS   |   OFFICIAL SAMPLE PREVIEW";
    const bottomText =
      "TEST MASTER   |   ISBN 978-984-36-3772-7   |   COPYRIGHT PROTECTED PREVIEW";
    const ribbonSize = Math.max(6.5, 7.5 * scale);
    const topWidth = fontBold.widthOfTextAtSize(topText, ribbonSize);
    const bottomWidth = fontBold.widthOfTextAtSize(bottomText, ribbonSize);
    const marginX = Math.max(28, width * 0.07);

    page.drawLine({
      start: { x: marginX, y: height - 26 },
      end: { x: width - marginX, y: height - 26 },
      thickness: 0.6,
      color: indigo,
      opacity: 0.14,
    });
    page.drawText(topText, {
      x: Math.max(12, (width - topWidth) / 2),
      y: height - 20,
      size: ribbonSize,
      font: fontBold,
      color: indigo,
      opacity: 0.24,
    });

    page.drawLine({
      start: { x: marginX, y: 26 },
      end: { x: width - marginX, y: 26 },
      thickness: 0.6,
      color: indigo,
      opacity: 0.14,
    });
    page.drawText(bottomText, {
      x: Math.max(12, (width - bottomWidth) / 2),
      y: 14,
      size: ribbonSize,
      font: fontBold,
      color: indigo,
      opacity: 0.24,
    });

    // 2. Center Concentric Double-Framed Diagonal Seal Stamp
    const outerW = 376 * scale;
    const outerH = 118 * scale;
    const innerW = outerW - 12 * scale;
    const innerH = outerH - 12 * scale;

    const outerOrigin = toPagePoint(cx, cy, -outerW / 2, -outerH / 2);
    page.drawRectangle({
      x: outerOrigin.x,
      y: outerOrigin.y,
      width: outerW,
      height: outerH,
      rotate: rot,
      borderColor: indigo,
      borderWidth: 1.8 * scale,
      borderOpacity: 0.12,
    });

    const innerOrigin = toPagePoint(cx, cy, -innerW / 2, -innerH / 2);
    page.drawRectangle({
      x: innerOrigin.x,
      y: innerOrigin.y,
      width: innerW,
      height: innerH,
      rotate: rot,
      borderColor: amber,
      borderWidth: 0.9 * scale,
      borderOpacity: 0.17,
    });

    // Four inner corner accent dots
    const cornerDx = innerW / 2 - 7 * scale;
    const cornerDy = innerH / 2 - 7 * scale;
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const pt = toPagePoint(cx, cy, sx * cornerDx, sy * cornerDy);
      page.drawCircle({
        x: pt.x,
        y: pt.y,
        size: 1.8 * scale,
        color: amber,
        opacity: 0.18,
      });
    }

    // Overline inside seal
    const overline = "OFFICIAL  PREVIEW  EDITION";
    const overlineSize = 8.5 * scale;
    const overlineW = fontBold.widthOfTextAtSize(overline, overlineSize);
    const overlinePos = toPagePoint(cx, cy, -overlineW / 2, 33 * scale);
    page.drawText(overline, {
      x: overlinePos.x,
      y: overlinePos.y,
      size: overlineSize,
      font: fontBold,
      color: amber,
      opacity: 0.20,
      rotate: rot,
    });

    // Bold centerpiece brand mark
    const mainBrand = "T E S T   M A S T E R";
    const mainSize = 27 * scale;
    const mainW = fontBold.widthOfTextAtSize(mainBrand, mainSize);
    const mainPos = toPagePoint(cx, cy, -mainW / 2, -5 * scale);
    page.drawText(mainBrand, {
      x: mainPos.x,
      y: mainPos.y,
      size: mainSize,
      font: fontBold,
      color: indigo,
      opacity: 0.13,
      rotate: rot,
    });

    // Fine divider line with center emblem dot inside seal
    const lineHalf = innerW * 0.36;
    const leftLineStart = toPagePoint(cx, cy, -lineHalf, -16 * scale);
    const leftLineEnd = toPagePoint(cx, cy, -8 * scale, -16 * scale);
    const rightLineStart = toPagePoint(cx, cy, 8 * scale, -16 * scale);
    const rightLineEnd = toPagePoint(cx, cy, lineHalf, -16 * scale);
    const centerDot = toPagePoint(cx, cy, 0, -16 * scale);

    page.drawLine({
      start: leftLineStart,
      end: leftLineEnd,
      thickness: 0.7 * scale,
      color: indigo,
      opacity: 0.13,
    });
    page.drawCircle({
      x: centerDot.x,
      y: centerDot.y,
      size: 1.8 * scale,
      color: amber,
      opacity: 0.20,
    });
    page.drawLine({
      start: rightLineStart,
      end: rightLineEnd,
      thickness: 0.7 * scale,
      color: indigo,
      opacity: 0.13,
    });

    // Sub-banner inside seal
    const subBanner = "P U B L I C A T I O N   |   S A M P L E   C O P Y";
    const subSize = 9 * scale;
    const subW = fontRegular.widthOfTextAtSize(subBanner, subSize);
    const subPos = toPagePoint(cx, cy, -subW / 2, -34 * scale);
    page.drawText(subBanner, {
      x: subPos.x,
      y: subPos.y,
      size: subSize,
      font: fontRegular,
      color: indigo,
      opacity: 0.15,
      rotate: rot,
    });

    // 3. Whisper-light Secondary Quadrant Marks (anti-crop protection)
    const ghostLabel = "TEST MASTER  |  SAMPLE PREVIEW";
    const ghostSize = 12 * scale;
    const ghostW = fontBold.widthOfTextAtSize(ghostLabel, ghostSize);
    for (const [qx, qy] of [
      [width * 0.30, height * 0.78],
      [width * 0.70, height * 0.22],
    ]) {
      const gPos = toPagePoint(qx, qy, -ghostW / 2, -ghostSize / 3);
      page.drawText(ghostLabel, {
        x: gPos.x,
        y: gPos.y,
        size: ghostSize,
        font: fontBold,
        color: indigo,
        opacity: 0.055,
        rotate: rot,
      });
    }
  }

  return merged.save();
}

/**
 * Rebuilds the single merged + watermarked sample PDF ONCE (on admin upload,
 * reorder, toggle, or delete) and saves it into `merged_sample_pdf` so public
 * visitors directly read the pre-built PDF without ever running `pdf-lib`.
 */
export async function rebuildAndSaveMergedSamplePdf(): Promise<MergedPdfCacheEntry | null> {
  await ensureSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT page_count, encode(pdf_data, 'base64') AS pdf_base64
    FROM sample_pdfs
    WHERE is_active = TRUE
    ORDER BY sort_order ASC, id ASC
  `;

  if (rows.length === 0) {
    await sql`DELETE FROM merged_sample_pdf WHERE id = 1`;
    clearMergedSamplePdfCache();
    return null;
  }

  const totalPages = rows.reduce(
    (sum, row) => sum + Number(row.page_count || 0),
    0
  );
  const mergedPdf = await mergeWithTestMasterWatermark(
    rows.map((row) => Buffer.from(String(row.pdf_base64), "base64"))
  );
  const bytes = new Uint8Array(mergedPdf);
  const hash = createHash("sha1").update(bytes).digest("hex").slice(0, 16);
  const etag = `"tm-merged-${hash}"`;
  const base64 = Buffer.from(bytes).toString("base64");

  await sql`
    INSERT INTO merged_sample_pdf (
      id, pdf_data, etag, page_count, byte_length, updated_at
    )
    VALUES (
      1,
      decode(${base64}, 'base64'),
      ${etag},
      ${totalPages},
      ${bytes.byteLength},
      NOW()
    )
    ON CONFLICT (id) DO UPDATE
    SET
      pdf_data = EXCLUDED.pdf_data,
      etag = EXCLUDED.etag,
      page_count = EXCLUDED.page_count,
      byte_length = EXCLUDED.byte_length,
      updated_at = NOW()
  `;

  setWarmMergedSamplePdf(etag, bytes);
  return { etag, bytes };
}
