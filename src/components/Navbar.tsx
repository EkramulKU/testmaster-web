"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, Menu, PackageSearch, ShieldCheck, X } from "lucide-react";

export default function Navbar({ publisherName }: { publisherName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-navy text-white border-b border-gold/30 shadow-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-lg bg-gold/20 border border-gold flex items-center justify-center text-gold-light">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <span className="font-serif tracking-widest text-base sm:text-lg font-bold text-white block leading-none">
              {publisherName.toUpperCase()}
            </span>
            <span className="text-[11px] text-gold-light tracking-wide">
              পাবলিকেশন
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-3 lg:gap-4 text-sm font-medium">
          <Link href="/book" className="hover:text-gold-light transition">
            বই পরিচিতি
          </Link>
          <Link href="/contents" className="hover:text-gold-light transition">
            সূচিপত্র
          </Link>
          <Link href="/samples" className="hover:text-gold-light transition">
            নমুনা
          </Link>
          <Link href="/videos" className="hover:text-gold-light transition">
            ভিডিও
          </Link>
          <Link href="/team" className="hover:text-gold-light transition">
            লেখক
          </Link>
          <Link
            href="/track"
            className="inline-flex items-center gap-1.5 hover:text-gold-light transition"
          >
            <PackageSearch className="w-4 h-4" />
            অর্ডার ট্র্যাক
          </Link>
          <Link
            href="/order"
            className="bg-gold hover:bg-gold-light text-navy-dark font-semibold px-4 py-2 rounded-lg transition shadow"
          >
            অর্ডার করুন
          </Link>
          <Link
            href="/admin"
            title="অ্যাডমিন প্যানেল"
            className="text-white/70 hover:text-gold-light transition"
          >
            <ShieldCheck className="w-5 h-5" />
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
        <div className="md:hidden bg-navy-dark border-t border-gold/20 px-4 py-4 space-y-3 text-sm">
          <Link
            href="/book"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold-light"
          >
            বই পরিচিতি
          </Link>
          <Link
            href="/contents"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold-light"
          >
            সূচিপত্র
          </Link>
          <Link
            href="/samples"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold-light"
          >
            নমুনা পৃষ্ঠা
          </Link>
          <Link
            href="/videos"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold-light"
          >
            ভিডিও
          </Link>
          <Link
            href="/team"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold-light"
          >
            লেখক ও গবেষক
          </Link>
          <Link
            href="/track"
            onClick={() => setOpen(false)}
            className="block py-1.5 hover:text-gold-light"
          >
            অর্ডার ট্র্যাক করুন
          </Link>
          <div className="pt-2 flex items-center gap-3">
            <Link
              href="/order"
              onClick={() => setOpen(false)}
              className="flex-1 text-center bg-gold text-navy-dark font-semibold px-4 py-2.5 rounded-lg"
            >
              এখনই অর্ডার করুন
            </Link>
            <Link
              href="/admin"
              onClick={() => setOpen(false)}
              className="px-3 py-2.5 rounded-lg border border-gold/40 text-gold-light"
            >
              অ্যাডমিন
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
