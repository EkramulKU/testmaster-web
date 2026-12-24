"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BookOpen,
  Download,
  FileText,
  Layers,
  Loader2,
  Sparkles,
  X,
} from "lucide-react";
import type { SamplePdf } from "@/lib/types";

export default function SamplePagesGallery({
  samples,
  downloadEnabled,
  bookTitle = "Bank Analytical Skills",
  coverImageUrl = "/samples/cover-title.jpg",
}: {
  samples: SamplePdf[];
  downloadEnabled: boolean;
  bookTitle?: string;
  coverImageUrl?: string;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [pdfAsset, setPdfAsset] = useState<{ key: string; url: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totalPages = samples.reduce((total, sample) => total + sample.page_count, 0);
  const sampleKey = samples.map((s) => s.id).join(",");
  const currentPdfUrl = pdfAsset?.key === sampleKey ? pdfAsset.url : "";

  useEffect(
    () => () => {
      if (pdfAsset?.url) URL.revokeObjectURL(pdfAsset.url);
    },
    [pdfAsset]
  );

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

  async function openReader() {
    setModalOpen(true);
    setError("");
    if (currentPdfUrl) return;

    setLoading(true);
    try {
      const response = await fetch("/api/public/samples/merged");
      if (!response.ok) {
        throw new Error("Sample PDF could not be loaded.");
      }
      const objectUrl = URL.createObjectURL(await response.blob());
      setPdfAsset((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { key: sampleKey, url: objectUrl };
      });
    } catch (caught) {
      console.error("Could not open sample PDF:", caught);
      setError("নমুনা PDF খোলা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="samples"
      className="py-16 sm:py-20 bg-gradient-to-b from-white via-cream/60 to-white border-y border-gold/20"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase text-burgundy bg-burgundy/10 px-3 py-1 rounded-full mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            বইয়ের ভেতরের অংশ
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-navy">
            নমুনা পৃষ্ঠা ঘুরে দেখুন
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            বইয়ের কভারে ক্লিক করে সরাসরি ভেতরের নমুনা পৃষ্ঠাগুলো পড়ুন।
          </p>
        </div>

        {samples.length === 0 ? (
          <div className="bg-cream border border-dashed border-gold/50 rounded-2xl p-10 text-center max-w-2xl mx-auto">
            <FileText className="w-12 h-12 text-gold mx-auto mb-3" />
            <h3 className="font-bold text-navy text-lg">
              নমুনা PDF শীঘ্রই যুক্ত করা হবে
            </h3>
            <p className="text-sm text-slate-600 mt-1">
              অ্যাডমিন প্যানেলের “নমুনা PDF” ট্যাব থেকে PDF যোগ করা যাবে।
            </p>
          </div>
        ) : (
          <div className="relative overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-xl shadow-navy/5 max-w-4xl mx-auto">
            <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-gold/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-navy/10 blur-3xl" />

            <div className="relative flex flex-col md:flex-row items-center justify-center gap-8 md:gap-12 p-8 sm:p-12">
              {/* 3D Hardcover Book Preview */}
              <div className="flex flex-col items-center justify-center shrink-0">
                <button
                  type="button"
                  onClick={openReader}
                  className="group relative focus:outline-none focus-visible:ring-4 focus-visible:ring-gold/60 rounded-xl"
                  style={{ perspective: "1200px" }}
                  aria-label={`${bookTitle} নমুনা পৃষ্ঠা খুলুন`}
                >
                  <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 h-6 w-4/5 rounded-full bg-navy-dark/25 blur-lg transition-all duration-500 group-hover:w-5/6 group-hover:bg-navy-dark/35" />

                  <div className="relative w-[220px] sm:w-[255px] aspect-[3/4] transition-all duration-500 ease-out [transform:rotateY(-12deg)_rotateX(3deg)] group-hover:[transform:rotateY(-4deg)_rotateX(0deg)_translateY(-8px)_scale(1.03)]">
                    <div
                      className="absolute top-2 bottom-2 -right-3.5 w-4 rounded-r-md border-y border-r border-slate-300 shadow-inner"
                      style={{
                        background:
                          "repeating-linear-gradient(90deg, #fff 0px, #f1f5f9 1px, #e2e8f0 2px, #fff 3px)",
                      }}
                    />
                    <div
                      className="absolute -bottom-2.5 left-2 right-0 h-3 rounded-b-sm border-x border-b border-slate-300"
                      style={{
                        background:
                          "repeating-linear-gradient(180deg, #f8fafc 0px, #e2e8f0 1.5px, #fff 3px)",
                      }}
                    />

                    <div className="relative h-full w-full overflow-hidden rounded-l-sm rounded-r-xl border border-gold/50 bg-navy shadow-2xl">
                      <Image
                        src={coverImageUrl || "/samples/cover-title.jpg"}
                        alt={`${bookTitle} কভার`}
                        fill
                        sizes="(max-width: 640px) 220px, 255px"
                        className="object-cover"
                      />
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
                      <div className="pointer-events-none absolute inset-y-0 left-3 w-px bg-white/25" />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/0 to-white/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                      <div className="absolute top-3 right-3 rounded-full bg-navy-dark/85 backdrop-blur-sm border border-gold/60 px-2.5 py-1 text-[11px] font-bold text-gold-light shadow">
                        {totalPages} পৃষ্ঠা নমুনা
                      </div>

                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-dark/95 via-navy-dark/70 to-transparent p-4 pt-10 flex items-center justify-center">
                        <span className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-xs sm:text-sm font-bold text-navy-dark shadow-lg transition-transform duration-300 group-hover:scale-105">
                          <BookOpen className="h-4 w-4" />
                          পড়তে ক্লিক করুন
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              </div>

              {/* Clean summary & actions (merged PDF only) */}
              <div className="space-y-5 text-center md:text-left max-w-md">
                <div className="inline-flex items-center gap-2 rounded-full bg-navy/5 border border-navy/10 px-3 py-1 text-xs font-semibold text-navy">
                  <Layers className="h-3.5 w-3.5 text-burgundy" />
                  মোট {totalPages} পৃষ্ঠা · সংরক্ষিত নমুনা কপি
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-navy leading-snug">
                  {bookTitle} — ফ্রি প্রিভিউ
                </h3>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  অর্ডার করার আগেই বইয়ের লেখা, বিন্যাস ও সমাধানের মান দেখে নিন।
                  বইয়ের কভার বা নিচের বাটনে ক্লিক করলেই সম্পূর্ণ নমুনা একসাথে খুলে যাবে।
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                  <button
                    type="button"
                    onClick={openReader}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy hover:bg-navy-light px-6 py-3 text-sm font-bold text-white shadow-lg shadow-navy/20 transition disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-gold-light" />
                    ) : (
                      <BookOpen className="h-4 w-4 text-gold-light" />
                    )}
                    নমুনা পড়ুন
                  </button>

                  {downloadEnabled && (
                    <Link
                      href="/api/public/samples/merged?download=1"
                      download
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-gold bg-gold/10 hover:bg-gold/20 px-5 py-3 text-sm font-bold text-navy transition"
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

      {/* FULL-SCREEN INTERACTIVE BOOK READER MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-dark/85 backdrop-blur-sm flex flex-col p-2 sm:p-5"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col flex-1 w-full max-w-6xl mx-auto overflow-hidden rounded-2xl border border-gold/40 bg-white shadow-2xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 bg-navy px-4 sm:px-6 py-3 text-white border-b border-gold/30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-gold/20 border border-gold/60 flex items-center justify-center text-gold-light shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">
                    {bookTitle} — নমুনা ({totalPages} পৃষ্ঠা)
                  </p>
                  <p className="text-[11px] text-slate-300">
                    TEST MASTER watermark-সহ নমুনা কপি
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {downloadEnabled && (
                  <Link
                    href="/api/public/samples/merged?download=1"
                    download
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gold/60 px-3 py-1.5 text-xs font-bold text-gold-light hover:bg-white/10"
                  >
                    <Download className="h-3.5 w-3.5" />
                    ডাউনলোড
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-burgundy px-3 py-1.5 text-xs font-bold text-white transition"
                  aria-label="বন্ধ করুন"
                >
                  <X className="h-4 w-4" />
                  বন্ধ করুন
                </button>
              </div>
            </div>

            <div className="relative flex-1 bg-slate-100 min-h-[65vh]">
              {loading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/90 z-10">
                  <Loader2 className="h-9 w-9 animate-spin text-navy" />
                  <p className="text-sm font-semibold text-navy">
                    নমুনা পৃষ্ঠা লোড হচ্ছে...
                  </p>
                </div>
              )}
              {error && (
                <div className="p-10 text-center text-sm font-medium text-red-700">
                  {error}
                </div>
              )}
              {currentPdfUrl && !error && (
                <iframe
                  src={`${currentPdfUrl}#toolbar=${downloadEnabled ? 1 : 0}&navpanes=0`}
                  title={`${bookTitle} নমুনা PDF`}
                  className="h-full min-h-[65vh] w-full bg-slate-100"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
