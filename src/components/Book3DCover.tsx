"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { isLocalStaticAsset } from "@/lib/utils";

const DEFAULT_FRONT = "/samples/book-front.webp";
const DEFAULT_SPINE = "/samples/book-spine.webp";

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
  const containerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState<{ ry: number; rx: number; glareX: number; glareY: number } | null>(
    null
  );

  const frontSrc = resolveFrontCover(coverImageUrl);

  // Physical proportions matching the 576-page thick spine (80:600 ratio)
  const spineDepth = compact ? 36 : 46;
  const halfDepth = spineDepth / 2;

  // Base resting studio pose: negative rotateX reveals the ivory top paper block,
  // positive rotateY showcases the left spine border alongside the front cover.
  const baseRy = compact ? 25 : 27;
  const baseRx = compact ? -5 : -6;
  const activeRy = tilt ? tilt.ry : baseRy;
  const activeRx = tilt ? tilt.rx : baseRx;
  const glareX = tilt ? tilt.glareX : 68;
  const glareY = tilt ? tilt.glareY : 22;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch") return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 .. +0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5; // -0.5 .. +0.5
    setTilt({
      ry: Number((baseRy - nx * 13).toFixed(2)),
      rx: Number((baseRx + ny * 9).toFixed(2)),
      glareX: Math.round((nx + 0.5) * 100),
      glareY: Math.round((ny + 0.5) * 100),
    });
  }

  function handlePointerLeave() {
    setTilt(null);
  }

  const bookBody = (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`group relative select-none ${
        compact
          ? "w-[210px] sm:w-[238px]"
          : "w-[252px] sm:w-[302px] lg:w-[322px]"
      } aspect-[600/908]`}
      style={{ perspective: "1550px" }}
    >
      {/* Ambient Studio Spotlight Halo (separates dark navy cover from dark hero background) */}
      {!compact && (
        <div
          className="pointer-events-none absolute -inset-10 -z-10 rounded-full opacity-95 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background:
              "radial-gradient(circle at 52% 48%, rgba(255, 180, 31, 0.24) 0%, rgba(92, 107, 255, 0.28) 42%, rgba(11, 16, 56, 0) 74%)",
          }}
        />
      )}

      {/* Multi-layered Realistic Studio Floor Contact & Drop Shadow */}
      <div
        className="pointer-events-none absolute -bottom-7 left-[46%] h-10 w-[94%] -translate-x-1/2 rounded-[100%] bg-black/60 blur-xl transition-all duration-500 group-hover:blur-2xl"
      />
      <div
        className="pointer-events-none absolute -bottom-3.5 left-[47%] h-4 w-[78%] -translate-x-1/2 rounded-[100%] bg-black/70 blur-md"
      />

      {/* 3D Book Geometry Rig */}
      <div
        className="relative h-full w-full"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateY(${activeRy}deg) rotateX(${activeRx}deg) rotateZ(-0.6deg)`,
          transition: tilt
            ? "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)"
            : "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* 1. BACK HARDCOVER BOARD (gives authentic rear overhang rim at top & bottom) */}
        <div
          className="absolute inset-0 rounded-r-[7px] rounded-l-[2px] bg-[#0B1238]"
          style={{
            transform: `translateZ(-${halfDepth}px)`,
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.18)",
          }}
        />

        {/* 2. TOP IVORY PAPER PAGES BLOCK (recessed 3px inside hardcover boards + headband!) */}
        <div
          className="absolute left-[1px] right-[4px] top-[3px] overflow-hidden"
          style={{
            height: `${spineDepth - 2}px`,
            transformOrigin: "center top",
            transform: `translateZ(-${halfDepth - 1}px) rotateX(90deg)`,
            background:
              "repeating-linear-gradient(0deg, #faf8f2 0px, #e6e2d6 1.2px, #fdfcf8 2.6px, #d6d1c4 3.8px)",
            boxShadow:
              "inset 0 0 8px rgba(15, 23, 42, 0.22), inset 4px 0 6px rgba(15, 23, 42, 0.18)",
          }}
        >
          {/* Classic Gold-Striped Bookbinder Headband at the Spine Top */}
          <div
            className="absolute inset-y-0 left-0 w-2.5"
            style={{
              background:
                "repeating-linear-gradient(0deg, #FFB41F 0px, #FFB41F 2.5px, #1B2266 2.5px, #1B2266 5px)",
            }}
          />
        </div>

        {/* 3. RIGHT FORE-EDGE PAPER PAGES BLOCK */}
        <div
          className="absolute top-[3px] bottom-[3px]"
          style={{
            width: `${spineDepth - 2}px`,
            left: "calc(100% - 4px)",
            transformOrigin: "left center",
            transform: `translateZ(${halfDepth - 1}px) rotateY(90deg)`,
            background:
              "repeating-linear-gradient(90deg, #f9f7f0 0px, #e4e0d5 1.3px, #ffffff 2.6px, #d4cfc2 4px)",
            boxShadow: "inset 0 0 10px rgba(0,0,0,0.22)",
          }}
        />

        {/* 4. LEFT REAL SPINE FACE (fused seam-free to front cover with 0.5px overlap) */}
        <div
          className="absolute top-0 bottom-0 overflow-hidden rounded-l-[3px] bg-[#12163A]"
          style={{
            width: `${spineDepth + 1}px`,
            left: `-${spineDepth}px`,
            transformOrigin: "right center",
            transform: `translateZ(${halfDepth}px) rotateY(-90deg)`,
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.25), inset 0 -1px 0 rgba(0,0,0,0.45)",
          }}
        >
          <Image
            src={DEFAULT_SPINE}
            alt={`${title} স্পাইন`}
            fill
            preload={preload}
            quality={95}
            sizes="56px"
            className="object-cover"
          />
          {/* Cylindrical Spine Specular Highlight & Edge Rounding */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(0,0,0,0.42) 0%, rgba(255,255,255,0.16) 24%, rgba(255,255,255,0.04) 64%, rgba(0,0,0,0.34) 96%, rgba(0,0,0,0.55) 100%)",
            }}
          />
        </div>

        {/* 5. FRONT HARDCOVER FACE */}
        <div
          className="absolute inset-0 overflow-hidden rounded-r-[8px] rounded-l-[1px] bg-[#141942]"
          style={{
            transform: `translateZ(${halfDepth}px)`,
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,0.32), inset -1px 0 0 rgba(255,255,255,0.2), inset 0 -1px 0 rgba(0,0,0,0.45)",
          }}
        >
          <Image
            src={frontSrc}
            alt={title}
            fill
            preload={preload}
            fetchPriority={preload ? "high" : undefined}
            quality={95}
            sizes={
              compact
                ? "(max-width: 640px) 210px, 240px"
                : "(max-width: 640px) 255px, 330px"
            }
            unoptimized={!isLocalStaticAsset(frontSrc)}
            className="object-cover"
          />

          {/* Authentic Hardcover French-Groove Binding Crease on Left Hinge */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-4"
            style={{
              background:
                "linear-gradient(90deg, rgba(255,255,255,0.22) 0px, rgba(0,0,0,0.42) 2.5px, rgba(0,0,0,0.5) 5px, rgba(255,255,255,0.16) 7.5px, rgba(0,0,0,0.2) 10px, transparent 15px)",
            }}
          />

          {/* Dynamic Softbox Specular Sheen */}
          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.05) 34%, transparent 66%)`,
            }}
          />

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
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${title} নমুনা পৃষ্ঠা খুলুন`}
        className="cursor-pointer pl-6 pt-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-gold/60 rounded-2xl"
      >
        {bookBody}
      </button>
    );
  }

  return <div className="pl-7 pt-2">{bookBody}</div>;
}
