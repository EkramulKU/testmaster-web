"use client";

import { useState } from "react";
import Image from "next/image";
import { RotateCw } from "lucide-react";
import { isLocalStaticAsset } from "@/lib/utils";

const DEFAULT_FRONT = "/samples/book-front.webp";
const DEFAULT_SPINE = "/samples/book-spine.webp";
const DEFAULT_BACK = "/samples/book-back.webp";

function resolveFrontCover(coverImageUrl?: string): string {
  const clean = (coverImageUrl || "").trim();
  if (
    !clean ||
    clean === "/samples/cover-title.jpg" ||
    clean === "/samples/cover-title1.jpg"
  ) {
    return DEFAULT_FRONT;
  }
  return clean;
}

export default function Book3DCover({
  coverImageUrl,
  title,
  preload = false,
  compact = false,
  onClick,
  badgeText,
  ctaLabel,
}: {
  coverImageUrl?: string;
  title: string;
  preload?: boolean;
  compact?: boolean;
  onClick?: () => void;
  badgeText?: string;
  ctaLabel?: string;
}) {
  const [showBack, setShowBack] = useState(false);
  const frontSrc = resolveFrontCover(coverImageUrl);

  // Maintain exact 600:908 cover ratio and 80:600 (576-page) physical spine thickness
  const spineDepth = compact ? 34 : 42;
  const halfDepth = spineDepth / 2;

  const bookTransform = showBack
    ? "rotateY(-154deg) rotateX(3deg)"
    : "rotateY(27deg) rotateX(3deg)";

  const bookBody = (
    <div
      className={`group relative select-none ${
        compact
          ? "w-[215px] sm:w-[245px]"
          : "w-[255px] sm:w-[305px] lg:w-[320px]"
      } aspect-[600/908]`}
      style={{ perspective: "1500px" }}
    >
      {/* Realistic Studio Floor Shadow */}
      <div
        className="pointer-events-none absolute -bottom-6 left-1/2 h-9 w-[88%] -translate-x-1/2 rounded-full bg-black/55 blur-xl transition-all duration-500 group-hover:w-[92%] group-hover:bg-black/65"
      />

      {/* 3D Preserved Book Rig */}
      <div
        className={`relative h-full w-full transition-transform duration-700 ease-out ${
          !showBack
            ? "group-hover:[transform:rotateY(20deg)_rotateX(2deg)_translateY(-4px)]"
            : ""
        }`}
        style={{
          transformStyle: "preserve-3d",
          transform: bookTransform,
        }}
      >
        {/* 1. FRONT COVER FACE */}
        <div
          className="absolute inset-0 overflow-hidden rounded-r-[10px] rounded-l-[2px] bg-[#0C1440] border border-white/15 shadow-2xl"
          style={{
            transform: `translateZ(${halfDepth}px)`,
            backfaceVisibility: "hidden",
          }}
        >
          <Image
            src={frontSrc}
            alt={title}
            fill
            preload={preload}
            sizes={
              compact
                ? "(max-width: 640px) 215px, 245px"
                : "(max-width: 640px) 255px, 320px"
            }
            unoptimized={!isLocalStaticAsset(frontSrc)}
            className="object-cover"
          />
          {/* Hardcover Spine Groove Crease & Studio Specular Sheen */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-5 bg-gradient-to-r from-black/45 via-white/10 to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 left-[7px] w-[1.5px] bg-black/35" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.03] to-white/[0.14]" />

          {badgeText && (
            <div className="absolute top-3 right-3 rounded-full bg-navy-dark/90 backdrop-blur-sm border border-gold/60 px-2.5 py-1 text-[11px] font-bold text-gold shadow">
              {badgeText}
            </div>
          )}

          {ctaLabel && (
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-dark/95 via-navy-dark/70 to-transparent p-4 pt-10 flex items-center justify-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-gold px-4 py-2 text-xs sm:text-sm font-extrabold text-gold-ink shadow-lg transition-transform duration-300 group-hover:scale-105">
                {ctaLabel}
              </span>
            </div>
          )}
        </div>

        {/* 2. LEFT REAL SPINE FACE (Side Border from coverpic.jpeg!) */}
        <div
          className="absolute top-0 bottom-0 overflow-hidden bg-[#0A0F2E] border-y border-l border-white/15"
          style={{
            width: `${spineDepth}px`,
            left: `-${spineDepth}px`,
            transformOrigin: "right center",
            transform: `translateZ(${halfDepth}px) rotateY(-90deg)`,
          }}
        >
          <Image
            src={DEFAULT_SPINE}
            alt={`${title} স্পাইন`}
            fill
            preload={preload}
            sizes="48px"
            className="object-cover"
          />
          {/* Cylindrical Spine Shading for Realistic 3D Depth */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/35 via-white/[0.08] to-black/30" />
        </div>

        {/* 3. RIGHT PAPER PAGES BLOCK */}
        <div
          className="absolute top-[3px] bottom-[3px] rounded-r-sm border-y border-slate-300"
          style={{
            width: `${spineDepth - 3}px`,
            left: "calc(100% - 2px)",
            transformOrigin: "left center",
            transform: `translateZ(${halfDepth - 1.5}px) rotateY(90deg)`,
            background:
              "repeating-linear-gradient(90deg, #f8fafc 0px, #e2e8f0 1.5px, #ffffff 3px, #cbd5e1 4.5px)",
          }}
        />

        {/* 4. BACK COVER FACE */}
        <div
          className="absolute inset-0 overflow-hidden rounded-l-[10px] rounded-r-[2px] bg-[#0C1440] border border-white/15 shadow-2xl"
          style={{
            transform: `rotateY(180deg) translateZ(${halfDepth}px)`,
            backfaceVisibility: "hidden",
          }}
        >
          <Image
            src={DEFAULT_BACK}
            alt={`${title} পেছনের কভার`}
            fill
            sizes={
              compact
                ? "(max-width: 640px) 215px, 245px"
                : "(max-width: 640px) 255px, 320px"
            }
            className="object-cover"
          />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-5 bg-gradient-to-l from-black/45 via-white/10 to-transparent" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col items-center">
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          aria-label={`${title} নমুনা পৃষ্ঠা খুলুন`}
          className="cursor-pointer pl-5 focus:outline-none focus-visible:ring-4 focus-visible:ring-gold/60 rounded-2xl"
        >
          {bookBody}
        </button>
      ) : (
        <div className="pl-5">{bookBody}</div>
      )}

      {!compact && (
        <button
          type="button"
          onClick={() => setShowBack((prev) => !prev)}
          className="mt-7 inline-flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-gold transition active:scale-95"
        >
          <RotateCw className="h-3.5 w-3.5" />
          {showBack ? "সামনের কভার দেখুন" : "ঘুরিয়ে পেছনের কভার দেখুন"}
        </button>
      )}
    </div>
  );
}
