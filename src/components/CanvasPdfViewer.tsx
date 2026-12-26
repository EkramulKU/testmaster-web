"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, ZoomIn, ZoomOut } from "lucide-react";

interface PdfPageProxyLike {
  getViewport: (params: { scale: number }) => { width: number; height: number };
  render: (params: {
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
    canvas: HTMLCanvasElement;
  }) => { promise: Promise<void>; cancel: () => void };
}

interface PdfDocumentProxyLike {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPageProxyLike>;
  cleanup?: () => Promise<void> | void;
  destroy?: () => Promise<void> | void;
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  allowContextMenu,
}: {
  pdfDoc: PdfDocumentProxyLike;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
  allowContextMenu: boolean;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shouldRender, setShouldRender] = useState(pageNumber <= 2);
  const [rendered, setRendered] = useState(false);

  // Lazy-activate pages beyond page 2 when approaching viewport
  useEffect(() => {
    if (shouldRender) return;
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldRender(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: "650px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldRender]);

  useEffect(() => {
    if (!shouldRender) return;
    let cancelled = false;
    let renderTask: { promise: Promise<void>; cancel: () => void } | null = null;

    async function renderPage() {
      const canvas = canvasRef.current;
      if (!canvas || containerWidth <= 0) return;

      const page = await pdfDoc.getPage(pageNumber);
      if (cancelled) return;

      const unscaledViewport = page.getViewport({ scale: 1 });
      const targetCssWidth = Math.max(260, Math.min(920, containerWidth - 24)) * zoom;
      const cssScale = targetCssWidth / unscaledViewport.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: cssScale * dpr });

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
      canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      renderTask = page.render({ canvasContext: ctx, viewport, canvas });
      try {
        await renderTask.promise;
        if (!cancelled) setRendered(true);
      } catch (err) {
        // Ignore cancelled renders during fast zoom/resize
        const name = err instanceof Error ? err.name : "";
        if (name !== "RenderingCancelledException") {
          console.error(`Failed to render PDF page ${pageNumber}:`, err);
        }
      }
    }

    void renderPage();
    return () => {
      cancelled = true;
      if (renderTask) {
        try {
          renderTask.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom, shouldRender]);

  const placeholderWidth = Math.max(260, Math.min(920, (containerWidth || 720) - 24)) * zoom;
  const placeholderHeight = Math.round(placeholderWidth * 1.414);

  return (
    <div ref={wrapperRef} className="relative flex flex-col items-center w-full">
      {!rendered && (
        <div
          style={{
            width: `${Math.floor(placeholderWidth)}px`,
            height: `${placeholderHeight}px`,
          }}
          className="flex max-w-full items-center justify-center rounded-xl border border-slate-200 bg-white"
        >
          <Loader2 className="h-6 w-6 animate-spin text-navy" />
        </div>
      )}
      <canvas
        ref={canvasRef}
        onContextMenu={(e) => {
          if (!allowContextMenu) e.preventDefault();
        }}
        className={`max-w-none rounded-lg border border-slate-300 bg-white shadow-lg transition-opacity duration-200 ${
          rendered ? "opacity-100" : "opacity-0 absolute"
        } ${!allowContextMenu ? "select-none" : ""}`}
      />
      <span className="mt-2 rounded-full bg-navy/10 px-3 py-0.5 text-[11px] font-semibold text-navy">
        পৃষ্ঠা {pageNumber} / {pdfDoc.numPages}
      </span>
    </div>
  );
}

export default function CanvasPdfViewer({
  src,
  downloadEnabled,
}: {
  src: string;
  downloadEnabled: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<PdfDocumentProxyLike | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [containerWidth, setContainerWidth] = useState(0);
  const [zoom, setZoom] = useState(1);

  // Measure available width responsively for mobile/desktop
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const updateWidth = () => {
      setContainerWidth(el.clientWidth || window.innerWidth - 32);
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Load PDF bytes and parse using PDF.js worker
  useEffect(() => {
    let cancelled = false;
    let loadingTask: { promise: Promise<unknown>; destroy?: () => Promise<void> | void } | null = null;
    let loadedDoc: PdfDocumentProxyLike | null = null;

    async function loadPdf() {
      setLoading(true);
      setError("");
      try {
        const [pdfjsLib, response] = await Promise.all([
          import("pdfjs-dist"),
          fetch(src),
        ]);
        if (!response.ok) {
          throw new Error("Sample PDF could not be loaded.");
        }
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const data = new Uint8Array(await response.arrayBuffer());
        loadingTask = pdfjsLib.getDocument({ data });
        const doc = (await loadingTask.promise) as unknown as PdfDocumentProxyLike;
        if (cancelled) {
          try {
            await loadingTask.destroy?.();
          } catch {
            // ignore
          }
          return;
        }
        loadedDoc = doc;
        setPdfDoc(doc);
      } catch (caught) {
        console.error("CanvasPdfViewer failed:", caught);
        if (!cancelled) {
          setError("নমুনা PDF লোড করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadPdf();
    return () => {
      cancelled = true;
      try {
        void loadedDoc?.cleanup?.();
        void loadingTask?.destroy?.();
      } catch {
        // ignore
      }
    };
  }, [src]);

  const pageNumbers = pdfDoc
    ? Array.from({ length: pdfDoc.numPages }, (_, index) => index + 1)
    : [];

  return (
    <div className="flex h-full flex-col bg-slate-200/80">
      {/* Compact Zoom Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 px-3 py-2 text-xs">
        <span className="font-semibold text-navy">
          {pdfDoc ? `মোট ${pdfDoc.numPages} পৃষ্ঠা` : "প্রস্তুত হচ্ছে..."}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            disabled={zoom <= 0.75}
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-navy hover:bg-slate-50 disabled:opacity-40"
            title="ছোট করুন"
            aria-label="জুম আউট"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="min-w-[50px] rounded-lg border border-slate-300 bg-white px-2 py-1 font-bold text-navy hover:bg-slate-50"
            title="স্বাভাবিক আকার"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
            disabled={zoom >= 2}
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-navy hover:bg-slate-50 disabled:opacity-40"
            title="বড় করুন"
            aria-label="জুম ইন"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Rendered Pages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-auto p-3 sm:p-5"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {loading && (
          <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
            <Loader2 className="h-9 w-9 animate-spin text-navy" />
            <p className="text-sm font-semibold text-navy">
              নমুনা পৃষ্ঠা লোড হচ্ছে...
            </p>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && pdfDoc && (
          <div className="flex flex-col items-center gap-5 pb-6">
            {pageNumbers.map((pageNumber) => (
              <PdfPageCanvas
                key={pageNumber}
                pdfDoc={pdfDoc}
                pageNumber={pageNumber}
                containerWidth={containerWidth}
                zoom={zoom}
                allowContextMenu={downloadEnabled}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
