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

  const font = await merged.embedFont(StandardFonts.Helvetica);
  const label = "TEST MASTER - SAMPLE COPY";
  const fontSize = 24;
  const textWidth = font.widthOfTextAtSize(label, fontSize);

  for (const page of merged.getPages()) {
    const { width, height } = page.getSize();
    page.drawText(label, {
      x: Math.max(12, (width - textWidth) / 2),
      y: height / 2,
      size: fontSize,
      font,
      color: rgb(0.08, 0.16, 0.32),
      opacity: 0.2,
      rotate: degrees(-32),
    });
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
