"use client";

import { useState } from "react";
import { Play } from "lucide-react";

export default function LiteYoutubeEmbed({
  videoId,
  embedUrl,
  title,
}: {
  videoId: string | null;
  embedUrl: string;
  title: string;
}) {
  const [activated, setActivated] = useState(false);

  if (!videoId || activated) {
    const activeSrc = videoId
      ? `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`
      : embedUrl;
    return (
      <iframe
        src={activeSrc}
        title={title}
        loading="lazy"
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setActivated(true)}
      aria-label={`${title} ভিডিও চালান`}
      className="group relative block h-full w-full overflow-hidden bg-navy-dark text-left focus:outline-none focus-visible:ring-4 focus-visible:ring-gold/70"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
        alt={title}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 opacity-90 group-hover:opacity-100"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-dark/70 via-navy-dark/20 to-transparent" />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold text-navy-dark shadow-2xl ring-4 ring-white/25 transition-transform duration-200 group-hover:scale-110">
          <Play className="h-7 w-7 fill-current ml-0.5" />
        </span>
      </span>
    </button>
  );
}
