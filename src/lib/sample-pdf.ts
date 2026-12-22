import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";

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
