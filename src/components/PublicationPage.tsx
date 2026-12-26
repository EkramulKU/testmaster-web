import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import {
  Award,
  BookOpen,
  CheckCircle2,
  MapPin,
  PackageSearch,
  Phone,
  Send,
  Users,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import SamplePagesGallery from "@/components/SamplePagesGallery";
import PublicationPeople from "@/components/PublicationPeople";
import VideoShowcase from "@/components/VideoShowcase";
import OrderSection from "@/components/OrderSection";
import TrackOrderClient from "@/components/TrackOrderClient";
import { getPublicBookData } from "@/lib/db";
import { formatTaka, isLocalStaticAsset } from "@/lib/utils";

const BOOK_PARTS = [
  {
    part: "ভূমিকা",
    title: "Analytical Skill মৌলিক ধারণা",
    topics: "Analytical Skill কী, কত ধরনের, কেন প্রয়োজন ও দক্ষ হওয়ার উপায় (Bloom's Taxonomy সহ)",
    page: "পৃষ্ঠা vi–viii",
  },
  {
    part: "PART 1",
    title: "Analytical Puzzle",
    topics: "Basics, Rules/Constraints, Order/Sequencing, Circular, Network, Group, Mathematical & Conditional Statement",
    page: "পৃষ্ঠা 02–187",
  },
  {
    part: "PART 2",
    title: "Grid Puzzle",
    topics: "Basics of Grid / Einstein Puzzle ও পর্যাপ্ত প্র্যাকটিস প্রশ্নাবলি",
    page: "পৃষ্ঠা 188–205",
  },
  {
    part: "PART 3",
    title: "Data Sufficiency",
    topics: "DS Basics, Statement ও শর্ত, সমাধান কৌশল, Decision Tree ও Practice Questions",
    page: "পৃষ্ঠা 206–253",
  },
  {
    part: "PART 4",
    title: "Critical Reasoning",
    topics: "Assumption, Strengthen, Weaken, Conclusion, Inference, Evaluation, Flaw, Paradox, Parallel Reasoning ও Main Idea",
    page: "পৃষ্ঠা 254–403",
  },
  {
    part: "PART 5",
    title: "Data Analysis",
    topics: "Basics of Data Analysis, সমাধানের সহজ কৌশল, বিভিন্ন ধরনের প্রশ্ন ও Quantitative Comparison",
    page: "পৃষ্ঠা 404–431",
  },
  {
    part: "PART 6",
    title: "Mental Ability",
    topics: "Inequality IQ, Coding-Decoding, Arrangement & Ranking, Time & Day, Mathematical IQ, Common Sense, Analogy ও Series",
    page: "পৃষ্ঠা 432–520",
  },
  {
    part: "PART 7",
    title: "Analytical Recent Q Pattern",
    topics: "সাম্প্রতিক সরকারি ও বেসরকারি ব্যাংক নিয়োগ পরীক্ষার প্রশ্নপ্যাটার্ন ও সমাধান",
    page: "পৃষ্ঠা 521–576",
  },
];

type PublicationPageFocus =
  | "home"
  | "overview"
  | "contents"
  | "samples"
  | "videos"
  | "team"
  | "order"
  | "track";

const HOME_SECTIONS = [
  "overview",
  "contents",
  "samples",
  "videos",
  "order",
] as const;

const PAGE_SECTIONS = [
  "overview",
  "contents",
  "samples",
  "videos",
  "team",
  "order",
] as const;

export default async function PublicationPage({
  focus = "home",
}: {
  focus?: PublicationPageFocus;
}) {
  let data;
  try {
    data = await getPublicBookData();
  } catch (err) {
    await connection();
    console.error("Publication page data load failed:", err);
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-cream">
        <div className="max-w-lg bg-white rounded-2xl border border-gold/40 p-8 shadow-lg text-center space-y-4">
          <h1 className="text-2xl font-bold text-navy">
            Test Master Publication — সাইটের তথ্য লোড করা যায়নি
          </h1>
          <p className="text-sm text-slate-600">
            ডেটাবেসে সংযোগ করা যাচ্ছে না। সেটআপ যাচাই করে আবার চেষ্টা করুন।
          </p>
          <div className="bg-slate-900 text-emerald-300 text-xs font-mono p-4 rounded-xl text-left">
            .env.local ফাইলে অথবা Vercel Environment Variables-এ Neon
            PostgreSQL-এর <strong>DATABASE_URL</strong> যুক্ত করে রিলোড করুন।
          </div>
        </div>
      </main>
    );
  }

  const { settings, samples, videos, people } = data;
  const orderedSections =
    focus === "home"
      ? [...HOME_SECTIONS]
      : focus === "track"
        ? ["track", ...PAGE_SECTIONS]
        : [focus, ...PAGE_SECTIONS.filter((section) => section !== focus)];
  const sectionOrder = (section: string) => orderedSections.indexOf(section);
  const hasDiscount =
    settings.sale_price > 0 && settings.sale_price < settings.regular_price;
  const effectivePrice = hasDiscount
    ? settings.sale_price
    : settings.regular_price;
  const discountPercent =
    hasDiscount && settings.regular_price > 0
      ? Math.round(
          ((settings.regular_price - effectivePrice) / settings.regular_price) *
            100
        )
      : 0;
  const titleParts = settings.title.split(/(Analytical)/i);

  return (
    <>
      <Navbar publisherName={settings.publisher_name} />

      <main className="flex-1 flex flex-col">
        {focus === "home" && (
          <section
            style={{ order: -1 }}
            className="bg-[linear-gradient(160deg,#0B1038_0%,#1B2266_100%)] text-white py-14 sm:py-20 rounded-b-[28px] shadow-xl shadow-[#0B1038]/15 relative overflow-hidden"
          >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 bg-white/5 border border-white/25 text-gold text-xs sm:text-sm font-semibold px-4 py-1.5 rounded-full">
                <span>{settings.hero_badge}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
                {titleParts.map((part, idx) =>
                  /^analytical$/i.test(part) ? (
                    <span key={idx} className="text-gold">
                      {part}
                    </span>
                  ) : (
                    <span key={idx}>{part}</span>
                  )
                )}
              </h1>

              <p className="text-base sm:text-lg text-[#DFE2FF] leading-relaxed max-w-2xl">
                {settings.subtitle}
              </p>

              <div className="bg-white/[0.07] border border-white/15 rounded-2xl p-4 space-y-1.5 backdrop-blur-sm">
                <p className="text-xs text-gold font-bold uppercase tracking-wider">
                  লেখক
                </p>
                <p className="text-lg font-bold text-white">
                  {settings.author_name}
                </p>
                <p className="text-xs sm:text-sm text-[#DFE2FF]/90 leading-relaxed">
                  {settings.author_credentials}
                </p>
              </div>

              {/* Price & Stock */}
              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <div className="flex items-center gap-3">
                  <span className="text-3xl sm:text-4xl font-extrabold text-white">
                    {formatTaka(effectivePrice)}
                  </span>
                  {hasDiscount && (
                    <span className="text-lg text-white/60 line-through">
                      {formatTaka(settings.regular_price)}
                    </span>
                  )}
                  {discountPercent > 0 && (
                    <span className="bg-discount text-white text-xs font-extrabold px-2.5 py-1 rounded-full shadow-sm">
                      {discountPercent}% ছাড়
                    </span>
                  )}
                </div>
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full border ${
                    settings.stock_status === "in_stock"
                      ? "bg-emerald-500/20 text-emerald-300 border-emerald-400/40"
                      : settings.stock_status === "pre_order"
                        ? "bg-amber-500/20 text-gold-light border-gold/40"
                        : "bg-red-500/20 text-red-300 border-red-400/40"
                  }`}
                >
                  {settings.stock_status === "in_stock"
                    ? "স্টকে আছে — দ্রুত ডেলিভারি"
                    : settings.stock_status === "pre_order"
                      ? "প্রি-অর্ডার চলছে"
                      : "বর্তমানে স্টক আউট"}
                </span>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href="#order"
                  className="bg-gold hover:bg-gold-light text-gold-ink font-extrabold px-6 py-3.5 rounded-full shadow-lg shadow-black/25 active:scale-[0.97] transition inline-flex items-center gap-2 text-base"
                >
                  <BookOpen className="w-5 h-5" />
                  এখনই অর্ডার করুন
                </a>
                <a
                  href="#samples"
                  className="bg-transparent hover:bg-white/10 border-[1.5px] border-white text-white font-semibold px-5 py-3.5 rounded-full active:scale-[0.97] transition inline-flex items-center gap-2 text-sm sm:text-base"
                >
                  নমুনা পৃষ্ঠা দেখুন
                </a>
                <Link
                  href="/track"
                  className="bg-white/10 hover:bg-white/20 border border-white/25 text-gold font-semibold px-5 py-3.5 rounded-full active:scale-[0.97] transition inline-flex items-center gap-2 text-sm sm:text-base"
                >
                  <PackageSearch className="w-4 h-4" />
                  অর্ডার ট্র্যাক
                </Link>
              </div>
            </div>

            {/* Book Cover Visual */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative max-w-[320px] sm:max-w-[350px] w-full">
                <div className="bg-[#0C1440] rounded-r-2xl rounded-l-sm overflow-hidden book-shadow border border-white/15">
                  <Image
                    src={settings.cover_image_url}
                    alt={settings.title}
                    width={350}
                    height={525}
                    preload
                    sizes="(max-width: 640px) 320px, 350px"
                    unoptimized={!isLocalStaticAsset(settings.cover_image_url)}
                    className="w-full h-auto block"
                  />
                </div>
                <div className="mt-4 text-center text-xs text-[#DFE2FF]/80">
                  {settings.edition} • মোট {settings.total_pages} পৃষ্ঠা •{" "}
                  {settings.publisher_name}
                </div>
              </div>
            </div>
          </div>
          </section>
        )}

        {/* BOOK OVERVIEW & KEY FEATURES */}
        <section
          id="overview"
          style={{ order: sectionOrder("overview") }}
          className="py-16 sm:py-20 bg-cream"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-5">
                <span className="inline-block text-xs font-semibold tracking-wider uppercase text-burgundy bg-burgundy/10 px-3 py-1 rounded-full">
                  কেন এই বইটি পড়বেন?
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-navy">
                  বেসিক থেকে অ্যাডভান্সড — অ্যানালিটিক্যাল প্রস্তুতির পূর্ণাঙ্গ সমাধান
                </h2>
                <p className="text-slate-700 leading-relaxed text-base">
                  {settings.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {[
                    "ব্যাংক, আইবিএ (BBA/MBA) ও বিআইবিএম (MBM) পূর্ণাঙ্গ সিলেবাস",
                    "সরকারি, বেসরকারি ও ইসলামি ব্যাংকের বিগত ২৫ বছরের প্রশ্ন বিশ্লেষণ",
                    "প্রতিটি পাজলের ধাপে ধাপে ডায়াগ্রাম ও শর্টকাট সমাধান",
                    "GRE Big Book, GMAT ও LSAT মানদণ্ডে তৈরি অনুশীলন সেট",
                  ].map((point) => (
                    <div
                      key={point}
                      className="flex items-start gap-2.5 bg-white p-4 rounded-2xl shadow-tile border border-[#DFE1F0]/70"
                    >
                      <CheckCircle2 className="w-5 h-5 text-cobalt shrink-0 mt-0.5" />
                      <span className="text-sm text-navy font-medium">
                        {point}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-[#DFE1F0]/80 p-6 shadow-card space-y-5">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-navy-dark text-gold flex items-center justify-center">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-navy">বইয়ের সংক্ষিপ্ত তথ্য</h3>
                    <p className="text-xs text-muted">
                      {settings.publisher_name} পাবলিকেশন
                    </p>
                  </div>
                </div>

                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-muted">বইয়ের নাম</dt>
                    <dd className="font-semibold text-navy text-right">
                      {settings.title}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-muted">সংস্করণ</dt>
                    <dd className="font-semibold text-navy text-right">
                      {settings.edition}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-muted">মোট পৃষ্ঠা</dt>
                    <dd className="font-semibold text-navy text-right">
                      {settings.total_pages} পৃষ্ঠা
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-muted">মুদ্রিত মূল্য</dt>
                    <dd className="font-bold text-cobalt text-right">
                      {formatTaka(settings.regular_price)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted">প্রকাশক</dt>
                    <dd className="font-semibold text-navy text-right">
                      {settings.publisher_name}
                    </dd>
                  </div>
                </dl>

                <div className="bg-cream rounded-xl p-4 border border-[#DFE1F0]">
                  <div className="flex items-center gap-2 text-xs font-bold text-cobalt uppercase mb-1.5">
                    <Users className="w-4 h-4" /> গবেষণা পর্ষদ (Research Team)
                  </div>
                  <p className="text-xs text-muted leading-relaxed">
                    {settings.research_team
                      .split(/\s*(?:•|\r?\n)\s*/)
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TABLE OF CONTENTS */}
        <section
          id="contents"
          style={{ order: sectionOrder("contents") }}
          className="py-16 bg-cream"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="inline-block text-xs font-bold tracking-wider uppercase text-cobalt bg-cobalt/10 px-3.5 py-1 rounded-full mb-3">
                ৭টি সমৃদ্ধ অধ্যায়
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-navy">
                বইয়ের সম্পূর্ণ সূচিপত্র একনজরে
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {BOOK_PARTS.map((item) => (
                <div
                  key={item.part}
                  className="bg-white rounded-2xl p-5 border border-[#DFE1F0]/80 shadow-tile hover:border-cobalt/40 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-md bg-navy-dark text-gold">
                        {item.part}
                      </span>
                      <span className="text-xs font-bold text-cobalt">
                        {item.page}
                      </span>
                    </div>
                    <h3 className="font-bold text-navy text-lg">{item.title}</h3>
                    <p className="text-sm text-muted mt-1.5 leading-relaxed">
                      {item.topics}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SAMPLE PAGES GALLERY */}
        <div style={{ order: sectionOrder("samples") }}>
          <SamplePagesGallery
            samples={samples}
            downloadEnabled={settings.sample_pdf_download_enabled}
            bookTitle={settings.title}
            coverImageUrl={settings.cover_image_url}
          />
        </div>

        {/* VIDEO SHOWCASE */}
        <div style={{ order: sectionOrder("videos") }}>
          <VideoShowcase videos={videos} />
        </div>

        {/* AUTHORS & RESEARCH TEAM */}
        {focus !== "home" && (
          <div style={{ order: sectionOrder("team") }}>
            <PublicationPeople people={people} />
          </div>
        )}

        {/* ORDER SECTION */}
        <div style={{ order: sectionOrder("order") }}>
          <OrderSection settings={settings} />
        </div>

        {/* TRACKING */}
        {focus === "track" && (
          <section
            id="track"
            style={{ order: sectionOrder("track") }}
            className="py-16 bg-cream"
          >
            <Suspense
              fallback={<div className="py-12 text-center text-navy">লোড হচ্ছে...</div>}
            >
              <TrackOrderClient />
            </Suspense>
          </section>
        )}
      </main>

      {/* FOOTER */}
      <footer className="bg-navy-dark text-[#DFE2FF] rounded-t-[28px] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-xl font-extrabold text-white tracking-tight">
              Test<span className="text-gold">Master</span>
            </h3>
            <p className="text-sm text-[#DFE2FF]/75 mt-2 leading-relaxed">
              ব্যাংক ও প্রতিযোগিতামূলক পরীক্ষার মানসম্মত প্রস্তুতির নির্ভরযোগ্য
              প্রকাশনী।
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <h4 className="font-bold text-gold mb-2">যোগাযোগ</h4>
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
              <span>{settings.publisher_address}</span>
            </p>
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-gold shrink-0" />
              <span>
                {settings.phone_primary}
                {settings.phone_secondary ? `, ${settings.phone_secondary}` : ""}
              </span>
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <h4 className="font-bold text-gold mb-2">যুক্ত থাকুন</h4>
            <div className="flex flex-wrap gap-2">
              {settings.facebook_page_url && (
                <a
                  href={settings.facebook_page_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-gold hover:text-gold-ink transition text-xs font-bold"
                >
                  ফেসবুক পেজ
                </a>
              )}
              {settings.facebook_group_url && (
                <a
                  href={settings.facebook_group_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-gold hover:text-gold-ink transition text-xs font-bold"
                >
                  ফেসবুক গ্রুপ
                </a>
              )}
              {settings.telegram_url && (
                <a
                  href={settings.telegram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-gold hover:text-gold-ink transition text-xs font-bold inline-flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" /> টেলিগ্রাম গ্রুপ
                </a>
              )}
            </div>
            <div className="pt-3 flex gap-4 text-xs text-gold">
              <Link href="/team" className="hover:underline">
                লেখক পরিচিতি
              </Link>
              <Link href="/track" className="hover:underline">
                অর্ডার ট্র্যাক করুন
              </Link>
            </div>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 pt-6 border-t border-white/10 text-center text-xs text-[#DFE2FF]/60">
          © {new Date().getFullYear()} {settings.publisher_name} Publication.
          সর্বস্বত্ব সংরক্ষিত।
        </div>
      </footer>
    </>
  );
}
