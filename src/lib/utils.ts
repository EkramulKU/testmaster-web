import type { OrderStatus, PaymentStatus } from "./types";

export function generateTrackingCode(): string {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `TM-${randomDigits}`;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/[\s\-()]/g, "").trim();
}

export function toYoutubeEmbedUrl(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.slice(1).split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      if (parsed.pathname.startsWith("/embed/")) {
        return trimmed;
      }
      if (parsed.pathname.startsWith("/shorts/")) {
        const id = parsed.pathname.split("/")[2];
        return id ? `https://www.youtube.com/embed/${id}` : null;
      }
      const v = parsed.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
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
