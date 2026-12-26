"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  PackageSearch,
  ShoppingBag,
  Smartphone,
  Truck,
} from "lucide-react";
import type { BookSettings } from "@/lib/types";
import {
  formatTaka,
  getPaymentMethodDisplayLabel,
  normalizePaymentMethods,
} from "@/lib/utils";

const BD_DISTRICTS = [
  "ঢাকা",
  "চট্টগ্রাম",
  "খুলনা",
  "রাজশাহী",
  "সিলেট",
  "রংপুর",
  "বরিশাল",
  "ময়মনসিংহ",
  "কুমিল্লা",
  "বগুড়া",
  "গাজীপুর",
  "নারায়ণগঞ্জ",
  "যশোর",
  "দিনাজপুর",
  "টাঙ্গাইল",
  "ফরিদপুর",
  "পাবনা",
  "নোয়াখালী",
  "কক্সবাজার",
  "অন্যান্য জেলা",
];

export default function OrderSection({ settings }: { settings: BookSettings }) {
  const effectivePrice =
    settings.sale_price > 0 && settings.sale_price < settings.regular_price
      ? settings.sale_price
      : settings.regular_price;

  const activeDigitalMethods = normalizePaymentMethods(
    settings.payment_methods,
    settings
  ).filter((m) => m.is_active);
  const codEnabled = settings.cod_enabled !== false;
  const defaultMethodId =
    activeDigitalMethods[0]?.id || (codEnabled ? "cod" : "");

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [district, setDistrict] = useState("ঢাকা");
  const [deliveryZone, setDeliveryZone] = useState<
    "inside_dhaka" | "outside_dhaka"
  >("inside_dhaka");
  const [address, setAddress] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<string>(defaultMethodId);
  const [bkashSenderNumber, setBkashSenderNumber] = useState("");
  const [bkashTrxId, setBkashTrxId] = useState("");

  const selectedDigitalMethod =
    paymentMethod !== "cod"
      ? activeDigitalMethods.find((m) => m.id === paymentMethod) ||
        activeDigitalMethods[0]
      : undefined;
  const effectivePaymentMethod =
    paymentMethod === "cod" && codEnabled
      ? "cod"
      : selectedDigitalMethod?.id || (codEnabled ? "cod" : "");

  const [copiedBkash, setCopiedBkash] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [duplicateOrderCode, setDuplicateOrderCode] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<{
    tracking_code: string;
    total_amount: number;
    payment_method: string;
    payment_method_label?: string;
  } | null>(null);

  const deliveryCharge =
    deliveryZone === "inside_dhaka"
      ? settings.delivery_inside_dhaka
      : settings.delivery_outside_dhaka;
  const subtotal = effectivePrice * quantity;
  const totalAmount = subtotal + deliveryCharge;

  async function copyText(text: string, which: "bkash" | "code") {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "bkash") {
        setCopiedBkash(true);
        setTimeout(() => setCopiedBkash(false), 2000);
      } else {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      }
    } catch {
      // ignore clipboard error
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setDuplicateOrderCode(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          phone,
          email,
          district,
          delivery_zone: deliveryZone,
          address,
          quantity,
          payment_method: effectivePaymentMethod,
          bkash_sender_number: bkashSenderNumber,
          bkash_trx_id: bkashTrxId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "অর্ডার সম্পন্ন করা যায়নি।");
        setDuplicateOrderCode(data.tracking_code || null);
      } else {
        setDuplicateOrderCode(null);
        setCreatedOrder({
          tracking_code: data.tracking_code,
          total_amount: data.order.total_amount,
          payment_method: data.order.payment_method,
          payment_method_label: data.order.payment_method_label,
        });
      }
    } catch {
      setError("সার্ভারের সাথে সংযোগ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="order"
      className="py-16 sm:py-20 bg-[linear-gradient(160deg,#0B1038_0%,#1B2266_100%)] text-white relative overflow-hidden"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="inline-block text-xs font-bold tracking-wider uppercase text-gold bg-white/10 border border-white/25 px-3.5 py-1 rounded-full mb-3">
            সরাসরি প্রকাশনী থেকে অর্ডার
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold">
            {settings.title} বইটি অর্ডার করুন
          </h2>
          <p className="text-[#DFE2FF]/85 mt-2 text-sm sm:text-base">
            কোনো পেমেন্ট গেটওয়ে ঝামেলা নেই — বিকাশ, নগদ বা অন্যান্য মোবাইল ব্যাংকিং
            অথবা ক্যাশ অন ডেলিভারিতে সহজেই অর্ডার করুন।
          </p>
        </div>

        {settings.stock_status === "out_of_stock" ? (
          <div className="bg-white/10 border border-gold/40 rounded-2xl p-8 text-center max-w-xl mx-auto">
            <p className="text-xl font-bold text-gold-light">
              বইটি বর্তমানে স্টক আউট রয়েছে
            </p>
            <p className="text-sm text-slate-200 mt-2">
              পরবর্তী মুদ্রণ সম্পর্কে জানতে যোগাযোগ করুন: {settings.phone_primary}
            </p>
          </div>
        ) : createdOrder ? (
          <div className="bg-white text-navy rounded-2xl p-6 sm:p-10 max-w-xl mx-auto shadow-2xl border-2 border-gold text-center">
            <CheckCircle2 className="w-16 h-16 text-emerald-600 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-navy">
              আপনার অর্ডার সফলভাবে গৃহীত হয়েছে!
            </h3>
            <p className="text-sm text-slate-600 mt-2">
              নিচের ট্র্যাকিং কোডটি সংরক্ষণ করুন। এটি ব্যবহার করে যেকোনো সময়
              আপনার অর্ডারের বর্তমান অবস্থা জানতে পারবেন।
            </p>

            <div className="mt-6 bg-cream border border-gold/40 rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="text-left">
                <span className="text-xs text-slate-500 block">
                  অর্ডার ট্র্যাকিং কোড
                </span>
                <span className="text-2xl font-mono font-bold text-navy tracking-wider">
                  {createdOrder.tracking_code}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyText(createdOrder.tracking_code, "code")}
                className="px-3.5 py-2 rounded-lg bg-navy text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-navy-light transition"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" /> কপি হয়েছে
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" /> কপি করুন
                  </>
                )}
              </button>
            </div>

            <div className="mt-4 text-sm text-slate-700 bg-slate-50 rounded-xl p-4 text-left space-y-1">
              <p>
                <strong>মোট মূল্য:</strong> {formatTaka(createdOrder.total_amount)}
              </p>
              <p>
                <strong>পেমেন্ট পদ্ধতি:</strong>{" "}
                {effectivePaymentMethod === "cod" ||
                createdOrder.payment_method === "cod"
                  ? "ক্যাশ অন ডেলিভারি"
                  : `${getPaymentMethodDisplayLabel(
                      createdOrder.payment_method,
                      createdOrder.payment_method_label,
                      activeDigitalMethods
                    )} (যাচাইকরণ অপেক্ষমাণ)`}
              </p>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <Link
                href={`/track?code=${encodeURIComponent(createdOrder.tracking_code)}`}
                className="flex-1 bg-gold hover:bg-gold-light text-gold-ink font-extrabold py-3 px-4 rounded-full inline-flex items-center justify-center gap-2 transition"
              >
                <PackageSearch className="w-5 h-5" />
                অর্ডার ট্র্যাক করুন
              </Link>
              <button
                type="button"
                onClick={() => {
                  setCreatedOrder(null);
                  setBkashTrxId("");
                }}
                className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 font-semibold hover:bg-slate-100 transition"
              >
                নতুন অর্ডার করুন
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            {/* Left Form */}
            <div className="lg:col-span-7 bg-white text-navy rounded-2xl p-6 sm:p-8 shadow-xl space-y-5">
              <h3 className="text-lg font-bold border-b border-slate-200 pb-3 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-burgundy" />
                গ্রাহকের তথ্য ও ঠিকানা
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    আপনার পূর্ণ নাম *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="যেমন: মো. রাশেদুল ইসলাম"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    জেলা *
                  </label>
                  <select
                    value={district}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDistrict(val);
                      setDeliveryZone(
                        val === "ঢাকা" ? "inside_dhaka" : "outside_dhaka"
                      );
                    }}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-gold"
                  >
                    {BD_DISTRICTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    ইমেইল (ঐচ্ছিক)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@email.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  ডেলিভারি এলাকা *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryZone("inside_dhaka")}
                    className={`p-3 rounded-xl border text-left transition ${
                      deliveryZone === "inside_dhaka"
                        ? "border-navy bg-gold-pale ring-1 ring-navy"
                        : "border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    <div className="font-bold text-sm">ঢাকার ভেতরে</div>
                    <div className="text-xs text-slate-600">
                      ডেলিভারি চার্জ: {formatTaka(settings.delivery_inside_dhaka)}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryZone("outside_dhaka")}
                    className={`p-3 rounded-xl border text-left transition ${
                      deliveryZone === "outside_dhaka"
                        ? "border-navy bg-gold-pale ring-1 ring-navy"
                        : "border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    <div className="font-bold text-sm">ঢাকার বাইরে</div>
                    <div className="text-xs text-slate-600">
                      ডেলিভারি চার্জ: {formatTaka(settings.delivery_outside_dhaka)}
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  পূর্ণাঙ্গ ডেলিভারি ঠিকানা *
                </label>
                <textarea
                  rows={3}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="বাসা/হোল্ডিং নম্বর, রোড, এলাকা, থানা ও পোস্ট অফিস..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-1.5">
                  বইয়ের সংখ্যা (কপি)
                </label>
                <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 font-bold"
                  >
                    −
                  </button>
                  <span className="px-6 py-2 font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(50, q + 1))}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 font-bold"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Right Payment & Summary */}
            <div className="lg:col-span-5 bg-white text-navy rounded-2xl p-6 sm:p-7 shadow-xl space-y-5 border-t-4 border-gold">
              <h3 className="text-lg font-bold border-b border-slate-200 pb-3">
                অর্ডার সারাংশ ও পেমেন্ট
              </h3>

              <div className="bg-cream rounded-xl p-4 space-y-2 text-sm border border-[#DFE1F0]">
                <div className="flex justify-between">
                  <span className="text-muted">
                    {settings.title} × {quantity}
                  </span>
                  <span className="font-semibold">{formatTaka(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">
                    ডেলিভারি চার্জ (
                    {deliveryZone === "inside_dhaka"
                      ? "ঢাকার ভেতরে"
                      : "ঢাকার বাইরে"}
                    )
                  </span>
                  <span className="font-semibold">
                    {formatTaka(deliveryCharge)}
                  </span>
                </div>
                <div className="border-t border-[#DFE1F0] pt-2 flex justify-between text-base font-bold text-navy">
                  <span>সর্বমোট পরিশোধযোগ্য</span>
                  <span className="text-cobalt text-lg font-extrabold">
                    {formatTaka(totalAmount)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-sm font-semibold">
                  পেমেন্ট পদ্ধতি বেছে নিন *
                </label>

                {activeDigitalMethods.map((method) => {
                  const selected = effectivePaymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id)}
                      style={
                        selected
                          ? {
                              borderColor: method.color,
                              boxShadow: `0 0 0 1px ${method.color}`,
                              backgroundColor: `${method.color}10`,
                            }
                          : undefined
                      }
                      className={`w-full p-3.5 rounded-xl border text-left flex items-start gap-3 transition ${
                        selected
                          ? ""
                          : "border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      <Smartphone
                        className="w-5 h-5 mt-0.5 shrink-0"
                        style={{ color: method.color }}
                      />
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-navy">
                          {method.name}
                        </div>
                        <div className="text-xs text-slate-600">
                          {method.account_type} • নম্বর কপি করে টাকা পাঠিয়ে TrxID দিন
                        </div>
                      </div>
                    </button>
                  );
                })}

                {codEnabled && (
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-start gap-3 transition ${
                      effectivePaymentMethod === "cod"
                        ? "border-navy bg-gold-pale ring-1 ring-navy"
                        : "border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    <Truck className="w-5 h-5 text-navy mt-0.5 shrink-0" />
                    <div>
                      <div className="font-bold text-sm">
                        ক্যাশ অন ডেলিভারি (Cash on Delivery)
                      </div>
                      <div className="text-xs text-slate-600">
                        বই হাতে পেয়ে ডেলিভারিম্যানকে টাকা পরিশোধ করুন
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {effectivePaymentMethod !== "cod" && selectedDigitalMethod && (
                <div
                  className="rounded-xl p-4 space-y-3 border"
                  style={{
                    backgroundColor: `${selectedDigitalMethod.color}0D`,
                    borderColor: `${selectedDigitalMethod.color}40`,
                  }}
                >
                  {selectedDigitalMethod.account_number && (
                    <div
                      className="flex items-center justify-between gap-2 bg-white rounded-lg p-3 border"
                      style={{
                        borderColor: `${selectedDigitalMethod.color}40`,
                      }}
                    >
                      <div className="min-w-0">
                        <span
                          className="text-[11px] font-bold uppercase block truncate"
                          style={{ color: selectedDigitalMethod.color }}
                        >
                          {selectedDigitalMethod.name} ({selectedDigitalMethod.account_type})
                        </span>
                        <span className="text-lg font-mono font-bold text-navy break-all">
                          {selectedDigitalMethod.account_number}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(selectedDigitalMethod.account_number, "bkash")
                        }
                        style={{ backgroundColor: selectedDigitalMethod.color }}
                        className="px-3 py-1.5 rounded-lg text-white text-xs font-semibold inline-flex items-center gap-1 hover:opacity-90 shrink-0"
                      >
                        {copiedBkash ? (
                          <>
                            <Check className="w-3.5 h-3.5" /> কপি হয়েছে
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" /> কপি
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {selectedDigitalMethod.instructions && (
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {selectedDigitalMethod.instructions}
                    </p>
                  )}

                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      আপনার প্রেরক নম্বর / অ্যাকাউন্ট নম্বর *
                    </label>
                    <input
                      type="tel"
                      required={effectivePaymentMethod !== "cod"}
                      value={bkashSenderNumber}
                      onChange={(e) => setBkashSenderNumber(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-cobalt"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">
                      ট্রানজ্যাকশন আইডি (TrxID) *
                    </label>
                    <input
                      type="text"
                      required={effectivePaymentMethod !== "cod"}
                      value={bkashTrxId}
                      onChange={(e) => setBkashTrxId(e.target.value)}
                      placeholder="যেমন: BKL89X2M1P / 72N9X4K2"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white uppercase font-mono focus:outline-none focus:ring-2 focus:ring-cobalt"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {error}
                  {duplicateOrderCode && (
                    <Link
                      href={`/track?code=${encodeURIComponent(duplicateOrderCode)}`}
                      className="ml-1 font-bold underline"
                    >
                      আগের অর্ডার ট্র্যাক করুন ({duplicateOrderCode})
                    </Link>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-gold hover:bg-gold-light disabled:opacity-60 text-gold-ink font-extrabold py-3.5 px-6 rounded-full shadow-lg active:scale-[0.98] transition flex items-center justify-center gap-2 text-base"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    অর্ডার প্রক্রিয়াকরণ হচ্ছে...
                  </>
                ) : (
                  <>অর্ডার নিশ্চিত করুন ({formatTaka(totalAmount)})</>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
