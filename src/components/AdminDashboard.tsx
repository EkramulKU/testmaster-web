"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  ExternalLink,
  FileText,
  KeyRound,
  Loader2,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import type {
  BookSettings,
  Order,
  OrderStatus,
  PaymentMethodOption,
  PaymentStatus,
  AdminActivity,
  AdminActor,
  PublicationPerson,
  SamplePdf,
  SubadminAccount,
  VideoItem,
} from "@/lib/types";
import {
  formatDateTime,
  formatTaka,
  getPaymentMethodDisplayLabel,
  normalizePaymentMethods,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from "@/lib/utils";
import { convertPdfFileToWebpPagesInBrowser } from "@/lib/watermark-canvas";
import RichTextEditor from "@/components/RichTextEditor";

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

type TabKey =
  | "orders"
  | "settings"
  | "samples"
  | "people"
  | "videos"
  | "subadmins"
  | "activity";

const ACTIVITY_ACTION_LABELS: Record<string, { label: string; color: string }> = {
  order_updated: { label: "অর্ডার আপডেট", color: "bg-blue-50 text-blue-700 border-blue-200" },
  login: { label: "লগইন", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  create: { label: "নতুন তৈরি", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  created: { label: "নতুন তৈরি", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  permissions_updated: { label: "অনুমতি পরিবর্তন", color: "bg-amber-50 text-amber-800 border-amber-200" },
  password_reset: { label: "পাসওয়ার্ড রিসেট", color: "bg-amber-50 text-amber-800 border-amber-200" },
  password_changed: { label: "পাসওয়ার্ড পরিবর্তন", color: "bg-amber-50 text-amber-800 border-amber-200" },
  deactivated: { label: "নিষ্ক্রিয় করা হয়েছে", color: "bg-red-50 text-red-700 border-red-200" },
  reactivated: { label: "পুনরায় সক্রিয়", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  deleted: { label: "মুছে ফেলা হয়েছে", color: "bg-red-50 text-red-700 border-red-200" },
};

const ACTIVITY_FIELD_LABELS: Record<string, string> = {
  order_status: "অর্ডারের অবস্থা",
  payment_status: "পেমেন্ট অবস্থা",
  courier_name: "কুরিয়ার",
  courier_tracking_no: "ট্র্যাকিং নম্বর",
  admin_note: "অ্যাডমিন নোট",
  timeline_note: "টাইমলাইন নোট",
  username: "ইউজারনেম",
  role: "পদবি",
  can_add_videos: "ভিডিও যোগ করার অনুমতি",
  can_add_samples: "নমুনা PDF যোগ করার অনুমতি",
  title: "শিরোনাম",
  tracking_code: "অর্ডার কোড",
};

function formatActivityValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "হ্যাঁ" : "না";
  if (key === "order_status" && typeof value === "string") {
    return ORDER_STATUS_META[value as OrderStatus]?.label || value;
  }
  if (key === "payment_status" && typeof value === "string") {
    return PAYMENT_STATUS_META[value as PaymentStatus]?.label || value;
  }
  if (key === "role") {
    return value === "superadmin" ? "প্রধান অ্যাডমিন" : "সাব-অ্যাডমিন";
  }
  return String(value);
}

function renderActivityDetails(event: AdminActivity) {
  const details = event.details || {};
  const before =
    typeof details.before === "object" && details.before !== null
      ? (details.before as Record<string, unknown>)
      : null;
  const after =
    typeof details.after === "object" && details.after !== null
      ? (details.after as Record<string, unknown>)
      : null;
  const trackingCode =
    typeof details.tracking_code === "string" ? details.tracking_code : "";

  // Order update diff view (human-readable!)
  if (before && after) {
    const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
    const changes = keys.filter((key) => {
      const b = before[key] ?? "";
      const a = after[key] ?? "";
      return key !== "timeline_note" && String(b) !== String(a);
    });
    const timelineNote =
      typeof after.timeline_note === "string" ? after.timeline_note.trim() : "";

    return (
      <div className="mt-3 space-y-2">
        {trackingCode && (
          <p className="text-xs font-semibold text-slate-600">
            অর্ডার কোড:{" "}
            <span className="font-mono font-bold text-navy">{trackingCode}</span>
          </p>
        )}
        {changes.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {changes.map((key) => (
              <div
                key={key}
                className="rounded-lg border border-slate-200 bg-cream/60 px-3 py-2 text-xs"
              >
                <p className="font-semibold text-slate-600">
                  {ACTIVITY_FIELD_LABELS[key] || key}
                </p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-navy">
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-600 line-through">
                    {formatActivityValue(key, before[key])}
                  </span>
                  <span className="text-gold font-bold">→</span>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800">
                    {formatActivityValue(key, after[key])}
                  </span>
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">কোনো তথ্য পরিবর্তিত হয়নি।</p>
        )}
        {timelineNote && (
          <p className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
            <span className="font-semibold">নোট:</span> {timelineNote}
          </p>
        )}
      </div>
    );
  }

  // Simple key-value cards for other actions
  const entries = Object.entries(details).filter(
    ([, val]) => val !== null && val !== undefined && val !== ""
  );
  if (entries.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {entries.map(([key, val]) => (
        <span
          key={key}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
        >
          <span className="font-semibold text-slate-500">
            {ACTIVITY_FIELD_LABELS[key] || key}:
          </span>
          <span className="font-bold text-navy">
            {formatActivityValue(key, val)}
          </span>
        </span>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("orders");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState("");

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [actor, setActor] = useState<AdminActor | null>(null);
  const [settings, setSettings] = useState<BookSettings | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [orderPage, setOrderPage] = useState(1);
  const [samples, setSamples] = useState<SamplePdf[]>([]);
  const [people, setPeople] = useState<PublicationPerson[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [subadmins, setSubadmins] = useState<SubadminAccount[]>([]);
  const [activity, setActivity] = useState<AdminActivity[]>([]);
  const [activityPage, setActivityPage] = useState(1);
  const [activityTotal, setActivityTotal] = useState(0);
  const [newSubadmin, setNewSubadmin] = useState({
    username: "",
    password: "",
    role: "subadmin" as "subadmin" | "superadmin",
    can_add_videos: false,
    can_add_samples: false,
  });
  const [resetTarget, setResetTarget] = useState<SubadminAccount | null>(null);
  const [resetPassword, setResetPassword] = useState("");
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwordDraft, setPasswordDraft] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });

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
    sort_order: 1,
  });
  const [sampleFile, setSampleFile] = useState<File | null>(null);
  const [sampleConvertStatus, setSampleConvertStatus] = useState("");
  const [newPerson, setNewPerson] = useState({
    person_type: "author" as PublicationPerson["person_type"],
    full_name: "",
    role: "",
    bio: "",
    image_url: "",
    sort_order: 1,
  });
  const [newPersonImage, setNewPersonImage] = useState<File | null>(null);
  const [editingPerson, setEditingPerson] =
    useState<PublicationPerson | null>(null);
  const [personEditDraft, setPersonEditDraft] = useState({
    person_type: "author" as PublicationPerson["person_type"],
    full_name: "",
    role: "",
    bio: "",
    image_url: "",
    sort_order: 0,
  });
  const [personEditImage, setPersonEditImage] = useState<File | null>(null);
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
      const params = new URLSearchParams({
        page: String(orderPage),
        search,
        status: statusFilter,
      });
      const res = await fetch(`/api/admin/dashboard?${params.toString()}`);
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) throw new Error("Dashboard request failed.");
      const data = await res.json();
      setActor(data.actor);
      setStats(data.stats);
      setSettings(data.settings);
      setOrders(data.orders || []);
      setOrdersTotal(Number(data.ordersTotal || 0));
      setSamples(data.samples || []);
      setPeople(data.people || []);
      setVideos(data.videos || []);
    } catch {
      showToast("তথ্য লোড করতে সমস্যা হয়েছে।");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 250);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, statusFilter, orderPage]);

  useEffect(() => {
    if (actor?.role !== "superadmin") return;
    if (tab === "subadmins") {
      void fetch("/api/admin/subadmins")
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "লোড করা যায়নি");
          setSubadmins(data.users || []);
        })
        .catch(() => showToast("সাব-অ্যাডমিন তালিকা লোড করা যায়নি।"));
    }
    if (tab === "activity") {
      void fetch(`/api/admin/activity?page=${activityPage}`)
        .then(async (res) => {
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "লোড করা যায়নি");
          setActivity(data.events || []);
          setActivityTotal(Number(data.total || 0));
        })
        .catch(() => showToast("অ্যাক্টিভিটি লগ লোড করা যায়নি।"));
    }
  }, [actor?.role, tab, activityPage]);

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

  async function deleteOrder(id: string) {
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

  async function addSample(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!sampleFile) {
      showToast("একটি PDF ফাইল নির্বাচন করুন।");
      return;
    }
    setSaving(true);
    setSampleConvertStatus("PDF যাচাই ও সংরক্ষণ হচ্ছে...");
    try {
      const form = e.currentTarget;
      const formData = new FormData();
      formData.set("title", newSample.title);
      formData.set("caption", newSample.caption);
      formData.set("sort_order", String(newSample.sort_order));
      formData.set("file", sampleFile);
      const res = await fetch("/api/admin/samples", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        const created = await res.json();
        const sampleId = Number(created?.sample?.id);
        if (sampleId > 0) {
          setSampleConvertStatus("পৃষ্ঠাগুলো ফাস্ট WebP ইমেজে রূপান্তর হচ্ছে...");
          const webpPages = await convertPdfFileToWebpPagesInBrowser(
            sampleFile,
            (done, total) => {
              setSampleConvertStatus(
                `পৃষ্ঠা WebP-তে রূপান্তর হচ্ছে (${done} / ${total})...`
              );
            }
          );

          const batchSize = 6;
          for (let start = 0; start < webpPages.length; start += batchSize) {
            const slice = webpPages.slice(start, start + batchSize);
            const isFinal = start + batchSize >= webpPages.length;
            setSampleConvertStatus(
              `WebP পৃষ্ঠা আপলোড হচ্ছে (${Math.min(
                start + slice.length,
                webpPages.length
              )} / ${webpPages.length})...`
            );
            const batchForm = new FormData();
            batchForm.set("count", String(slice.length));
            batchForm.set("final", isFinal ? "1" : "0");
            slice.forEach((pg, idx) => {
              batchForm.set(`page_index_${idx}`, String(pg.page_index));
              batchForm.set(`width_${idx}`, String(pg.width));
              batchForm.set(`height_${idx}`, String(pg.height));
              batchForm.set(
                `file_${idx}`,
                pg.blob,
                `page-${pg.page_index}.webp`
              );
            });
            const pageRes = await fetch(`/api/admin/samples/${sampleId}/pages`, {
              method: "POST",
              body: batchForm,
            });
            if (!pageRes.ok) {
              throw new Error("WebP page upload failed");
            }
          }
        }

        form.reset();
        setNewSample({ title: "", caption: "", sort_order: samples.length + 1 });
        setSampleFile(null);
        showToast("নতুন নমুনা PDF ও ফাস্ট WebP প্রিভিউ যুক্ত হয়েছে।");
        await loadData();
      } else {
        const data = await res.json();
        showToast(data.error || "PDF যোগ করা যায়নি।");
      }
    } catch {
      showToast("PDF বা WebP প্রিভিউ সংরক্ষণে সমস্যা হয়েছে।");
    } finally {
      setSampleConvertStatus("");
      setSaving(false);
    }
  }

  async function toggleSample(sample: SamplePdf) {
    const res = await fetch(`/api/admin/samples/${sample.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !sample.is_active }),
    });
    if (!res.ok) {
      showToast("PDF-এর অবস্থা আপডেট করা যায়নি।");
      return;
    }
    await loadData();
  }

  async function deleteSample(id: number) {
    if (!confirm("এই নমুনা পৃষ্ঠাটি মুছতে চান?")) return;
    const res = await fetch(`/api/admin/samples/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("নমুনা PDF মুছতে সমস্যা হয়েছে।");
      return;
    }
    showToast("নমুনা পৃষ্ঠা মুছে ফেলা হয়েছে।");
    await loadData();
  }

  async function addPerson(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const form = e.currentTarget;
      const formData = new FormData();
      Object.entries(newPerson).forEach(([key, value]) => {
        formData.set(key, String(value));
      });
      if (newPersonImage) formData.set("image_file", newPersonImage);
      const res = await fetch("/api/admin/people", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "পরিচিতি যোগ করা যায়নি।");
        return;
      }
      form.reset();
      setNewPerson({
        person_type: "author",
        full_name: "",
        role: "",
        bio: "",
        image_url: "",
        sort_order: people.length + 1,
      });
      setNewPersonImage(null);
      showToast("নতুন পরিচিতি যোগ হয়েছে।");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function togglePerson(person: PublicationPerson) {
    const res = await fetch(`/api/admin/people/${person.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !person.is_active }),
    });
    if (!res.ok) {
      showToast("পরিচিতির অবস্থা আপডেট করা যায়নি।");
      return;
    }

    await loadData();
  }

  function startEditingPerson(person: PublicationPerson) {
    setEditingPerson(person);
    setPersonEditDraft({
      person_type: person.person_type,
      full_name: person.full_name,
      role: person.role,
      bio: person.bio,
      image_url: person.image_url,
      sort_order: person.sort_order,
    });
    setPersonEditImage(null);
  }

  async function savePersonEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editingPerson) return;
    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(personEditDraft).forEach(([key, value]) => {
        formData.set(key, String(value));
      });
      if (personEditImage) formData.set("image_file", personEditImage);
      const res = await fetch(`/api/admin/people/${editingPerson.id}`, {
        method: "PATCH",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "পরিচিতি আপডেট করা যায়নি।");
        return;
      }
      setEditingPerson(null);
      setPersonEditImage(null);
      showToast("পরিচিতির তথ্য আপডেট হয়েছে।");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function deletePerson(id: number) {
    if (!confirm("এই পরিচিতিটি মুছতে চান?")) return;
    const res = await fetch(`/api/admin/people/${id}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("পরিচিতি মুছতে সমস্যা হয়েছে।");
      return;
    }
    showToast("পরিচিতি মুছে ফেলা হয়েছে।");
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

  async function deleteVideo(id: string) {
    if (!confirm("এই ভিডিওটি মুছতে চান?")) return;
    await fetch(`/api/admin/videos/${id}`, { method: "DELETE" });
    showToast("ভিডিও মুছে ফেলা হয়েছে।");
    await loadData();
  }

  async function createSubadmin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/subadmins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSubadmin),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "সাব-অ্যাডমিন তৈরি করা যায়নি।");
        return;
      }
      setNewSubadmin({
        username: "",
        password: "",
        role: "subadmin",
        can_add_videos: false,
        can_add_samples: false,
      });
      showToast(
        newSubadmin.role === "superadmin"
          ? "নতুন প্রধান অ্যাডমিন তৈরি হয়েছে।"
          : "সাব-অ্যাডমিন তৈরি হয়েছে।"
      );
      const response = await fetch("/api/admin/subadmins");
      const refreshed = await response.json();
      if (response.ok) setSubadmins(refreshed.users || []);
    } finally {
      setSaving(false);
    }
  }

  async function updateSubadmin(user: SubadminAccount, patch: Partial<SubadminAccount>) {
    const res = await fetch(`/api/admin/subadmins/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: patch.role ?? user.role,
        can_add_videos: patch.can_add_videos ?? user.can_add_videos,
        can_add_samples: patch.can_add_samples ?? user.can_add_samples,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "অনুমতি আপডেট করা যায়নি।");
      return;
    }
    setSubadmins((current) =>
      current.map((item) => (item.id === user.id ? data.user : item))
    );
    showToast("অনুমতি আপডেট হয়েছে।");
  }

  async function handleResetUserPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!resetTarget) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/subadmins/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_password: resetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "পাসওয়ার্ড রিসেট করা যায়নি।");
        return;
      }
      setResetTarget(null);
      setResetPassword("");
      showToast(`${data.user.username}-এর পাসওয়ার্ড রিসেট হয়েছে।`);
    } finally {
      setSaving(false);
    }
  }

  async function reactivateAccount(user: SubadminAccount) {
    const res = await fetch(`/api/admin/subadmins/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: true }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "অ্যাকাউন্ট সক্রিয় করা যায়নি।");
      return;
    }
    setSubadmins((current) =>
      current.map((item) => (item.id === user.id ? data.user : item))
    );
    showToast(`${user.username} পুনরায় সক্রিয় হয়েছে।`);
  }

  async function handleChangeOwnPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (passwordDraft.new_password !== passwordDraft.confirm_password) {
      showToast("নতুন পাসওয়ার্ড দুটি মিলছে না।");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current_password: passwordDraft.current_password,
          new_password: passwordDraft.new_password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "পাসওয়ার্ড পরিবর্তন করা যায়নি।");
        return;
      }
      setShowChangePassword(false);
      setPasswordDraft({
        current_password: "",
        new_password: "",
        confirm_password: "",
      });
      showToast("আপনার পাসওয়ার্ড সফলভাবে পরিবর্তিত হয়েছে।");
    } finally {
      setSaving(false);
    }
  }

  async function deactivateSubadmin(user: SubadminAccount) {
    if (!confirm(`${user.username} অ্যাকাউন্টটি নিষ্ক্রিয় করবেন?`)) return;
    const res = await fetch(`/api/admin/subadmins/${user.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "অ্যাকাউন্ট নিষ্ক্রিয় করা যায়নি।");
      return;
    }
    setSubadmins((current) =>
      current.map((item) =>
        item.id === user.id ? { ...item, is_active: false } : item
      )
    );
    showToast("সাব-অ্যাডমিন অ্যাকাউন্ট নিষ্ক্রিয় হয়েছে।");
  }

  async function deleteAccountPermanently(user: SubadminAccount) {
    if (
      !confirm(
        `সতর্কতা: "${user.username}" অ্যাকাউন্টটি স্থায়ীভাবে মুছে ফেলা হবে। আপনি কি নিশ্চিত?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/subadmins/${user.id}?permanent=true`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "অ্যাকাউন্ট মুছে ফেলা যায়নি।");
      return;
    }
    setSubadmins((current) => current.filter((item) => item.id !== user.id));
    showToast(`${user.username} স্থায়ীভাবে মুছে ফেলা হয়েছে।`);
  }

  const filteredOrders = orders;
  const tabs = [
    { key: "orders" as TabKey, label: "অর্ডারসমূহ", icon: Package, visible: true },
    { key: "settings" as TabKey, label: "বই ও পেমেন্ট সেটিংস", icon: Settings, visible: actor?.role === "superadmin" },
    { key: "samples" as TabKey, label: "নমুনা PDF", icon: FileText, visible: actor?.role === "superadmin" || actor?.canAddSamples === true },
    { key: "people" as TabKey, label: "লেখক ও গবেষক", icon: Users, visible: actor?.role === "superadmin" },
    { key: "videos" as TabKey, label: "ভিডিও গ্যালারি", icon: Video, visible: actor?.role === "superadmin" || actor?.canAddVideos === true },
    { key: "subadmins" as TabKey, label: "অ্যাডমিন ও সাব-অ্যাডমিন", icon: ShieldCheck, visible: actor?.role === "superadmin" },
    { key: "activity" as TabKey, label: "অ্যাক্টিভিটি লগ", icon: FileText, visible: actor?.role === "superadmin" },
  ].filter((item) => item.visible);

  if (loading && !actor) {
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
                {actor?.username} · {actor?.role === "superadmin" ? "প্রধান অ্যাডমিন" : "সাব-অ্যাডমিন"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => {
                setPasswordDraft({
                  current_password: "",
                  new_password: "",
                  confirm_password: "",
                });
                setShowChangePassword(true);
              }}
              className="text-xs bg-white/10 hover:bg-white/20 px-3 py-2 rounded-lg inline-flex items-center gap-1.5"
              title="পাসওয়ার্ড পরিবর্তন করুন"
            >
              <KeyRound className="w-3.5 h-3.5 text-gold-light" />
              <span className="hidden sm:inline">পাসওয়ার্ড</span>
            </button>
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
              className="text-xs bg-rose-600 hover:bg-rose-700 px-3 py-2 rounded-lg inline-flex items-center gap-1.5 font-semibold transition"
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
              <p className="text-xs text-amber-700">পেন্ডিং অর্ডার / পেমেন্ট যাচাই</p>
              <p className="text-2xl font-bold text-amber-700 mt-1">
                {stats.pendingOrders} পেন্ডিং{" "}
                <span className="text-sm font-normal">
                  ({stats.bkashPendingVerify} যাচাই বাকি)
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
          {tabs.map(({ key, label, icon: Icon }) => (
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
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setOrderPage(1);
                  }}
                  placeholder="ট্র্যাকিং কোড, নাম, ফোন বা TrxID খুঁজুন..."
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setOrderPage(1);
                }}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white"
              >
                <option value="all">সকল অবস্থা ({ordersTotal})</option>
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
                          <div className="text-xs font-bold text-navy">
                            {getPaymentMethodDisplayLabel(
                              order.payment_method,
                              order.payment_method_label,
                              settings?.payment_methods
                            )}
                          </div>
                          {order.payment_method !== "cod" &&
                            (order.bkash_sender_number || order.bkash_trx_id) && (
                              <div className="text-xs font-mono bg-slate-50 border border-slate-200 rounded px-2 py-1 text-navy">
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
                          {actor?.role === "superadmin" && (
                            <button
                              type="button"
                              onClick={() => deleteOrder(order.id)}
                              className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                              title="মুছুন"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-600">
                মোট {ordersTotal}টি অর্ডার · পৃষ্ঠা {orderPage} /{" "}
                {Math.max(1, Math.ceil(ordersTotal / 50))}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={orderPage <= 1}
                  onClick={() => setOrderPage((page) => Math.max(1, page - 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  আগের
                </button>
                <button
                  type="button"
                  disabled={orderPage >= Math.ceil(ordersTotal / 50)}
                  onClick={() => setOrderPage((page) => page + 1)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  পরের
                </button>
              </div>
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
                  ISBN নম্বর
                </label>
                <input
                  type="text"
                  value={settings.isbn || "978-984-36-3772-7"}
                  onChange={(e) =>
                    setSettings({ ...settings, isbn: e.target.value })
                  }
                  placeholder="978-984-36-3772-7"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono"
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
              <label className="md:col-span-2 flex items-start gap-3 rounded-xl border border-slate-200 bg-cream p-4">
                <input
                  type="checkbox"
                  checked={settings.sample_pdf_download_enabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      sample_pdf_download_enabled: e.target.checked,
                    })
                  }
                  className="mt-1 h-4 w-4 accent-navy"
                />
                <span>
                  <span className="block text-sm font-bold text-navy">
                    নমুনা PDF ডাউনলোড চালু রাখুন
                  </span>
                  <span className="mt-1 block text-xs text-slate-600">
                    বন্ধ থাকলে ডাউনলোড বাটন ও ডাউনলোড API বন্ধ থাকবে; PDF পড়ার জন্য ক্লিক করে খুলতে হবে।
                  </span>
                </span>
              </label>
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

            <div className="border-t border-slate-200 pt-5 bg-cream -mx-6 px-6 py-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-navy text-base">
                    পেমেন্ট মাধ্যম ব্যবস্থাপনা (বিকাশ, নগদ ও অন্যান্য)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    যে পেমেন্ট মাধ্যমগুলো সক্রিয় থাকবে সেগুলো অর্ডার ফর্মে গ্রাহকের কাছে প্রদর্শিত হবে।
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      presetId: "nagad",
                      label: "+ নগদ",
                      name: "নগদ সেন্ড মানি (Nagad)",
                      color: "#F37021",
                      account_type: "Personal (Send Money)",
                      instructions:
                        "উপরের নগদ পার্সোনাল নম্বরে মোট টাকা Send Money করুন। এরপর প্রেরক নম্বর ও নগদ TrxID নিচের ঘরে লিখে অর্ডার নিশ্চিত করুন।",
                    },
                    {
                      presetId: "rocket",
                      label: "+ রকেট",
                      name: "রকেট সেন্ড মানি (Rocket)",
                      color: "#8C3494",
                      account_type: "Personal (Send Money)",
                      instructions:
                        "উপরের রকেট নম্বরে মোট টাকা Send Money করে প্রেরক নম্বর ও TrxID নিচের ঘরে লিখে অর্ডার নিশ্চিত করুন।",
                    },
                    {
                      presetId: "upay",
                      label: "+ উপায়",
                      name: "উপায় সেন্ড মানি (Upay)",
                      color: "#0072BC",
                      account_type: "Personal (Send Money)",
                      instructions:
                        "উপরের উপায় নম্বরে মোট টাকা Send Money করে প্রেরক নম্বর ও TrxID নিচের ঘরে লিখে অর্ডার নিশ্চিত করুন।",
                    },
                    {
                      presetId: "custom",
                      label: "+ কাস্টম পেমেন্ট",
                      name: "নতুন পেমেন্ট মাধ্যম",
                      color: "#3B44C9",
                      account_type: "Personal / Bank Account",
                      instructions:
                        "উপরের নম্বরে মোট টাকা পরিশোধ করে প্রেরক নম্বর ও TrxID লিখে অর্ডার নিশ্চিত করুন।",
                    },
                  ].map((preset) => (
                    <button
                      key={preset.presetId}
                      type="button"
                      onClick={() => {
                        const current = normalizePaymentMethods(
                          settings.payment_methods,
                          settings
                        );
                        let newId =
                          preset.presetId === "custom"
                            ? `pm_${Date.now().toString(36)}`
                            : preset.presetId;
                        if (current.some((m) => m.id === newId)) {
                          newId = `${preset.presetId}_${Date.now().toString(36)}`;
                        }
                        const next: PaymentMethodOption[] = [
                          ...current,
                          {
                            id: newId,
                            name: preset.name,
                            account_number: settings.bkash_number || "",
                            account_type: preset.account_type,
                            instructions: preset.instructions,
                            color: preset.color,
                            is_active: true,
                          },
                        ];
                        setSettings({ ...settings, payment_methods: next });
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-cobalt text-xs font-bold text-navy shadow-sm transition"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {normalizePaymentMethods(
                  settings.payment_methods,
                  settings
                ).map((method, index, list) => {
                  const updateMethod = (patch: Partial<PaymentMethodOption>) => {
                    const next = list.map((item, idx) =>
                      idx === index ? { ...item, ...patch } : item
                    );
                    const bkash = next.find((m) => m.id === "bkash");
                    setSettings({
                      ...settings,
                      payment_methods: next,
                      bkash_number: bkash ? bkash.account_number : settings.bkash_number,
                      bkash_account_type: bkash
                        ? bkash.account_type
                        : settings.bkash_account_type,
                      bkash_instructions: bkash
                        ? bkash.instructions
                        : settings.bkash_instructions,
                    });
                  };
                  const removeMethod = () => {
                    if (list.length <= 1 && settings.cod_enabled === false) {
                      showToast("অন্তত একটি পেমেন্ট মাধ্যম চালু রাখতে হবে।");
                      return;
                    }
                    const next = list.filter((_, idx) => idx !== index);
                    setSettings({ ...settings, payment_methods: next });
                  };

                  return (
                    <div
                      key={method.id}
                      className={`rounded-xl bg-white border p-4 shadow-sm space-y-3 ${
                        method.is_active ? "border-slate-200" : "border-slate-300 opacity-65"
                      }`}
                      style={{ borderLeftWidth: "5px", borderLeftColor: method.color }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            value={method.color}
                            onChange={(e) => updateMethod({ color: e.target.value })}
                            title="ব্র্যান্ড রঙ পরিবর্তন করুন"
                            className="h-7 w-7 cursor-pointer rounded border border-slate-300 p-0.5"
                          />
                          <span className="font-bold text-sm text-navy">
                            {method.name || "পেমেন্ট মাধ্যম"}
                          </span>
                          <span className="text-[11px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                            ID: {method.id}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <label className="inline-flex items-center gap-1.5 text-xs font-bold text-navy cursor-pointer">
                            <input
                              type="checkbox"
                              checked={method.is_active}
                              onChange={(e) =>
                                updateMethod({ is_active: e.target.checked })
                              }
                              className="h-4 w-4 accent-navy"
                            />
                            {method.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                          </label>
                          {list.length > 1 && (
                            <button
                              type="button"
                              onClick={removeMethod}
                              className="text-xs text-red-600 hover:bg-red-50 px-2 py-1 rounded font-semibold inline-flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> মুছুন
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">
                            মাধ্যমের নাম
                          </label>
                          <input
                            type="text"
                            required
                            value={method.name}
                            onChange={(e) => updateMethod({ name: e.target.value })}
                            placeholder="যেমন: নগদ সেন্ড মানি (Nagad)"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">
                            নম্বর / অ্যাকাউন্ট নম্বর
                          </label>
                          <input
                            type="text"
                            value={method.account_number}
                            onChange={(e) =>
                              updateMethod({ account_number: e.target.value })
                            }
                            placeholder="01XXXXXXXXX"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-600 mb-1">
                            অ্যাকাউন্টের ধরন
                          </label>
                          <input
                            type="text"
                            value={method.account_type}
                            onChange={(e) =>
                              updateMethod({ account_type: e.target.value })
                            }
                            placeholder="Personal (Send Money) / Merchant"
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-xs font-bold text-slate-600 mb-1">
                            গ্রাহকের জন্য পেমেন্ট নির্দেশনা
                          </label>
                          <textarea
                            rows={2}
                            value={method.instructions}
                            onChange={(e) =>
                              updateMethod({ instructions: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.cod_enabled !== false}
                  onChange={(e) =>
                    setSettings({ ...settings, cod_enabled: e.target.checked })
                  }
                  className="h-4 w-4 accent-navy"
                />
                <span className="text-sm font-bold text-navy">
                  ক্যাশ অন ডেলিভারি (Cash on Delivery) চালু রাখুন
                </span>
              </label>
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

        {/* TAB 3: SAMPLE PDFs */}
        {tab === "samples" && (
          <div className="space-y-6">
            {(actor?.role === "superadmin" || actor?.canAddSamples) && <form
              onSubmit={addSample}
              className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
            >
              <h3 className="font-bold text-navy flex items-center gap-2">
                <Plus className="w-4 h-4 text-burgundy" /> নমুনা PDF যোগ করুন
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={newSample.title}
                  onChange={(e) =>
                    setNewSample({ ...newSample, title: e.target.value })
                  }
                  placeholder="PDF-এর শিরোনাম"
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
                  type="file"
                  required
                  accept="application/pdf,.pdf"
                  onChange={(e) => setSampleFile(e.target.files?.[0] || null)}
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
                  min={0}
                  placeholder="ক্রম নম্বর"
                  className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <p className="text-xs text-slate-500">
                প্রতিটি PDF সর্বোচ্চ ৩ MB। যোগ করা PDF-গুলো পাঠকের মধ্যে একত্রে একটি বইয়ের মতো দেখাবে।
                {sampleFile ? ` নির্বাচিত: ${sampleFile.name}` : ""}
              </p>
              <button
                type="submit"
                disabled={saving}
                className="bg-gold hover:bg-gold-light disabled:opacity-60 text-gold-ink font-bold px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                {sampleConvertStatus || "PDF যুক্ত করুন"}
              </button>
            </form>}

            <div className="space-y-3">
              {samples.length === 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  এখনো কোনো নমুনা PDF যোগ করা হয়নি।
                </div>
              )}
              {samples.map((s) => (
                <div
                  key={s.id}
                  className={`bg-white rounded-xl border p-4 flex flex-wrap gap-3 items-center justify-between ${
                    s.is_active ? "border-slate-200" : "border-slate-300 opacity-60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <FileText className="h-8 w-8 shrink-0 text-burgundy" />
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-bold text-navy">{s.title}</h4>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {s.filename} · {s.page_count} পৃষ্ঠা
                      </p>
                      {s.caption && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                          {s.caption}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {actor?.role === "superadmin" && <div className="mt-2 flex items-center gap-2">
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
                    </div>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: AUTHORS & RESEARCHERS */}
        {tab === "people" && (
          <div className="space-y-6">
            <form
              onSubmit={addPerson}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="flex items-center gap-2 font-bold text-navy">
                <Plus className="h-4 w-4 text-burgundy" /> লেখক বা গবেষক যোগ করুন
              </h3>
              <div className="grid gap-4 md:grid-cols-2">
                <select
                  value={newPerson.person_type}
                  onChange={(e) =>
                    setNewPerson({
                      ...newPerson,
                      person_type: e.target.value as PublicationPerson["person_type"],
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
                >
                  <option value="author">লেখক — বিস্তারিত পরিচিতি</option>
                  <option value="researcher">গবেষক — সংক্ষিপ্ত পরিচিতি</option>
                </select>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={newPerson.full_name}
                  onChange={(e) =>
                    setNewPerson({ ...newPerson, full_name: e.target.value })
                  }
                  placeholder="পূর্ণ নাম"
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="text"
                  maxLength={160}
                  value={newPerson.role}
                  onChange={(e) =>
                    setNewPerson({ ...newPerson, role: e.target.value })
                  }
                  placeholder="পদবি / পরিচয় (ঐচ্ছিক)"
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="url"
                  value={newPerson.image_url}
                  onChange={(e) =>
                    setNewPerson({ ...newPerson, image_url: e.target.value })
                  }
                  placeholder="ছবির URL (লেখকের জন্য)"
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setNewPersonImage(e.target.files?.[0] || null)}
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
                <p className="text-xs text-slate-500">
                  ছবি ঐচ্ছিক: URL দিন অথবা JPG/PNG/WebP (সর্বোচ্চ ২ MB) আপলোড করুন.
                  {newPersonImage ? ` নির্বাচিত: ${newPersonImage.name}` : ""}
                </p>
                {newPerson.person_type === "author" && (
                  <div className="md:col-span-2 space-y-1.5">
                    <label className="block text-xs font-bold text-slate-600">
                      লেখকের বিস্তারিত পরিচিতি (MS Word-এর মতো ফরম্যাটিং)
                    </label>
                    <RichTextEditor
                      value={newPerson.bio}
                      onChange={(html) => setNewPerson({ ...newPerson, bio: html })}
                      placeholder="লেখকের বিস্তারিত পরিচিতি লিখুন — Bold, Color, Highlight, Link, List ইত্যাদি ব্যবহার করতে পারবেন"
                    />
                  </div>
                )}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-sm font-bold text-navy-dark hover:bg-gold-light"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                পরিচিতি যোগ করুন
              </button>
            </form>

            <div className="space-y-3">
              {people.length === 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  কোনো লেখক বা গবেষকের পরিচিতি নেই।
                </div>
              )}
              {people.map((person) => (
                <div
                  key={person.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4 ${
                    person.is_active ? "border-slate-200" : "border-slate-300 opacity-60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {person.image_url ? (
                      <Image
                        src={person.image_url}
                        alt=""
                        width={48}
                        height={48}
                        unoptimized
                        className="h-12 w-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-navy text-gold-light">
                        <Users className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="truncate font-bold text-navy">{person.full_name}</h4>
                      <p className="text-xs text-slate-500">
                        {person.person_type === "author" ? "লেখক" : "গবেষক"}
                        {person.role ? ` · ${person.role}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditingPerson(person)}
                      className="inline-flex items-center gap-1 rounded bg-navy px-2.5 py-1 text-xs text-white hover:bg-navy-light"
                    >
                      <Pencil className="h-3 w-3" />
                      সম্পাদনা
                    </button>
                    <button
                      type="button"
                      onClick={() => togglePerson(person)}
                      className="rounded bg-slate-100 px-2.5 py-1 text-xs hover:bg-slate-200"
                    >
                      {person.is_active ? "লুকান" : "দেখান"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePerson(person.id)}
                      className="rounded px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                    >
                      মুছুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: VIDEOS */}
        {tab === "videos" && (
          <div className="space-y-6">
            {(actor?.role === "superadmin" || actor?.canAddVideos) && <form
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
            </form>}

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
                    {actor?.role === "superadmin" && <div className="flex items-center gap-2">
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
                    </div>}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === "subadmins" && actor?.role === "superadmin" && (
          <div className="space-y-6">
            <form
              onSubmit={createSubadmin}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="font-bold text-navy flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-gold" />
                নতুন অ্যাডমিন বা সাব-অ্যাডমিন তৈরি করুন
              </h3>
              <div className="grid gap-4 md:grid-cols-3">
                <input
                  required
                  minLength={3}
                  maxLength={32}
                  value={newSubadmin.username}
                  onChange={(e) => setNewSubadmin({ ...newSubadmin, username: e.target.value })}
                  placeholder="ইউজারনেম"
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
                <input
                  required
                  minLength={10}
                  type="password"
                  value={newSubadmin.password}
                  onChange={(e) => setNewSubadmin({ ...newSubadmin, password: e.target.value })}
                  placeholder="পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)"
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
                <select
                  value={newSubadmin.role}
                  onChange={(e) => {
                    const role = e.target.value === "superadmin" ? "superadmin" : "subadmin";
                    setNewSubadmin({
                      ...newSubadmin,
                      role,
                      can_add_samples: role === "superadmin" ? true : newSubadmin.can_add_samples,
                      can_add_videos: role === "superadmin" ? true : newSubadmin.can_add_videos,
                    });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium"
                >
                  <option value="subadmin">সাব-অ্যাডমিন (সীমিত অনুমতি)</option>
                  <option value="superadmin">প্রধান অ্যাডমিন (পূর্ণ অনুমতি)</option>
                </select>
              </div>
              {newSubadmin.role === "subadmin" ? (
                <div className="flex flex-wrap gap-5">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={newSubadmin.can_add_samples}
                      onChange={(e) => setNewSubadmin({ ...newSubadmin, can_add_samples: e.target.checked })}
                    />
                    নমুনা PDF যোগ করতে পারবে
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={newSubadmin.can_add_videos}
                      onChange={(e) => setNewSubadmin({ ...newSubadmin, can_add_videos: e.target.checked })}
                    />
                    ভিডিও যোগ করতে পারবে
                  </label>
                </div>
              ) : (
                <p className="rounded-lg border border-gold/40 bg-cream px-3.5 py-2 text-xs text-navy">
                  প্রধান অ্যাডমিন (Admin) অর্ডার, বই সেটিংস, নমুনা PDF, লেখক/গবেষক, ভিডিও, অন্যান্য অ্যাডমিন/সাব-অ্যাডমিন ও অ্যাক্টিভিটি লগ—সবকিছু নিয়ন্ত্রণ করতে পারবে।
                </p>
              )}
              <p className="text-xs text-slate-500">
                পাসওয়ার্ড ভুলে গেলে আপনি নিচের তালিকা থেকে যেকোনো সময় নতুন পাসওয়ার্ড রিসেট করে দিতে পারবেন।
              </p>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-navy hover:bg-navy-light px-5 py-2.5 text-sm font-bold text-white inline-flex items-center gap-2"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {newSubadmin.role === "superadmin" ? "অ্যাডমিন তৈরি করুন" : "সাব-অ্যাডমিন তৈরি করুন"}
              </button>
            </form>
            <div className="space-y-3">
              {subadmins.map((user) => (
                <div key={user.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-navy">{user.username}</p>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          user.role === "superadmin"
                            ? "bg-navy text-gold-light"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {user.role === "superadmin" ? "প্রধান অ্যাডমিন" : "সাব-অ্যাডমিন"}
                      </span>
                      {!user.is_active && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                          নিষ্ক্রিয়
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {user.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"} · তৈরি {formatDateTime(user.created_at)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    {user.is_active && user.id !== actor?.id && (
                      <select
                        value={user.role}
                        onChange={(e) => {
                          const nextRole =
                            e.target.value === "superadmin" ? "superadmin" : "subadmin";
                          void updateSubadmin(user, {
                            role: nextRole,
                            can_add_samples: nextRole === "superadmin" ? true : user.can_add_samples,
                            can_add_videos: nextRole === "superadmin" ? true : user.can_add_videos,
                          });
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium"
                      >
                        <option value="subadmin">সাব-অ্যাডমিন</option>
                        <option value="superadmin">প্রধান অ্যাডমিন</option>
                      </select>
                    )}
                    {user.role === "subadmin" && (
                      <>
                        <label className="flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={user.can_add_samples}
                            disabled={!user.is_active}
                            onChange={(e) => void updateSubadmin(user, { can_add_samples: e.target.checked })}
                          />
                          PDF যোগ
                        </label>
                        <label className="flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={user.can_add_videos}
                            disabled={!user.is_active}
                            onChange={(e) => void updateSubadmin(user, { can_add_videos: e.target.checked })}
                          />
                          ভিডিও যোগ
                        </label>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(user);
                        setResetPassword("");
                      }}
                      className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 inline-flex items-center gap-1"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      পাসওয়ার্ড রিসেট
                    </button>
                    {user.is_active ? (
                      user.id !== actor?.id && (
                        <button
                          type="button"
                          onClick={() => void deactivateSubadmin(user)}
                          className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                        >
                          নিষ্ক্রিয় করুন
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => void reactivateAccount(user)}
                        className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        পুনরায় সক্রিয়
                      </button>
                    )}
                    {user.id !== actor?.id && (
                      <button
                        type="button"
                        onClick={() => void deleteAccountPermanently(user)}
                        className="rounded-lg bg-red-50 border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 inline-flex items-center gap-1"
                        title="স্থায়ীভাবে মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        মুছুন
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {subadmins.length === 0 && (
                <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                  এখনো কোনো অ্যাডমিন বা সাব-অ্যাডমিন তৈরি করা হয়নি।
                </p>
              )}
            </div>
          </div>
        )}

        {tab === "activity" && actor?.role === "superadmin" && (
          <div className="space-y-3">
            {activity.map((event) => {
              const meta = ACTIVITY_ACTION_LABELS[event.action] || {
                label: event.action,
                color: "bg-slate-100 text-slate-700 border-slate-200",
              };
              return (
                <article
                  key={event.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-navy">{event.actor_username}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {event.actor_role === "superadmin" ? "প্রধান অ্যাডমিন" : "সাব-অ্যাডমিন"}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${meta.color}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <time className="text-xs text-slate-500">
                      {formatDateTime(event.created_at)}
                    </time>
                  </div>
                  {renderActivityDetails(event)}
                </article>
              );
            })}
            {activity.length === 0 && (
              <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                এখনো কোনো অ্যাক্টিভিটি রেকর্ড নেই।
              </p>
            )}
            <div className="flex items-center justify-between rounded-xl bg-white p-4 text-sm">
              <span>মোট {activityTotal}টি কার্যকলাপ · পৃষ্ঠা {activityPage} / {Math.max(1, Math.ceil(activityTotal / 50))}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={activityPage <= 1}
                  onClick={() => setActivityPage((page) => Math.max(1, page - 1))}
                  className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
                >
                  আগের
                </button>
                <button
                  type="button"
                  disabled={activityPage >= Math.ceil(activityTotal / 50)}
                  onClick={() => setActivityPage((page) => page + 1)}
                  className="rounded-lg border px-3 py-1.5 disabled:opacity-40"
                >
                  পরের
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {editingPerson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-dark/70 p-4"
          onClick={() => setEditingPerson(null)}
        >
          <form
            onSubmit={savePersonEdit}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-lg text-navy">পরিচিতি সম্পাদনা</h3>
              <button
                type="button"
                onClick={() => setEditingPerson(null)}
                className="text-xl font-bold text-slate-400 hover:text-navy"
              >
                ×
              </button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <select
                value={personEditDraft.person_type}
                onChange={(e) =>
                  setPersonEditDraft({
                    ...personEditDraft,
                    person_type: e.target.value as PublicationPerson["person_type"],
                  })
                }
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm"
              >
                <option value="author">লেখক</option>
                <option value="researcher">গবেষক</option>
              </select>
              <input
                type="text"
                required
                maxLength={160}
                value={personEditDraft.full_name}
                onChange={(e) =>
                  setPersonEditDraft({
                    ...personEditDraft,
                    full_name: e.target.value,
                  })
                }
                placeholder="পূর্ণ নাম"
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                maxLength={160}
                value={personEditDraft.role}
                onChange={(e) =>
                  setPersonEditDraft({ ...personEditDraft, role: e.target.value })
                }
                placeholder="পদবি / পরিচয়"
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
              <input
                type="url"
                value={personEditDraft.image_url}
                onChange={(e) =>
                  setPersonEditDraft({
                    ...personEditDraft,
                    image_url: e.target.value,
                  })
                }
                placeholder="ছবির URL (ঐচ্ছিক)"
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) =>
                  setPersonEditImage(e.target.files?.[0] || null)
                }
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <input
                  type="number"
                  min={0}
                  value={personEditDraft.sort_order}
                  onChange={(e) =>
                    setPersonEditDraft({
                      ...personEditDraft,
                      sort_order: Number(e.target.value),
                    })
                  }
                  className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                প্রদর্শনের ক্রম
              </label>
              <div className="md:col-span-2 space-y-1.5">
                <label className="block text-xs font-bold text-slate-600">
                  বিস্তারিত পরিচিতি (MS Word-এর মতো ফরম্যাটিং)
                </label>
                <RichTextEditor
                  value={personEditDraft.bio}
                  onChange={(html) =>
                    setPersonEditDraft({ ...personEditDraft, bio: html })
                  }
                  placeholder="বিস্তারিত পরিচিতি লিখুন..."
                  minHeight="240px"
                />
              </div>
            </div>
            <p className="text-xs text-slate-500">
              JPG/PNG/WebP ছবি সর্বোচ্চ ২ MB। নতুন ফাইল দিলে আগের ছবির বদলে সেটি ব্যবহৃত হবে.
              {personEditImage ? ` নির্বাচিত: ${personEditImage.name}` : ""}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingPerson(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold"
              >
                বাতিল
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2 text-sm font-bold text-white hover:bg-navy-light"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                পরিবর্তন সংরক্ষণ
              </button>
            </div>
          </form>
        </div>
      )}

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

            {editingOrder.payment_method !== "cod" && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs font-mono text-navy space-y-0.5">
                <div>
                  <strong>পেমেন্ট মাধ্যম:</strong>{" "}
                  {getPaymentMethodDisplayLabel(
                    editingOrder.payment_method,
                    editingOrder.payment_method_label,
                    settings?.payment_methods
                  )}
                </div>
                <div>
                  <strong>প্রেরক নম্বর:</strong>{" "}
                  {editingOrder.bkash_sender_number || "—"}
                </div>
                <div>
                  <strong>TrxID:</strong> {editingOrder.bkash_trx_id || "—"}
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
                    পেমেন্ট যাচাইকরণ অপেক্ষমাণ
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

      {/* PASSWORD RESET MODAL (SUPERADMIN FOR DB ACCOUNTS) */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 bg-navy-dark/70 flex items-center justify-center p-4"
          onClick={() => setResetTarget(null)}
        >
          <form
            onSubmit={handleResetUserPassword}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-lg text-navy inline-flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-gold" />
                পাসওয়ার্ড রিসেট — {resetTarget.username}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-slate-400 hover:text-navy text-xl font-bold"
              >
                ×
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                নতুন পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)
              </label>
              <input
                type="password"
                required
                minLength={10}
                maxLength={200}
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="নতুন শক্তিশালী পাসওয়ার্ড লিখুন"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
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
                রিসেট করুন
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CHANGE OWN PASSWORD MODAL */}
      {showChangePassword && (
        <div
          className="fixed inset-0 z-50 bg-navy-dark/70 flex items-center justify-center p-4"
          onClick={() => setShowChangePassword(false)}
        >
          <form
            onSubmit={handleChangeOwnPassword}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-bold text-lg text-navy inline-flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-gold" />
                নিজের পাসওয়ার্ড পরিবর্তন
              </h3>
              <button
                type="button"
                onClick={() => setShowChangePassword(false)}
                className="text-slate-400 hover:text-navy text-xl font-bold"
              >
                ×
              </button>
            </div>
            {actor?.id === "root" ? (
              <div className="rounded-xl bg-cream border border-gold/40 p-4 text-sm text-navy leading-relaxed">
                প্রধান অ্যাডমিনের (Root) পাসওয়ার্ড নিরাপত্তার জন্য কোডে বা ডেটাবেসে সংরক্ষিত থাকে না।
                পাসওয়ার্ড পরিবর্তন করতে <strong>.env.local</strong> (লোকাল) অথবা{" "}
                <strong>Vercel → Settings → Environment Variables</strong>-এ গিয়ে{" "}
                <code className="bg-slate-200 px-1 rounded">ADMIN_PASSWORD</code> আপডেট করে{" "}
                <strong>Redeploy</strong> করুন।
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    বর্তমান পাসওয়ার্ড
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordDraft.current_password}
                    onChange={(e) =>
                      setPasswordDraft({ ...passwordDraft, current_password: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    নতুন পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    maxLength={200}
                    value={passwordDraft.new_password}
                    onChange={(e) =>
                      setPasswordDraft({ ...passwordDraft, new_password: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    নতুন পাসওয়ার্ড আবার লিখুন
                  </label>
                  <input
                    type="password"
                    required
                    minLength={10}
                    maxLength={200}
                    value={passwordDraft.confirm_password}
                    onChange={(e) =>
                      setPasswordDraft({ ...passwordDraft, confirm_password: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowChangePassword(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold"
              >
                বন্ধ করুন
              </button>
              {actor?.id !== "root" && (
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-navy text-white text-sm font-bold hover:bg-navy-light inline-flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  পরিবর্তন করুন
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
