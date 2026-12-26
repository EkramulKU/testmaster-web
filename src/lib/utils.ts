import type {
  BookSettings,
  OrderStatus,
  PaymentMethodOption,
  PaymentStatus,
} from "./types";

export const DEFAULT_ISBN = "978-984-36-3772-7";

export function buildDefaultPaymentMethods(
  bkashNumber = "01312720073",
  bkashAccountType = "Personal (Send Money)",
  bkashInstructions = "উপরের বিকাশ পার্সোনাল নম্বরে মোট টাকা Send Money করুন। এরপর যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি এবং বিকাশ TrxID নিচের ঘরে লিখে অর্ডার নিশ্চিত করুন।"
): PaymentMethodOption[] {
  const cleanNumber = bkashNumber.trim() || "01312720073";
  return [
    {
      id: "bkash",
      name: "বিকাশ সেন্ড মানি (bKash)",
      account_number: cleanNumber,
      account_type: bkashAccountType.trim() || "Personal (Send Money)",
      instructions:
        bkashInstructions.trim() ||
        "উপরের বিকাশ নম্বরে মোট টাকা Send Money করে আপনার নম্বর ও TrxID লিখে অর্ডার নিশ্চিত করুন।",
      color: "#E2136E",
      is_active: true,
    },
    {
      id: "nagad",
      name: "নগদ সেন্ড মানি (Nagad)",
      account_number: cleanNumber,
      account_type: "Personal (Send Money)",
      instructions:
        "উপরের নগদ পার্সোনাল নম্বরে মোট টাকা Send Money করুন। এরপর যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি এবং নগদ TrxID নিচের ঘরে লিখে অর্ডার নিশ্চিত করুন।",
      color: "#F37021",
      is_active: true,
    },
  ];
}

export function normalizePaymentMethods(
  raw: unknown,
  fallbackSettings?: Partial<
    Pick<BookSettings, "bkash_number" | "bkash_account_type" | "bkash_instructions">
  >
): PaymentMethodOption[] {
  let parsed: unknown = raw;
  if (typeof raw === "string") {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  if (Array.isArray(parsed) && parsed.length > 0) {
    const cleaned: PaymentMethodOption[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const rawId = String(obj.id || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "");
      const id = rawId || `pm_${cleaned.length + 1}`;
      if (id === "cod" || seen.has(id)) continue;
      const name = String(obj.name || "").trim();
      if (!name) continue;
      seen.add(id);
      const rawColor = String(obj.color || "").trim();
      const color = /^#[0-9a-fA-F]{6}$/.test(rawColor) ? rawColor : "#3B44C9";
      cleaned.push({
        id,
        name: name.slice(0, 80),
        account_number: String(obj.account_number || "").trim().slice(0, 80),
        account_type:
          String(obj.account_type || "Personal (Send Money)")
            .trim()
            .slice(0, 80) || "Personal (Send Money)",
        instructions: String(obj.instructions || "").trim().slice(0, 600),
        color,
        is_active: obj.is_active !== false,
      });
    }
    if (cleaned.length > 0) return cleaned;
  }

  return buildDefaultPaymentMethods(
    fallbackSettings?.bkash_number,
    fallbackSettings?.bkash_account_type,
    fallbackSettings?.bkash_instructions
  );
}

export function getPaymentMethodDisplayLabel(
  methodId: string,
  savedLabel?: string | null,
  methods?: PaymentMethodOption[]
): string {
  if (methodId === "cod") return "ক্যাশ অন ডেলিভারি (COD)";
  if (savedLabel && savedLabel.trim()) return savedLabel.trim();
  const matched = methods?.find((m) => m.id === methodId);
  if (matched) return matched.name;
  if (methodId === "bkash") return "বিকাশ সেন্ড মানি (bKash)";
  if (methodId === "nagad") return "নগদ সেন্ড মানি (Nagad)";
  if (methodId === "rocket") return "রকেট (Rocket)";
  if (methodId === "upay") return "উপায় (Upay)";
  return methodId.toUpperCase();
}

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
    label: "পেমেন্ট যাচাইকরণ অপেক্ষমাণ",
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
