"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Download, FileText, Loader2, X } from "lucide-react";
import type { SamplePdf } from "@/lib/types";

export default function SamplePagesGallery({
  samples,
  downloadEnabled,
}: {
  samples: SamplePdf[];
  downloadEnabled: boolean;
}) {
  const [pdfAsset, setPdfAsset] = useState<{ sampleKey: string; url: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const sampleKey = samples.map((sample) => sample.id).join(",");
  const pdfUrl = pdfAsset?.sampleKey === sampleKey ? pdfAsset.url : "";

  useEffect(
    () => () => {
      if (pdfAsset?.url) URL.revokeObjectURL(pdfAsset.url);
    },
    [pdfAsset]
  );

  async function openReader() {
    if (pdfUrl) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/public/samples/merged");
      if (!response.ok) {
        throw new Error("Sample PDF could not be loaded.");
      }
      const objectUrl = URL.createObjectURL(await response.blob());
      setPdfAsset({ sampleKey, url: objectUrl });
    } catch (caught) {
      console.error("Could not open sample PDFs:", caught);
      setError("নমুনা PDF খোলা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="samples" className="py-16 sm:py-20 bg-white border-y border-gold/20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="inline-block text-xs font-semibold tracking-wider uppercase text-burgundy bg-burgundy/10 px-3 py-1 rounded-full mb-3">
            বইয়ের ভেতরের অংশ
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-navy">
            নমুনা পৃষ্ঠা একসঙ্গে পড়ুন
          </h2>
          <p className="text-slate-600 mt-2 text-sm sm:text-base">
            PDF খুলতে ক্লিক করুন। সব সক্রিয় নমুনা ক্রমানুসারে একসঙ্গে দেখা যাবে।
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
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-navy px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <FileText className="h-6 w-6 text-gold-light" />
                <div>
                  <p className="font-bold">
                    {samples.length}টি PDF ·{" "}
                    {samples.reduce((total, sample) => total + sample.page_count, 0)} পৃষ্ঠা
                  </p>
                  <p className="text-xs text-slate-300">
                    TEST MASTER watermark-সহ নমুনা কপি
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {pdfUrl ? (
                  <button
                    type="button"
                    onClick={() => setPdfAsset(null)}
                    className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-4 py-2 text-sm font-bold text-white hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                    PDF বন্ধ করুন
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openReader}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-lg bg-gold px-4 py-2 text-sm font-bold text-navy-dark hover:bg-gold-light disabled:opacity-60"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <BookOpen className="h-4 w-4" />
                    )}
                    {loading ? "PDF খোলা হচ্ছে..." : "নমুনা PDF খুলুন"}
                  </button>
                )}
                {downloadEnabled && (
                  <Link
                    href="/api/public/samples/merged?download=1"
                    download
                    className="inline-flex items-center gap-2 rounded-lg border border-gold/60 px-4 py-2 text-sm font-bold text-gold-light hover:bg-white/10"
                  >
                    <Download className="h-4 w-4" />
                    PDF ডাউনলোড
                  </Link>
                )}
              </div>
            </div>

            {error && (
              <div className="p-6 text-center text-sm text-red-700">{error}</div>
            )}
            {pdfUrl && (
              <iframe
                src={`${pdfUrl}#toolbar=${downloadEnabled ? 1 : 0}&navpanes=0`}
                title="Test Master বইয়ের নমুনা PDF"
                className="h-[75vh] min-h-[600px] w-full bg-slate-100"
              />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
