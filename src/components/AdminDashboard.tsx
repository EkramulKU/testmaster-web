"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  Trash2,
  Video,
} from "lucide-react";
import type {
  BookSettings,
  Order,
  OrderStatus,
  PaymentStatus,
  SamplePage,
  VideoItem,
} from "@/lib/types";
import {
  formatDateTime,
  formatTaka,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from "@/lib/utils";

interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  confirmedOrPacking: number;
  shippedOrders: number;
  deliveredOrders: number;
  bkashPendingVerify: number;
  totalRevenueNonCancelled: number;
  totalBooksSold: number;
}

type TabKey = "orders" | "settings" | "samples" | "videos";

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("orders");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [settings, setSettings] = useState<BookSettings | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [samples, setSamples] = useState<SamplePage[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);

  // Order filters & selected order modal
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [timelineNote, setTimelineNote] = useState("");
  const [saving, setSaving] = useState(false);

  // New sample & new video forms
  const [newSample, setNewSample] = useState({
    title: "",
    caption: "",
    image_url: "",
    sort_order: 10,
  });
  const [newVideo, setNewVideo] = useState({
    title: "",
    description: "",
    youtube_url: "",
    sort_order: 1,
  });

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/dashboard");
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      const data = await res.json();
      setStats(data.stats);
      setSettings(data.settings);
      setOrders(data.orders || []);
      setSamples(data.samples || []);
      setVideos(data.videos || []);
    } catch {
      showToast("তথ্য লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  async function saveOrderUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!editingOrder) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${editingOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_status: editingOrder.order_status,
          payment_status: editingOrder.payment_status,
          courier_name: editingOrder.courier_name,
          courier_tracking_no: editingOrder.courier_tracking_no,
          admin_note: editingOrder.admin_note,
          timeline_note: timelineNote,
        }),
      });
      if (res.ok) {
        showToast("অর্ডার সফলভাবে আপডেট হয়েছে।");
        setEditingOrder(null);
        setTimelineNote("");
        await loadData();
      } else {
        showToast("অর্ডার আপডেট ব্যর্থ হয়েছে।");
      }
    } finally {
      setSaving(false);
    }
  }

  async function deleteOrder(id: number) {
    if (!confirm("আপনি কি নিশ্চিতভাবে এই অর্ডারটি মুছতে চান?")) return;
    const res = await fetch(`/api/admin/orders/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("অর্ডার মুছে ফেলা হয়েছে।");
      await loadData();
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        showToast("বই ও পেমেন্ট সেটিংস সংরক্ষিত হয়েছে।");
        await loadData();
      } else {
        showToast("সেটিংস সংরক্ষণ করা যায়নি।");
      }
    } finally {
      setSaving(false);
    }
  }

  async function addSample(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/samples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSample),
      });
      if (res.ok) {
        setNewSample({ title: "", caption: "", image_url: "", sort_order: samples.length + 1 });
        showToast("নতুন নমুনা পৃষ্ঠা যুক্ত হয়েছে।");
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleSample(sample: SamplePage) {
    await fetch(`/api/admin/samples/${sample.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !sample.is_active }),
    });
    await loadData();
  }

  async function deleteSample(id: number) {
    if (!confirm("এই নমুনা পৃষ্ঠাটি মুছতে চান?")) return;
    await fetch(`/api/admin/samples/${id}`, { method: "DELETE" });
    showToast("নমুনা পৃষ্ঠা মুছে ফেলা হয়েছে।");
    await loadData();
  }

  async function addVideo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newVideo),
      });
      if (res.ok) {
        setNewVideo({ title: "", description: "", youtube_url: "", sort_order: videos.length + 1 });
        showToast("নতুন ভিডিও যুক্ত হয়েছে।");
        await loadData();
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleVideo(video: VideoItem) {
    await fetch(`/api/admin/videos/${video.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !video.is_active }),
    });
    await loadData();
  }

  async function deleteVideo(id: number) {
    if (!confirm("এই ভিডিওটি মুছতে চান?")) return;
    await fetch(`/api/admin/videos/${id}`, { method: "DELETE" });
    showToast("ভিডিও মুছে ফেলা হয়েছে।");
    await loadData();
  }

  const filteredOrders = orders.filter((o) => {
    const matchesStatus =
      statusFilter === "all" || o.order_status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.tracking_code.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.phone.toLowerCase().includes(q) ||
      o.bkash_trx_id.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (loading && !settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cream">
        <Loader2 className="w-8 h-8 animate-spin text-navy" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Top Admin Header */}
      <header className="bg-navy text-white border-b border-gold/30 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gold/20 border border-gold flex items-center justify-center text-gold-light">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-sm sm:text-base leading-tight">
                Test Master — অ্যাডমিন প্যানেল
              </h1>
              <p className="text-[11px] text-gold-light">
                Neon PostgreSQL লাইভ কন্ট্রোল
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={loadData}
              className="p-2 rounded-lg bg-navy-light hover:bg-gold hover:text-navy-dark transition"
              title="রিফ্রেশ করুন"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href="/"
              target="_blank"
              className="text-xs bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg inline-flex items-center gap-1.5"
            >
              সাইট দেখুন <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs bg-burgundy hover:bg-burgundy-dark px-3 py-2 rounded-lg inline-flex items-center gap-1.5 font-semibold"
            >
              <LogOut className="w-3.5 h-3.5" /> লগআউট
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-navy text-white border border-gold px-4 py-3 rounded-xl shadow-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {toast}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* KPI Cards */}
        {stats && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
              <p className="text-xs text-slate-500">মোট অর্ডার / বই বিক্রি</p>
              <p className="text-2xl font-bold text-navy mt-1">
                {stats.totalOrders} টি{" "}
                <span className="text-sm font-normal text-slate-500">
                  ({stats.totalBooksSold} কপি)
                </span>
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-amber-200 shadow-sm">
              <p className="text-xs text-amber-700">পেন্ডিং অর্ডার / বিকাশ যাচাই</p>
              <p className="text-2xl font-bold text-amber-700 mt-1">
                {stats.pendingOrders} পেন্ডিং{" "}
                <span className="text-sm font-normal">
                  ({stats.bkashPendingVerify} বিকাশ)
                </span>
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-emerald-200 shadow-sm">
              <p className="text-xs text-emerald-700">ডেলিভারি সম্পন্ন</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">
                {stats.deliveredOrders} টি
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 border border-gold/40 shadow-sm">
              <p className="text-xs text-slate-500">মোট বিক্রয় (বাতিল ব্যতীত)</p>
              <p className="text-2xl font-bold text-burgundy mt-1">
                {formatTaka(stats.totalRevenueNonCancelled)}
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-300 pb-3">
          {(
            [
              { key: "orders", label: "অর্ডারসমূহ", icon: Package },
              { key: "settings", label: "বই ও বিকাশ সেটিংস", icon: Settings },
              { key: "samples", label: "নমুনা পৃষ্ঠা", icon: ImageIcon },
              { key: "videos", label: "ভিডিও গ্যালারি", icon: Video },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition ${
                tab === key
                  ? "bg-navy text-gold-light shadow"
                  : "bg-white text-navy border border-slate-200 hover:bg-cream"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: ORDERS */}
        {tab === "orders" && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ট্র্যাকিং কোড, নাম, ফোন বা TrxID খুঁজুন..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                <option value="all">সকল অবস্থা ({orders.length})</option>
                <option value="pending">পেন্ডিং</option>
                <option value="confirmed">কনফার্মড</option>
                <option value="packed">প্যাকেজিং সম্পন্ন</option>
                <option value="shipped">কুরিয়ারে পাঠানো হয়েছে</option>
                <option value="delivered">ডেলিভারি সম্পন্ন</option>
                <option value="cancelled">বাতিল</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">কোড ও তারিখ</th>
                    <th className="p-3.5">গ্রাহক ও ঠিকানা</th>
                    <th className="p-3.5">পরিমাণ ও মূল্য</th>
                    <th className="p-3.5">পেমেন্ট তথ্য</th>
                    <th className="p-3.5">অর্ডার অবস্থা</th>
                    <th className="p-3.5 text-right">ব্যবস্থা</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-slate-500"
                      >
                        কোনো অর্ডার পাওয়া যায়নি।
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-cream/40">
                        <td className="p-3.5 align-top">
                          <div className="font-mono font-bold text-navy">
                            {order.tracking_code}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {formatDateTime(order.created_at)}
                          </div>
                        </td>
                        <td className="p-3.5 align-top">
                          <div className="font-bold text-navy">
                            {order.customer_name}
                          </div>
                          <div className="text-xs font-mono text-slate-700">
                            {order.phone}
                          </div>
                          <div className="text-xs text-slate-500 max-w-xs mt-0.5">
                            {order.district} — {order.address}
                          </div>
                        </td>
                        <td className="p-3.5 align-top">
                          <div className="font-bold text-burgundy">
                            {formatTaka(order.total_amount)}
                          </div>
                          <div className="text-xs text-slate-600">
                            {order.quantity} কপি (ডেলিভারি{" "}
                            {formatTaka(order.delivery_charge)})
                          </div>
                        </td>
                        <td className="p-3.5 align-top space-y-1">
                          <div className="text-xs font-bold">
                            {order.payment_method === "bkash"
                              ? "বিকাশ সেন্ড মানি"
                              : "ক্যাশ অন ডেলিভারি"}
                          </div>
                          {order.payment_method === "bkash" && (
                            <div className="text-xs font-mono bg-pink-50 border border-pink-200 rounded px-2 py-1 text-pink-900">
                              <div>নম্বর: {order.bkash_sender_number}</div>
                              <div>TrxID: {order.bkash_trx_id}</div>
                            </div>
                          )}
                          <span
                            className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                              PAYMENT_STATUS_META[order.payment_status].color
                            }`}
                          >
                            {PAYMENT_STATUS_META[order.payment_status].label}
                          </span>
                        </td>
                        <td className="p-3.5 align-top">
                          <span
                            className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full border ${
                              ORDER_STATUS_META[order.order_status].color
                            }`}
                          >
                            {ORDER_STATUS_META[order.order_status].label}
                          </span>
                          {order.courier_name && (
                            <div className="text-[11px] text-slate-600 mt-1">
                              {order.courier_name}: {order.courier_tracking_no}
                            </div>
                          )}
                        </td>
                        <td className="p-3.5 align-top text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingOrder({ ...order });
                              setTimelineNote("");
                            }}
                            className="px-3 py-1.5 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-navy-light"
                          >
                            আপডেট
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteOrder(order.id)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                            title="মুছুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: BOOK & PAYMENT SETTINGS */}
        {tab === "settings" && settings && (
          <form
            onSubmit={saveSettings}
            className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  বইয়ের শিরোনাম
                </label>
                <input
                  type="text"
                  value={settings.title}
                  onChange={(e) =>
                    setSettings({ ...settings, title: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  প্রকাশনীর নাম
                </label>
                <input
                  type="text"
                  value={settings.publisher_name}
                  onChange={(e) =>
                    setSettings({ ...settings, publisher_name: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  সাবটাইটেল
                </label>
                <input
                  type="text"
                  value={settings.subtitle}
                  onChange={(e) =>
                    setSettings({ ...settings, subtitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  হিরো ব্যাজ (যেমন: ১ম সংস্করণ • ৫৭৬ পৃষ্ঠা)
                </label>
                <input
                  type="text"
                  value={settings.hero_badge}
                  onChange={(e) =>
                    setSettings({ ...settings, hero_badge: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  স্টক অবস্থা
                </label>
                <select
                  value={settings.stock_status}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      stock_status: e.target.value as BookSettings["stock_status"],
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="in_stock">স্টকে আছে (In Stock)</option>
                  <option value="pre_order">প্রি-অর্ডার (Pre-Order)</option>
                  <option value="out_of_stock">স্টক আউট (Out of Stock)</option>
                </select>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="font-bold text-navy mb-3">মূল্য ও ডেলিভারি চার্জ</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    মুদ্রিত মূল্য (৳)
                  </label>
                  <input
                    type="number"
                    value={settings.regular_price}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        regular_price: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    বিক্রয়/ডিসকাউন্ট মূল্য (৳)
                  </label>
                  <input
                    type="number"
                    value={settings.sale_price}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        sale_price: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    ঢাকার ভেতরে ডেলিভারি (৳)
                  </label>
                  <input
                    type="number"
                    value={settings.delivery_inside_dhaka}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        delivery_inside_dhaka: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    ঢাকার বাইরে ডেলিভারি (৳)
                  </label>
                  <input
                    type="number"
                    value={settings.delivery_outside_dhaka}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        delivery_outside_dhaka: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 bg-pink-50/50 -mx-6 px-6 py-5">
              <h3 className="font-bold text-[#E2136E] mb-3">
                বিকাশ পেমেন্ট সেটিংস
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    বিকাশ নম্বর
                  </label>
                  <input
                    type="text"
                    value={settings.bkash_number}
                    onChange={(e) =>
                      setSettings({ ...settings, bkash_number: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-pink-300 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    অ্যাকাউন্টের ধরন
                  </label>
                  <input
                    type="text"
                    value={settings.bkash_account_type}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        bkash_account_type: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-pink-300 text-sm"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    বিকাশ পেমেন্ট নির্দেশনা
                  </label>
                  <textarea
                    rows={2}
                    value={settings.bkash_instructions}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        bkash_instructions: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-pink-300 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  কভার ছবির লিংক (URL বা /samples/cover-title.jpg)
                </label>
                <input
                  type="text"
                  value={settings.cover_image_url}
                  onChange={(e) =>
                    setSettings({ ...settings, cover_image_url: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  প্রকাশনীর ঠিকানা
                </label>
                <input
                  type="text"
                  value={settings.publisher_address}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      publisher_address: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  প্রধান ফোন নম্বর
                </label>
                <input
                  type="text"
                  value={settings.phone_primary}
                  onChange={(e) =>
                    setSettings({ ...settings, phone_primary: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  বিকল্প ফোন নম্বর
                </label>
                <input
                  type="text"
                  value={settings.phone_secondary}
                  onChange={(e) =>
                    setSettings({ ...settings, phone_secondary: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ফেসবুক পেজ লিংক
                </label>
                <input
                  type="text"
                  value={settings.facebook_page_url}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      facebook_page_url: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  ফেসবুক গ্রুপ লিংক
                </label>
                <input
                  type="text"
                  value={settings.facebook_group_url}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      facebook_group_url: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  টেলিগ্রাম গ্রুপ লিংক
                </label>
                <input
                  type="text"
                  value={settings.telegram_url}
                  onChange={(e) =>
                    setSettings({ ...settings, telegram_url: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  বইয়ের বিস্তারিত বিবরণ
                </label>
                <textarea
                  rows={4}
                  value={settings.description}
                  onChange={(e) =>
                    setSettings({ ...settings, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="bg-navy hover:bg-navy-light text-white font-bold px-6 py-3 rounded-xl inline-flex items-center gap-2 transition"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4 text-gold-light" />
              )}
              সব পরিবর্তন সংরক্ষণ করুন
            </button>
          </form>
        )}

        {/* TAB 3: SAMPLE PAGES */}
        {tab === "samples" && (
          <div className="space-y-6">
            <form
              onSubmit={addSample}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <h3 className="font-bold text-navy flex items-center gap-2">
                <Plus className="w-4 h-4 text-burgundy" /> নতুন নমুনা পৃষ্ঠা যোগ করুন
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={newSample.title}
                  onChange={(e) =>
                    setNewSample({ ...newSample, title: e.target.value })
                  }
                  placeholder="পৃষ্ঠার শিরোনাম (যেমন: পার্ট ২ নমুনা পৃষ্ঠা)"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  required
                  value={newSample.image_url}
                  onChange={(e) =>
                    setNewSample({ ...newSample, image_url: e.target.value })
                  }
                  placeholder="ছবির লিংক (https://... অথবা /samples/...)"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={newSample.caption}
                  onChange={(e) =>
                    setNewSample({ ...newSample, caption: e.target.value })
                  }
                  placeholder="সংক্ষিপ্ত ক্যাপশন"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  value={newSample.sort_order}
                  onChange={(e) =>
                    setNewSample({
                      ...newSample,
                      sort_order: Number(e.target.value),
                    })
                  }
                  placeholder="ক্রম নম্বর"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="bg-gold hover:bg-gold-light text-navy-dark font-bold px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> যুক্ত করুন
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {samples.map((s) => (
                <div
                  key={s.id}
                  className={`bg-white rounded-xl border p-4 flex gap-3 items-start ${
                    s.is_active ? "border-slate-200" : "border-slate-300 opacity-60"
                  }`}
                >
                  <img
                    src={s.image_url}
                    alt={s.title}
                    className="w-16 h-20 object-cover rounded border border-slate-200 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-navy truncate">
                      {s.title}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                      {s.caption}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSample(s)}
                        className="text-xs px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 inline-flex items-center gap-1"
                      >
                        {s.is_active ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-600" /> দৃশ্যমান
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-slate-500" /> লুকানো
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSample(s.id)}
                        className="text-xs px-2 py-1 rounded text-red-600 hover:bg-red-50"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: VIDEOS */}
        {tab === "videos" && (
          <div className="space-y-6">
            <form
              onSubmit={addVideo}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <h3 className="font-bold text-navy flex items-center gap-2">
                <Plus className="w-4 h-4 text-burgundy" /> নতুন ইউটিউব ভিডিও যোগ করুন
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={newVideo.title}
                  onChange={(e) =>
                    setNewVideo({ ...newVideo, title: e.target.value })
                  }
                  placeholder="ভিডিওর শিরোনাম (যেমন: বইটির বিস্তারিত রিভিউ)"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="url"
                  required
                  value={newVideo.youtube_url}
                  onChange={(e) =>
                    setNewVideo({ ...newVideo, youtube_url: e.target.value })
                  }
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  value={newVideo.description}
                  onChange={(e) =>
                    setNewVideo({ ...newVideo, description: e.target.value })
                  }
                  placeholder="সংক্ষিপ্ত বিবরণ"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm md:col-span-2"
                />
              </div>
              <button
                type="submit"
                disabled={saving}
                className="bg-gold hover:bg-gold-light text-navy-dark font-bold px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> ভিডিও যুক্ত করুন
              </button>
            </form>

            <div className="space-y-3">
              {videos.length === 0 ? (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                  এখনো কোনো ভিডিও যুক্ত করা হয়নি।
                </div>
              ) : (
                videos.map((v) => (
                  <div
                    key={v.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <h4 className="font-bold text-navy">{v.title}</h4>
                      <p className="text-xs text-slate-500">{v.youtube_url}</p>
                      {v.description && (
                        <p className="text-xs text-slate-600 mt-1">
                          {v.description}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleVideo(v)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-semibold"
                      >
                        {v.is_active ? "দৃশ্যমান" : "লুকানো"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteVideo(v.id)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 font-semibold"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* ORDER EDIT MODAL */}
      {editingOrder && (
        <div
          className="fixed inset-0 z-50 bg-navy-dark/70 flex items-center justify-center p-4"
          onClick={() => setEditingOrder(null)}
        >
          <form
            onSubmit={saveOrderUpdate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-lg text-navy">
                  অর্ডার আপডেট — {editingOrder.tracking_code}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingOrder.customer_name} • {editingOrder.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="text-slate-400 hover:text-navy text-xl font-bold"
              >
                ×
              </button>
            </div>

            {editingOrder.payment_method === "bkash" && (
              <div className="bg-pink-50 border border-pink-200 rounded-xl p-3 text-xs font-mono text-pink-900">
                <div>
                  <strong>বিকাশ প্রেরক:</strong>{" "}
                  {editingOrder.bkash_sender_number}
                </div>
                <div>
                  <strong>TrxID:</strong> {editingOrder.bkash_trx_id}
                </div>
                <div>
                  <strong>মোট টাকা:</strong>{" "}
                  {formatTaka(editingOrder.total_amount)}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  অর্ডারের অবস্থা
                </label>
                <select
                  value={editingOrder.order_status}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      order_status: e.target.value as OrderStatus,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="pending">অর্ডার পেন্ডিং</option>
                  <option value="confirmed">অর্ডার কনফার্মড</option>
                  <option value="packed">প্যাকেজিং সম্পন্ন</option>
                  <option value="shipped">কুরিয়ারে পাঠানো হয়েছে</option>
                  <option value="delivered">ডেলিভারি সম্পন্ন</option>
                  <option value="cancelled">অর্ডার বাতিল</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  পেমেন্ট অবস্থা
                </label>
                <select
                  value={editingOrder.payment_status}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      payment_status: e.target.value as PaymentStatus,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="unpaid">অপরিশোধিত (COD)</option>
                  <option value="pending_verification">
                    বিকাশ যাচাইকরণ অপেক্ষমাণ
                  </option>
                  <option value="verified">পেমেন্ট যাচাইকৃত</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  কুরিয়ার সার্ভিসের নাম
                </label>
                <input
                  type="text"
                  value={editingOrder.courier_name}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      courier_name: e.target.value,
                    })
                  }
                  placeholder="যেমন: Steadfast / Sundarban / Pathao"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  কুরিয়ার ট্র্যাকিং / কনসাইনমেন্ট নং
                </label>
                <input
                  type="text"
                  value={editingOrder.courier_tracking_no}
                  onChange={(e) =>
                    setEditingOrder({
                      ...editingOrder,
                      courier_tracking_no: e.target.value,
                    })
                  }
                  placeholder="যেমন: SF-984321"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                গ্রাহকের জন্য স্থায়ী বার্তা (ট্র্যাকিং পেজে দেখাবে)
              </label>
              <input
                type="text"
                value={editingOrder.admin_note}
                onChange={(e) =>
                  setEditingOrder({
                    ...editingOrder,
                    admin_note: e.target.value,
                  })
                }
                placeholder="যেমন: আপনার বইটি আজ বিকালে কুরিয়ারে দেওয়া হয়েছে।"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                টাইমলাইন আপডেট নোট (ঐচ্ছিক)
              </label>
              <input
                type="text"
                value={timelineNote}
                onChange={(e) => setTimelineNote(e.target.value)}
                placeholder="খালি রাখলে স্বয়ংক্রিয়ভাবে স্ট্যাটাস পরিবর্তনের নোট যোগ হবে"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light inline-flex items-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                সংরক্ষণ করুন
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
