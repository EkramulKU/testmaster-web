"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  BookOpen,
  Download,
  FileText,
  Layers,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import type { SamplePageImage, SamplePdf } from "@/lib/types";
import Book3DCover from "@/components/Book3DCover";
import WebpSampleViewer from "@/components/WebpSampleViewer";

const CanvasPdfViewer = dynamic(
  () => import("@/components/CanvasPdfViewer"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full min-h-[55vh] flex-col items-center justify-center gap-3 bg-slate-200/80">
        <Loader2 className="h-9 w-9 animate-spin text-navy" />
        <p className="text-sm font-semibold text-navy">
          পিডিএফ রিডার প্রস্তুত হচ্ছে...
        </p>
      </div>
    ),
  }
);

export default function SamplePagesGallery({
  samples,
  samplePages = [],
  downloadEnabled,
  bookTitle = "Bank Analytical Skills",
  coverImageUrl = "/samples/book-front.webp",
}: {
  samples: SamplePdf[];
  samplePages?: SamplePageImage[];
  downloadEnabled: boolean;
  bookTitle?: string;
  coverImageUrl?: string;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const warmedRef = useRef(false);

  const hasWebpPages = samplePages.length > 0;
  const totalPages = hasWebpPages
    ? samplePages.length
    : samples.reduce((total, sample) => total + sample.page_count, 0);

  const samplesVersion = samples
    .map((s) => `${s.id}-${s.sort_order}-${s.page_count}`)
    .join("_");
  const mergedPdfSrc = samplesVersion
    ? `/api/public/samples/merged?v=${encodeURIComponent(samplesVersion)}`
    : "/api/public/samples/merged";

  // Preload ONLY the first 2 lightweight WebP page images (~45 KB each) on hover/touch!
  function warmSampleReader() {
    if (warmedRef.current || samples.length === 0) return;
    warmedRef.current = true;

    if (hasWebpPages) {
      for (const pg of samplePages.slice(0, 2)) {
        const img = new window.Image();
        img.src = `/api/public/samples/page/${pg.id}`;
      }
    } else {
      void import("@/components/CanvasPdfViewer");
    }
  }

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalOpen(false);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen]);

  return (
    <section id="samples" className="py-16 sm:py-20 bg-cream">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-cobalt bg-cobalt/10 px-3.5 py-1 rounded-full mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            বইয়ের ভেতরের অংশ
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-navy">
            নমুনা পৃষ্ঠা ঘুরে দেখুন
          </h2>
          <p className="text-muted mt-2 text-sm sm:text-base">
            বইয়ের কভারে ক্লিক করে সরাসরি ভেতরের নমুনা পৃষ্ঠাগুলো পড়ুন।
          </p>
        </div>

        {samples.length === 0 ? (
          <div className="bg-white border border-dashed border-[#B9BDE0] rounded-2xl p-10 text-center max-w-2xl mx-auto shadow-tile">
            <FileText className="w-12 h-12 text-cobalt mx-auto mb-3" />
            <h3 className="font-bold text-navy text-lg">
              নমুনা PDF শীঘ্রই যুক্ত করা হবে
            </h3>
            <p className="text-sm text-muted mt-1">
              অ্যাডমিন প্যানেলের “নমুনা PDF” ট্যাব থেকে PDF যোগ করা যাবে।
            </p>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-3xl border border-[#DFE1F0]/80 bg-white shadow-card max-w-4xl mx-auto">
            <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-cobalt/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-gold/15 blur-3xl" />

            <div className="relative flex flex-col md:flex-row items-center justify-center gap-8 md:gap-14 p-8 sm:p-12">
              {/* 3D Book Preview with Real Side Spine */}
              <div
                className="flex flex-col items-center justify-center shrink-0 py-2"
                onMouseEnter={warmSampleReader}
                onTouchStart={warmSampleReader}
              >
                <Book3DCover
                  coverImageUrl={coverImageUrl}
                  title={bookTitle}
                  compact
                  onClick={() => setModalOpen(true)}
                  badgeText={`${totalPages} পৃষ্ঠা নমুনা`}
                  ctaLabel="পড়তে ক্লিক করুন"
                />
              </div>

              {/* Clean summary & actions */}
              <div className="space-y-5 text-center md:text-left max-w-md">
                <div className="inline-flex items-center gap-2 rounded-full bg-navy/5 border border-navy/10 px-3 py-1 text-xs font-semibold text-navy">
                  <Layers className="h-3.5 w-3.5 text-cobalt" />
                  মোট {totalPages} পৃষ্ঠা · সংরক্ষিত নমুনা কপি
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-navy leading-snug">
                  {bookTitle} — ফ্রি প্রিভিউ
                </h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  অর্ডার করার আগেই বইয়ের লেখা, বিন্যাস ও সমাধানের মান দেখে নিন।
                  বইয়ের কভার বা নিচের বাটনে ক্লিক করলেই সাথে সাথে নমুনা খুলে যাবে।
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                  <button
                    type="button"
                    onMouseEnter={warmSampleReader}
                    onFocus={warmSampleReader}
                    onTouchStart={warmSampleReader}
                    onClick={() => setModalOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-gold hover:bg-gold-light px-6 py-3 text-sm font-extrabold text-gold-ink shadow-md shadow-gold/25 active:scale-[0.97] transition"
                  >
                    <BookOpen className="h-4 w-4" />
                    নমুনা পড়ুন
                  </button>

                  {downloadEnabled && (
                    <Link
                      href="/api/public/samples/merged?download=1"
                      download
                      className="inline-flex items-center justify-center gap-2 rounded-full border-[1.5px] border-cobalt text-cobalt hover:bg-cobalt hover:text-white px-5 py-3 text-sm font-bold active:scale-[0.97] transition"
                    >
                      <Download className="h-4 w-4" />
                      PDF ডাউনলোড
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FULL-SCREEN CRASH-FREE WEBP SAMPLE READER MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-dark/85 backdrop-blur-sm flex flex-col p-2 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col flex-1 w-full max-w-5xl mx-auto overflow-hidden rounded-2xl border border-white/20 bg-white shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-navy-dark px-4 sm:px-5 py-3 text-white border-b border-white/15 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-gold/20 border border-gold/60 flex items-center justify-center text-gold shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">
                    {bookTitle} — নমুনা ({totalPages} পৃষ্ঠা)
                  </p>
                  <p className="text-[11px] text-[#DFE2FF]/80">
                    TEST MASTER ফাস্ট প্রিভিউ সংস্করণ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {downloadEnabled && (
                  <Link
                    href="/api/public/samples/merged?download=1"
                    download
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gold/60 px-3 py-1.5 text-xs font-bold text-gold hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5" />
                    ডাউনলোড
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-rose-600 px-3 py-1.5 text-xs font-bold text-white transition"
                  aria-label="বন্ধ করুন"
                >
                  <X className="h-4 w-4" />
                  বন্ধ করুন
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {hasWebpPages ? (
                <WebpSampleViewer
                  pages={samplePages}
                  downloadEnabled={downloadEnabled}
                />
              ) : (
                <CanvasPdfViewer
                  src={mergedPdfSrc}
                  downloadEnabled={downloadEnabled}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
