"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Loader2, ZoomIn, ZoomOut } from "lucide-react";
import type { SamplePageImage } from "@/lib/types";

const WINDOW_RADIUS = 4; // Keep at most ~9 lightweight WebP images decoded in memory at once

export default function WebpSampleViewer({
  pages,
  downloadEnabled,
}: {
  pages: SamplePageImage[];
  downloadEnabled: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [containerWidth, setContainerWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadedIds, setLoadedIds] = useState<Record<number, boolean>>({});

  // Measure container width responsively
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const updateWidth = () => {
      setContainerWidth(el.clientWidth || Math.min(window.innerWidth - 32, 920));
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Lightweight rAF-throttled scroll tracker for virtual windowing
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || pages.length === 0) return;
    let rafId = 0;

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const viewportMid = el.scrollTop + el.clientHeight * 0.38;
        let bestPage = 1;
        let bestDist = Infinity;

        for (let i = 0; i < pageRefs.current.length; i++) {
          const node = pageRefs.current[i];
          if (!node) continue;
          const mid = node.offsetTop + node.offsetHeight / 2;
          const dist = Math.abs(mid - viewportMid);
          if (dist < bestDist) {
            bestDist = dist;
            bestPage = i + 1;
          }
        }
        setCurrentPage((prev) => (prev === bestPage ? prev : bestPage));
      });
    };

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [pages.length]);

  function jumpToPage(target: number) {
    const clamped = Math.max(1, Math.min(pages.length, target));
    const node = pageRefs.current[clamped - 1];
    if (node && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: Math.max(0, node.offsetTop - 12),
        behavior: "smooth",
      });
      setCurrentPage(clamped);
    }
  }

  const baseTargetWidth = Math.max(
    260,
    Math.min(860, (containerWidth || 780) - 24)
  );
  const displayWidth = Math.round(baseTargetWidth * zoom);

  return (
    <div className="flex h-full flex-col bg-slate-200/85">
      {/* Compact Navigation & Zoom Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 bg-slate-100 px-3 py-2 text-xs shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => jumpToPage(currentPage - 1)}
            disabled={currentPage <= 1}
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-navy hover:bg-slate-50 disabled:opacity-40"
            aria-label="আগের পৃষ্ঠা"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="rounded-lg bg-white border border-slate-300 px-2.5 py-1 font-bold text-navy">
            পৃষ্ঠা {currentPage} / {pages.length}
          </span>
          <button
            type="button"
            onClick={() => jumpToPage(currentPage + 1)}
            disabled={currentPage >= pages.length}
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-navy hover:bg-slate-50 disabled:opacity-40"
            aria-label="পরের পৃষ্ঠা"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))
            }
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
            onClick={() =>
              setZoom((z) => Math.min(1.75, Number((z + 0.25).toFixed(2))))
            }
            disabled={zoom >= 1.75}
            className="rounded-lg border border-slate-300 bg-white p-1.5 text-navy hover:bg-slate-50 disabled:opacity-40"
            title="বড় করুন"
            aria-label="জুম ইন"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Virtualized Scrollable WebP Pages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-auto p-3 sm:p-5"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="flex flex-col items-center gap-5 pb-8">
          {pages.map((pg, idx) => {
            const pageNumber = idx + 1;
            const inWindow = Math.abs(pageNumber - currentPage) <= WINDOW_RADIUS;
            const ratio =
              pg.width > 0 && pg.height > 0 ? pg.height / pg.width : 1.4142;
            const displayHeight = Math.round(displayWidth * ratio);
            const isLoaded = Boolean(loadedIds[pg.id]);

            return (
              <div
                key={pg.id}
                ref={(el) => {
                  pageRefs.current[idx] = el;
                }}
                className="flex flex-col items-center"
              >
                <div
                  style={{
                    width: `${displayWidth}px`,
                    height: `${displayHeight}px`,
                  }}
                  onContextMenu={(e) => {
                    if (!downloadEnabled) e.preventDefault();
                  }}
                  className="relative overflow-hidden rounded-lg border border-slate-300 bg-white shadow-lg"
                >
                  {inWindow ? (
                    <>
                      {!isLoaded && (
                        <div className="absolute inset-0 flex items-center justify-center bg-white">
                          <Loader2 className="h-6 w-6 animate-spin text-cobalt" />
                        </div>
                      )}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/api/public/samples/page/${pg.id}`}
                        alt={`নমুনা পৃষ্ঠা ${pageNumber}`}
                        width={pg.width}
                        height={pg.height}
                        loading={pageNumber <= 2 ? "eager" : "lazy"}
                        decoding="async"
                        draggable={downloadEnabled}
                        onLoad={() =>
                          setLoadedIds((prev) =>
                            prev[pg.id] ? prev : { ...prev, [pg.id]: true }
                          )
                        }
                        className={`h-full w-full object-contain transition-opacity duration-150 ${
                          isLoaded ? "opacity-100" : "opacity-0"
                        } ${!downloadEnabled ? "select-none" : ""}`}
                      />
                    </>
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-slate-50 text-xs font-semibold text-slate-400">
                      পৃষ্ঠা {pageNumber}
                    </div>
                  )}
                </div>

                <span className="mt-2 rounded-full bg-navy/10 px-3 py-0.5 text-[11px] font-semibold text-navy">
                  পৃষ্ঠা {pageNumber} / {pages.length}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
