"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, Menu, PackageSearch, X } from "lucide-react";

export default function Navbar({ publisherName }: { publisherName: string }) {
  const [open, setOpen] = useState(false);
  const trimmedName = publisherName.trim();
  const isTestMaster = /^test\s*master$/i.test(trimmedName);

  return (
    <header className="sticky top-0 z-40 bg-[#0B1038]/95 backdrop-blur-md text-white border-b border-white/10 shadow-lg shadow-[#0B1038]/15">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gold/15 border border-gold/50 flex items-center justify-center text-gold">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            {isTestMaster ? (
              <span className="tracking-tight text-lg sm:text-xl font-extrabold text-white block leading-none">
                Test<span className="text-gold">Master</span>
              </span>
            ) : (
              <span className="tracking-wide text-base sm:text-lg font-extrabold text-white block leading-none">
                {trimmedName}
              </span>
            )}
            <span className="text-[11px] text-[#DFE2FF]/80 tracking-wide">
              পাবলিকেশন
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-3 lg:gap-5 text-sm font-medium text-[#DFE2FF]">
          <Link href="/book" className="hover:text-gold transition">
            বই পরিচিতি
          </Link>
          <Link href="/contents" className="hover:text-gold transition">
            সূচিপত্র
          </Link>
          <Link href="/samples" className="hover:text-gold transition">
            নমুনা
          </Link>
          <Link href="/videos" className="hover:text-gold transition">
            ভিডিও
          </Link>
          <Link href="/team" className="hover:text-gold transition">
            লেখক
          </Link>
          <Link
            href="/track"
            className="inline-flex items-center gap-1.5 hover:text-gold transition"
          >
            <PackageSearch className="w-4 h-4" />
            অর্ডার ট্র্যাক
          </Link>
          <Link
            href="/order"
            className="bg-gold hover:bg-gold-light text-gold-ink font-bold px-5 py-2 rounded-full transition shadow-md shadow-black/20 active:scale-[0.97]"
          >
            অর্ডার করুন
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-lg text-white hover:bg-navy-light"
          aria-label="মেনু"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-[#0B1038] border-t border-white/10 px-4 py-4 space-y-3 text-sm text-[#DFE2FF]">
          <Link
            href="/book"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold"
          >
            বই পরিচিতি
          </Link>
          <Link
            href="/contents"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold"
          >
            সূচিপত্র
          </Link>
          <Link
            href="/samples"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold"
          >
            নমুনা পৃষ্ঠা
          </Link>
          <Link
            href="/videos"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold"
          >
            ভিডিও
          </Link>
          <Link
            href="/team"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold"
          >
            লেখক ও গবেষক
          </Link>
          <Link
            href="/track"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold"
          >
            অর্ডার ট্র্যাক করুন
          </Link>
          <div className="pt-2">
            <Link
              href="/order"
              onClick={() => setOpen(false)}
              className="block w-full text-center bg-gold hover:bg-gold-light text-gold-ink font-bold px-4 py-2.5 rounded-full"
            >
              এখনই অর্ডার করুন
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
