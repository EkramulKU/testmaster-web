import type { OrderStatus, PaymentStatus } from "./types";

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, "").trim();
}

export function isLocalStaticAsset(src: string | undefined | null): boolean {
  if (!src) return false;
  return (
    src.startsWith("/") &&
    !src.startsWith("//") &&
    !src.startsWith("/api/")
  );
}

export function extractYoutubeVideoId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");
    let id: string | null = null;
    if (host === "youtu.be") {
      id = parsed.pathname.slice(1).split("/")[0] || null;
    } else if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (parsed.pathname.startsWith("/embed/")) {
        id = parsed.pathname.split("/")[2] || null;
      } else if (parsed.pathname.startsWith("/shorts/")) {
        id = parsed.pathname.split("/")[2] || null;
      } else {
        id = parsed.searchParams.get("v");
      }
    }
    if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
      return id;
    }
  } catch {
    return null;
  }
  return null;
}

export function toYoutubeEmbedUrl(url: string): string | null {
  const videoId = extractYoutubeVideoId(url);
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}`;
  }
  if (!url) return null;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");
    if (
      (host === "youtube.com" || host === "m.youtube.com") &&
      parsed.pathname.startsWith("/embed/")
    ) {
      return trimmed;
    }
  } catch {
    return null;
  }
  return null;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; stepIndex: number }
> = {
  pending: {
    label: "অর্ডার পেন্ডিং",
    color: "bg-amber-100 text-amber-800 border-amber-300",
    stepIndex: 0,
  },
  confirmed: {
    label: "অর্ডার কনফার্মড",
    color: "bg-blue-100 text-blue-800 border-blue-300",
    stepIndex: 1,
  },
  packed: {
    label: "প্যাকেজিং সম্পন্ন",
    color: "bg-indigo-100 text-indigo-800 border-indigo-300",
    stepIndex: 2,
  },
  shipped: {
    label: "কুরিয়ারে পাঠানো হয়েছে",
    color: "bg-purple-100 text-purple-800 border-purple-300",
    stepIndex: 3,
  },
  delivered: {
    label: "ডেলিভারি সম্পন্ন",
    color: "bg-emerald-100 text-emerald-800 border-emerald-300",
    stepIndex: 4,
  },
  cancelled: {
    label: "অর্ডার বাতিল",
    color: "bg-red-100 text-red-800 border-red-300",
    stepIndex: -1,
  },
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; color: string }
> = {
  unpaid: {
    label: "অপরিশোধিত (ক্যাশ অন ডেলিভারি)",
    color: "bg-slate-100 text-slate-700 border-slate-300",
  },
  pending_verification: {
    label: "বিকাশ যাচাইকরণ অপেক্ষমাণ",
    color: "bg-amber-100 text-amber-800 border-amber-300",
  },
  verified: {
    label: "পেমেন্ট যাচাইকৃত",
    color: "bg-emerald-100 text-emerald-800 border-emerald-300",
  },
};

export function formatTaka(amount: number): string {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

export function formatDateTime(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat("bn-BD", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Dhaka",
    }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
}
