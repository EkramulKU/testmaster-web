/**
 * Draws the stylish Test Master Publication editorial watermark onto a 2D Canvas
 * (used both when converting uploaded PDFs to WebP in the Admin Panel and during
 * server-side backfill).
 */
export function drawTestMasterWatermarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  const scale = Math.min(width / 1080, height / 1528);
  const indigo = "15, 23, 76";
  const amber = "209, 133, 10";

  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // 1. Top & Bottom Editorial Running Ribbons
  const marginX = Math.round(width * 0.065);
  const ribbonFontPx = Math.max(11, Math.round(13.5 * scale));
  ctx.font = `700 ${ribbonFontPx}px Arial, Helvetica, sans-serif`;

  const topLineY = Math.round(44 * scale);
  const topTextY = Math.round(27 * scale);
  ctx.strokeStyle = `rgba(${indigo}, 0.16)`;
  ctx.lineWidth = Math.max(1, 1.2 * scale);
  ctx.beginPath();
  ctx.moveTo(marginX, topLineY);
  ctx.lineTo(width - marginX, topLineY);
  ctx.stroke();

  ctx.fillStyle = `rgba(${indigo}, 0.27)`;
  ctx.fillText(
    "TEST MASTER PUBLICATION   •   BANK ANALYTICAL SKILLS   •   OFFICIAL SAMPLE PREVIEW",
    width / 2,
    topTextY
  );

  const bottomLineY = height - Math.round(44 * scale);
  const bottomTextY = height - Math.round(25 * scale);
  ctx.beginPath();
  ctx.moveTo(marginX, bottomLineY);
  ctx.lineTo(width - marginX, bottomLineY);
  ctx.stroke();

  ctx.fillText(
    "TEST MASTER   •   ISBN 978-984-36-3772-7   •   COPYRIGHT PROTECTED PREVIEW",
    width / 2,
    bottomTextY
  );

  // 2. Center Concentric Double-Framed Diagonal Crest Stamp (-33 deg)
  const angleRad = (-33 * Math.PI) / 180;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(angleRad);

  const outerW = Math.round(680 * scale);
  const outerH = Math.round(214 * scale);
  const innerW = outerW - Math.round(22 * scale);
  const innerH = outerH - Math.round(22 * scale);

  // Outer Royal Indigo frame
  ctx.strokeStyle = `rgba(${indigo}, 0.13)`;
  ctx.lineWidth = Math.max(2, 3.2 * scale);
  ctx.strokeRect(-outerW / 2, -outerH / 2, outerW, outerH);

  // Inner Golden Amber frame
  ctx.strokeStyle = `rgba(${amber}, 0.19)`;
  ctx.lineWidth = Math.max(1, 1.6 * scale);
  ctx.strokeRect(-innerW / 2, -innerH / 2, innerW, innerH);

  // Four corner diamond ornaments
  const cdx = innerW / 2 - Math.round(13 * scale);
  const cdy = innerH / 2 - Math.round(13 * scale);
  const dotR = Math.max(2.5, 3.4 * scale);
  ctx.fillStyle = `rgba(${amber}, 0.22)`;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    ctx.beginPath();
    ctx.arc(sx * cdx, sy * cdy, dotR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Overline
  ctx.font = `700 ${Math.max(12, Math.round(15.5 * scale))}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = `rgba(${amber}, 0.23)`;
  ctx.fillText("•   O F F I C I A L   P R E V I E W   E D I T I O N   •", 0, -Math.round(62 * scale));

  // Main Centerpiece Brand
  ctx.font = `800 ${Math.max(30, Math.round(50 * scale))}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = `rgba(${indigo}, 0.135)`;
  ctx.fillText("T E S T   M A S T E R", 0, -Math.round(6 * scale));

  // Emblem divider rule + center diamond dot
  const lineHalf = Math.round(innerW * 0.36);
  const gap = Math.round(15 * scale);
  const divY = Math.round(28 * scale);
  ctx.strokeStyle = `rgba(${indigo}, 0.14)`;
  ctx.lineWidth = Math.max(1, 1.3 * scale);
  ctx.beginPath();
  ctx.moveTo(-lineHalf, divY);
  ctx.lineTo(-gap, divY);
  ctx.moveTo(gap, divY);
  ctx.lineTo(lineHalf, divY);
  ctx.stroke();

  ctx.fillStyle = `rgba(${amber}, 0.24)`;
  ctx.beginPath();
  ctx.arc(0, divY, dotR, 0, Math.PI * 2);
  ctx.fill();

  // Sub-banner
  ctx.font = `700 ${Math.max(11, Math.round(16 * scale))}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = `rgba(${indigo}, 0.16)`;
  ctx.fillText(
    "P U B L I C A T I O N   |   S A M P L E   C O P Y",
    0,
    Math.round(60 * scale)
  );
  ctx.restore();

  // 3. Whisper-light Secondary Quadrant Marks (anti-crop protection)
  ctx.font = `700 ${Math.max(14, Math.round(22 * scale))}px Arial, Helvetica, sans-serif`;
  ctx.fillStyle = `rgba(${indigo}, 0.055)`;
  for (const [qx, qy] of [
    [width * 0.3, height * 0.22],
    [width * 0.7, height * 0.78],
  ]) {
    ctx.save();
    ctx.translate(qx, qy);
    ctx.rotate(angleRad);
    ctx.fillText("TEST MASTER   •   SAMPLE PREVIEW", 0, 0);
    ctx.restore();
  }

  ctx.restore();
}

export interface RenderedWebpPage {
  page_index: number;
  width: number;
  height: number;
  blob: Blob;
}

/**
 * Browser-side converter: renders every page of an uploaded PDF file into a
 * crisp, watermarked WebP image (~45-65 KB per page) so visitors never load PDF.js!
 */
export async function convertPdfFileToWebpPagesInBrowser(
  file: File,
  onProgress?: (done: number, total: number) => void
): Promise<RenderedWebpPage[]> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  const bytes = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data: bytes });
  const doc = await loadingTask.promise;
  const total = doc.numPages;
  const results: RenderedWebpPage[] = [];

  try {
    for (let i = 1; i <= total; i++) {
      const page = await doc.getPage(i);
      const baseViewport = page.getViewport({ scale: 1 });
      const targetWidth = 1080;
      const scale = targetWidth / baseViewport.width;
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas 2D context unavailable.");
      }

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      }).promise;

      drawTestMasterWatermarkOnCanvas(ctx, canvas.width, canvas.height);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("WebP conversion failed"))),
          "image/webp",
          0.8
        );
      });

      // Release canvas backing store immediately so admin browser never bloats memory
      canvas.width = 1;
      canvas.height = 1;

      results.push({
        page_index: i,
        width: Math.round(viewport.width),
        height: Math.round(viewport.height),
        blob,
      });

      onProgress?.(i, total);
    }
  } finally {
    try {
      await loadingTask.destroy();
    } catch {
      // ignore cleanup errors
    }
  }

  return results;
}
