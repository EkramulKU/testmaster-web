"use client";

import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Eye, X, ZoomIn, ZoomOut } from "lucide-react";
import type { SamplePage } from "@/lib/types";

export default function SamplePagesGallery({
  samples,
}: {
  samples: SamplePage[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setZoom(1);
        setActiveIndex((prev) =>
          prev === null ? null : (prev + 1) % samples.length
        );
      }
      if (e.key === "ArrowLeft") {
        setZoom(1);
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + samples.length) % samples.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, samples.length]);

  if (samples.length === 0) return null;

  const activeSample = activeIndex !== null ? samples[activeIndex] : null;

  return (
    <section id="samples" className="py-16 sm:py-20 bg-white border-y border-gold/20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block text-xs font-semibold tracking-wider uppercase text-burgundy bg-burgundy/10 px-3 py-1 rounded-full mb-3">
            বইয়ের ভেতরের অংশ
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-navy">
            কেনার আগে বইয়ের কিছু পৃষ্ঠা পড়ে দেখুন
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            যেকোনো পৃষ্ঠার উপর ক্লিক করলে বড় আকারে ও জুম করে স্পষ্টভাবে পড়তে পারবেন।
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-5 sm:gap-6">
          {samples.map((sample, idx) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                setZoom(1);
                setActiveIndex(idx);
              }}
              className="group text-left bg-cream rounded-xl border border-gold/30 overflow-hidden shadow-sm hover:shadow-xl hover:border-gold transition flex flex-col"
            >
              <div className="relative aspect-[3/4] w-full bg-white overflow-hidden">
                <img
                  src={sample.image_url}
                  alt={sample.title}
                  loading="lazy"
                  className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition duration-300"
                />
                <div className="absolute inset-0 bg-navy/0 group-hover:bg-navy/35 transition flex items-center justify-center">
                  <span className="opacity-0 group-hover:opacity-100 transition bg-white text-navy font-semibold text-xs sm:text-sm px-3.5 py-2 rounded-full inline-flex items-center gap-1.5 shadow-lg">
                    <Eye className="w-4 h-4 text-burgundy" />
                    বড় করে দেখুন
                  </span>
                </div>
              </div>
              <div className="p-3.5 sm:p-4 border-t border-gold/20 flex-1">
                <h3 className="font-bold text-navy text-sm sm:text-base line-clamp-1">
                  {sample.title}
                </h3>
                {sample.caption && (
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                    {sample.caption}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activeSample && activeIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-navy-dark/92 backdrop-blur-sm flex flex-col"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="flex items-center justify-between px-4 sm:px-6 py-3 bg-navy border-b border-gold/30 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="font-bold text-sm sm:text-base">
                {activeSample.title} ({activeIndex + 1}/{samples.length})
              </p>
              {activeSample.caption && (
                <p className="text-xs text-gold-light hidden sm:block">
                  {activeSample.caption}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, z - 0.25))}
                className="p-2 rounded-lg bg-navy-light hover:bg-gold hover:text-navy-dark transition"
                title="ছোট করুন"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono w-12 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2.25, z + 0.25))}
                className="p-2 rounded-lg bg-navy-light hover:bg-gold hover:text-navy-dark transition"
                title="বড় করুন"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                className="p-2 rounded-lg bg-burgundy hover:bg-burgundy-dark transition ml-2"
                title="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div
            className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setActiveIndex(
                  (activeIndex - 1 + samples.length) % samples.length
                );
              }}
              className="fixed left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-navy/90 text-white border border-gold/40 hover:bg-gold hover:text-navy-dark shadow-lg transition"
              aria-label="পূর্ববর্তী পৃষ্ঠা"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <img
              src={activeSample.image_url}
              alt={activeSample.title}
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: "center top",
              }}
              className="max-h-[82vh] w-auto rounded-lg shadow-2xl bg-white transition-transform duration-200"
            />

            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setActiveIndex((activeIndex + 1) % samples.length);
              }}
              className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-navy/90 text-white border border-gold/40 hover:bg-gold hover:text-navy-dark shadow-lg transition"
              aria-label="পরবর্তী পৃষ্ঠা"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
