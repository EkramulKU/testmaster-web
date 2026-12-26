"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Loader2,
  Package,
  PackageSearch,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import type { Order, OrderHistoryItem, OrderStatus, PaymentStatus } from "@/lib/types";
import {
  formatDateTime,
  formatTaka,
  getPaymentMethodDisplayLabel,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from "@/lib/utils";

const STEPS: { key: OrderStatus; label: string }[] = [
  { key: "pending", label: "অর্ডার গৃহীত" },
  { key: "confirmed", label: "কনফার্মড" },
  { key: "packed", label: "প্যাকেজিং" },
  { key: "shipped", label: "কুরিয়ারে প্রেরণ" },
  { key: "delivered", label: "ডেলিভারি সম্পন্ন" },
];

export default function TrackOrderClient() {
  const searchParams = useSearchParams();
  const initialCode = searchParams.get("code") || "";

  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{
    order: Partial<Order> & {
      tracking_code: string;
      customer_name: string;
      district: string;
      delivery_zone: "inside_dhaka" | "outside_dhaka";
      quantity: number;
      total_amount: number;
      payment_method: string;
      payment_method_label?: string;
      payment_status: PaymentStatus;
      order_status: OrderStatus;
      courier_name: string;
      courier_tracking_no: string;
      admin_note: string;
      created_at: string;
    };
    history: OrderHistoryItem[];
  } | null>(null);

  async function lookupOrder(trackingCode: string, orderPhone: string) {
    if (!trackingCode.trim() || !orderPhone.trim()) {
      setError("ট্র্যাকিং কোড এবং অর্ডারের মোবাইল নম্বর—দুটিই লিখুন।");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        code: trackingCode.trim(),
        phone: orderPhone.trim(),
      });
      const res = await fetch(`/api/orders/track?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setResult(null);
        setError(data.error || "অর্ডার পাওয়া যায়নি।");
      } else {
        setResult(data);
      }
    } catch {
      setError("তথ্য অনুসন্ধান করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void lookupOrder(code, phone);
  }

  const activeStep = result
    ? ORDER_STATUS_META[result.order.order_status].stepIndex
    : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-navy text-gold-light flex items-center justify-center mx-auto mb-4 shadow">
          <PackageSearch className="w-7 h-7" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-navy">
          আপনার অর্ডার ট্র্যাক করুন
        </h1>
        <p className="text-slate-600 text-sm sm:text-base mt-2">
          অর্ডারের নিরাপত্তার জন্য ট্র্যাকিং কোড এবং অর্ডারে দেওয়া মোবাইল নম্বর—দুটিই প্রয়োজন।
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#DFE1F0] p-5 sm:p-6 shadow-card space-y-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="ট্র্যাকিং কোড (TM-...)"
            className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
          />
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="অর্ডারের মোবাইল নম্বর"
            className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="bg-gold hover:bg-gold-light text-gold-ink font-extrabold px-6 py-3 rounded-full inline-flex items-center justify-center gap-2 active:scale-[0.97] transition"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Search className="w-5 h-5" />
            )}
            খুঁজুন
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
      </form>

      {result && (
        <div className="mt-8 bg-white rounded-2xl border border-[#DFE1F0] shadow-card overflow-hidden">
          {/* Header */}
          <div className="bg-[linear-gradient(160deg,#0B1038_0%,#1B2266_100%)] text-white p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs text-gold font-bold uppercase tracking-wider">
                ট্র্যাকিং কোড
              </span>
              <h2 className="text-2xl font-mono font-bold">
                {result.order.tracking_code}
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                অর্ডারের তারিখ: {formatDateTime(result.order.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                  ORDER_STATUS_META[result.order.order_status].color
                }`}
              >
                {ORDER_STATUS_META[result.order.order_status].label}
              </span>
              <span
                className={`text-xs font-bold px-3 py-1.5 rounded-full border ${
                  PAYMENT_STATUS_META[result.order.payment_status].color
                }`}
              >
                {PAYMENT_STATUS_META[result.order.payment_status].label}
              </span>
            </div>
          </div>

          {/* Progress Stepper */}
          <div className="p-6 border-b border-slate-200 bg-cream/60">
            {result.order.order_status === "cancelled" ? (
              <div className="flex items-center gap-3 text-red-700 font-semibold">
                <XCircle className="w-6 h-6 shrink-0" />
                <span>এই অর্ডারটি বাতিল করা হয়েছে।</span>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-2">
                {STEPS.map((step, i) => {
                  const completed = i <= activeStep;
                  return (
                    <div key={step.key} className="text-center">
                      <div
                        className={`w-8 h-8 sm:w-10 sm:h-10 mx-auto rounded-full flex items-center justify-center border-2 transition ${
                          completed
                            ? "bg-navy border-gold text-gold-light"
                            : "bg-white border-slate-300 text-slate-400"
                        }`}
                      >
                        {completed ? (
                          <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
                        ) : (
                          <span className="text-xs font-bold">{i + 1}</span>
                        )}
                      </div>
                      <p
                        className={`text-[11px] sm:text-xs mt-2 font-semibold ${
                          completed ? "text-navy" : "text-slate-400"
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-b border-slate-200">
            <div className="space-y-1.5">
              <p>
                <span className="text-slate-500">গ্রাহক:</span>{" "}
                <strong>{result.order.customer_name}</strong>
              </p>
              <p>
                <span className="text-slate-500">জেলা:</span>{" "}
                <strong>{result.order.district}</strong> (
                {result.order.delivery_zone === "inside_dhaka"
                  ? "ঢাকার ভেতরে"
                  : "ঢাকার বাইরে"}
                )
              </p>
              <p>
                <span className="text-slate-500">বইয়ের সংখ্যা:</span>{" "}
                <strong>{result.order.quantity} কপি</strong>
              </p>
            </div>
            <div className="space-y-1.5">
              <p>
                <span className="text-slate-500">সর্বমোট মূল্য:</span>{" "}
                <strong className="text-burgundy">
                  {formatTaka(result.order.total_amount)}
                </strong>
              </p>
              <p>
                <span className="text-slate-500">পেমেন্ট মাধ্যম:</span>{" "}
                <strong>
                  {getPaymentMethodDisplayLabel(
                    result.order.payment_method,
                    result.order.payment_method_label
                  )}
                </strong>
              </p>
              {result.order.courier_name && (
                <p className="flex items-center gap-1.5 text-navy font-semibold">
                  <Truck className="w-4 h-4 text-gold" />
                  কুরিয়ার: {result.order.courier_name}
                  {result.order.courier_tracking_no
                    ? ` (কোড: ${result.order.courier_tracking_no})`
                    : ""}
                </p>
              )}
            </div>
            {result.order.admin_note && (
              <div className="sm:col-span-2 bg-gold-pale border border-gold/40 rounded-xl p-3 text-xs text-navy">
                <strong>প্রকাশনীর বার্তা:</strong> {result.order.admin_note}
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="p-6">
            <h3 className="font-bold text-navy mb-4 flex items-center gap-2 text-sm uppercase tracking-wider">
              <Package className="w-4 h-4 text-burgundy" />
              অর্ডার আপডেট টাইমলাইন
            </h3>
            <div className="space-y-4">
              {result.history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 border-l-2 border-gold pl-4 pb-1"
                >
                  <Clock className="w-4 h-4 text-gold mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-navy">
                      {item.note}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {formatDateTime(item.created_at)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
