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

interface ReaderSource {
  key: string;
  label: string;
  endpoint: string;
  downloadHref?: string;
}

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
  const [activeSource, setActiveSource] = useState<ReaderSource | null>(null);
  const [pdfAsset, setPdfAsset] = useState<{ key: string; url: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const totalPages = samples.reduce((total, sample) => total + sample.page_count, 0);
  const mergedSource: ReaderSource = {
    key: `merged:${samples.map((s) => s.id).join(",")}`,
    label: `সম্পূর্ণ নমুনা (${totalPages} পৃষ্ঠা)`,
    endpoint: "/api/public/samples/merged",
    downloadHref: "/api/public/samples/merged?download=1",
  };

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

  async function openReader(source: ReaderSource) {
    setActiveSource(source);
    setModalOpen(true);
    setError("");

    if (pdfAsset?.key === source.key) return;

    setLoading(true);
    try {
      const response = await fetch(source.endpoint);
      if (!response.ok) {
        throw new Error("Sample PDF could not be loaded.");
      }
      const objectUrl = URL.createObjectURL(await response.blob());
      setPdfAsset((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return { key: source.key, url: objectUrl };
      });
    } catch (caught) {
      console.error("Could not open sample PDF:", caught);
      setError("নমুনা PDF খোলা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  const currentPdfUrl =
    activeSource && pdfAsset?.key === activeSource.key ? pdfAsset.url : "";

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
          <div className="relative overflow-hidden rounded-3xl border border-gold/30 bg-white shadow-xl shadow-navy/5">
            {/* Subtle decorative glow */}
            <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-gold/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-navy/10 blur-3xl" />

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center p-6 sm:p-10 lg:p-12">
              {/* LEFT: 3D Hardcover Book Preview */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center">
                <button
                  type="button"
                  onClick={() => openReader(mergedSource)}
                  className="group relative focus:outline-none focus-visible:ring-4 focus-visible:ring-gold/60 rounded-xl"
                  style={{ perspective: "1200px" }}
                  aria-label={`${bookTitle} নমুনা পৃষ্ঠা খুলুন`}
                >
                  {/* Ambient shadow under book */}
                  <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 h-6 w-4/5 rounded-full bg-navy-dark/25 blur-lg transition-all duration-500 group-hover:w-5/6 group-hover:bg-navy-dark/35" />

                  {/* 3D Book container */}
                  <div className="relative w-[220px] sm:w-[255px] aspect-[3/4] transition-all duration-500 ease-out [transform:rotateY(-12deg)_rotateX(3deg)] group-hover:[transform:rotateY(-4deg)_rotateX(0deg)_translateY(-8px)_scale(1.03)]">
                    {/* Right stacked white pages effect */}
                    <div
                      className="absolute top-2 bottom-2 -right-3.5 w-4 rounded-r-md border-y border-r border-slate-300 shadow-inner"
                      style={{
                        background:
                          "repeating-linear-gradient(90deg, #fff 0px, #f1f5f9 1px, #e2e8f0 2px, #fff 3px)",
                      }}
                    />
                    {/* Bottom page thickness edge */}
                    <div
                      className="absolute -bottom-2.5 left-2 right-0 h-3 rounded-b-sm border-x border-b border-slate-300"
                      style={{
                        background:
                          "repeating-linear-gradient(180deg, #f8fafc 0px, #e2e8f0 1.5px, #fff 3px)",
                      }}
                    />

                    {/* Main front cover */}
                    <div className="relative h-full w-full overflow-hidden rounded-l-sm rounded-r-xl border border-gold/50 bg-navy shadow-2xl">
                      <Image
                        src={coverImageUrl || "/samples/cover-title.jpg"}
                        alt={`${bookTitle} কভার`}
                        fill
                        sizes="(max-width: 640px) 220px, 255px"
                        className="object-cover"
                      />

                      {/* Realistic book spine shading */}
                      <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/55 via-black/20 to-transparent" />
                      <div className="pointer-events-none absolute inset-y-0 left-3 w-px bg-white/25" />

                      {/* Subtle glossy light sheen on hover */}
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/0 to-white/20 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

                      {/* Top page count ribbon */}
                      <div className="absolute top-3 right-3 rounded-full bg-navy-dark/85 backdrop-blur-sm border border-gold/60 px-2.5 py-1 text-[11px] font-bold text-gold-light shadow">
                        {totalPages} পৃষ্ঠা নমুনা
                      </div>

                      {/* Bottom CTA overlay */}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-dark/95 via-navy-dark/70 to-transparent p-4 pt-10 flex items-center justify-center">
                        <span className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-xs sm:text-sm font-bold text-navy-dark shadow-lg transition-transform duration-300 group-hover:scale-105">
                          <BookOpen className="h-4 w-4" />
                          পড়তে ক্লিক করুন
                        </span>
                      </div>
                    </div>
                  </div>
                </button>

                <p className="mt-7 text-xs font-medium text-slate-500 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-gold" />
                  TEST MASTER watermark-সহ সংরক্ষিত নমুনা কপি
                </p>
              </div>

              {/* RIGHT: Sample Chapter Cards & Actions */}
              <div className="lg:col-span-7 space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-full bg-navy/5 border border-navy/10 px-3 py-1 text-xs font-semibold text-navy">
                    <FileText className="h-3.5 w-3.5 text-burgundy" />
                    মোট {samples.length}টি নমুনা PDF · {totalPages} পৃষ্ঠা
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-navy">
                    {bookTitle} — ফ্রি প্রিভিউ
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    অর্ডার করার আগেই বইয়ের লেখা, বিন্যাস ও সমাধানের মান দেখে নিন।
                    নিচের যেকোনো অংশে ক্লিক করে আলাদাভাবে অথবা সবগুলো একসাথে পড়তে পারবেন।
                  </p>
                </div>

                {/* Clickable individual sample cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {samples.map((sample, index) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() =>
                        openReader({
                          key: `single:${sample.id}`,
                          label: `${sample.title} (${sample.page_count} পৃষ্ঠা)`,
                          endpoint: `/api/public/samples/${sample.id}`,
                          downloadHref: downloadEnabled
                            ? `/api/public/samples/merged?download=1`
                            : undefined,
                        })
                      }
                      className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-cream/50 hover:bg-white hover:border-gold p-3.5 text-left transition shadow-sm hover:shadow-md"
                    >
                      <span className="shrink-0 w-9 h-9 rounded-xl bg-navy text-gold-light font-bold text-sm flex items-center justify-center group-hover:bg-gold group-hover:text-navy-dark transition">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold text-navy text-sm truncate group-hover:text-burgundy transition">
                          {sample.title}
                        </span>
                        <span className="block text-xs text-slate-500 mt-0.5">
                          {sample.page_count} পৃষ্ঠা
                          {sample.caption ? ` · ${sample.caption}` : ""}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => openReader(mergedSource)}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy hover:bg-navy-light px-6 py-3 text-sm font-bold text-white shadow-lg shadow-navy/20 transition disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-gold-light" />
                    ) : (
                      <BookOpen className="h-4 w-4 text-gold-light" />
                    )}
                    সব নমুনা একসাথে পড়ুন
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
            {/* Reader header */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-navy px-4 sm:px-6 py-3 text-white border-b border-gold/30">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-gold/20 border border-gold/60 flex items-center justify-center text-gold-light shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">
                    {activeSource?.label || bookTitle}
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

            {/* Quick chapter switcher inside modal */}
            {samples.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto bg-slate-50 border-b border-slate-200 px-4 py-2">
                <button
                  type="button"
                  onClick={() => openReader(mergedSource)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold transition ${
                    activeSource?.key === mergedSource.key
                      ? "bg-navy text-gold-light"
                      : "bg-white border border-slate-300 text-slate-700 hover:border-navy"
                  }`}
                >
                  সবগুলো ({totalPages} পৃষ্ঠা)
                </button>
                {samples.map((sample) => {
                  const key = `single:${sample.id}`;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() =>
                        openReader({
                          key,
                          label: `${sample.title} (${sample.page_count} পৃষ্ঠা)`,
                          endpoint: `/api/public/samples/${sample.id}`,
                        })
                      }
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                        activeSource?.key === key
                          ? "bg-navy text-gold-light"
                          : "bg-white border border-slate-300 text-slate-700 hover:border-navy"
                      }`}
                    >
                      {sample.title}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Reader body */}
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
                  title={activeSource?.label || "Test Master বইয়ের নমুনা PDF"}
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
