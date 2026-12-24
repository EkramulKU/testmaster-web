"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { HelpCircle, KeyRound, Loader2, Lock, ShieldCheck, X } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showResetHelp, setShowResetHelp] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "লগইন ব্যর্থ হয়েছে।");
      } else {
        router.push("/admin");
        router.refresh();
      }
    } catch {
      setError("সার্ভারের সাথে সংযোগ করা যায়নি।");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-navy-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border-t-4 border-gold p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-navy text-gold-light flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-navy">অ্যাডমিন প্যানেল লগইন</h1>
          <p className="text-xs text-slate-500 mt-1">
            Test Master Publication ম্যানেজমেন্ট সিস্টেম
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-navy mb-1">
              ইউজারনেম
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-semibold text-navy">
                পাসওয়ার্ড
              </label>
              <button
                type="button"
                onClick={() => setShowResetHelp(true)}
                className="text-xs font-medium text-burgundy hover:underline inline-flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-gold"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-navy hover:bg-navy-light text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Lock className="w-4 h-4 text-gold-light" />
            )}
            প্রবেশ করুন
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-xs text-slate-500 hover:text-navy underline"
          >
            ← মূল ওয়েবসাইটে ফিরে যান
          </Link>
        </div>
      </div>

      {showResetHelp && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowResetHelp(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gold/40 p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-gold/20 text-navy flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <h2 className="font-bold text-lg text-navy">পাসওয়ার্ড রিসেট সহায়তা</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowResetHelp(false)}
                className="text-slate-400 hover:text-navy p-1"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div className="rounded-xl bg-cream border border-gold/30 p-3.5">
                <h3 className="font-bold text-navy mb-1">
                  অ্যাডমিন / সাব-অ্যাডমিন অ্যাকাউন্ট
                </h3>
                <p className="text-xs leading-relaxed">
                  প্রধান অ্যাডমিনের (Super Admin) সাথে যোগাযোগ করুন। তিনি অ্যাডমিন প্যানেলের{" "}
                  <strong>“অ্যাডমিন ও সাব-অ্যাডমিন”</strong> ট্যাবে গিয়ে আপনার নামের পাশে{" "}
                  <strong>“পাসওয়ার্ড রিসেট”</strong> বাটনে ক্লিক করে সাথে সাথে নতুন পাসওয়ার্ড
                  সেট করে দিতে পারবেন।
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <h3 className="font-bold text-navy mb-1">
                  প্রধান অ্যাডমিন (Root Admin)
                </h3>
                <p className="text-xs leading-relaxed">
                  নিরাপত্তার কারণে প্রধান অ্যাডমিনের পাসওয়ার্ড{" "}
                  <code className="bg-slate-200 px-1 rounded">.env.local</code> (লোকাল) অথবা{" "}
                  <strong>Vercel → Settings → Environment Variables</strong>-এর{" "}
                  <code className="bg-slate-200 px-1 rounded">ADMIN_PASSWORD</code> পরিবর্তন
                  করে <strong>Redeploy</strong> করলে সাথে সাথে নতুন পাসওয়ার্ড চালু হয়ে যাবে।
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowResetHelp(false)}
              className="w-full bg-navy hover:bg-navy-light text-white font-bold py-2.5 rounded-xl text-sm transition"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
