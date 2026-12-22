import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { generateTrackingCode, normalizePhone } from "@/lib/utils";
import type { BookSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    await ensureSchema();
    const sql = getSql();
    const body = await req.json();

    const customerName = String(body.customer_name || "").trim();
    const phone = normalizePhone(String(body.phone || ""));
    const email = String(body.email || "").trim();
    const district = String(body.district || "").trim();
    const deliveryZone =
      body.delivery_zone === "inside_dhaka" ? "inside_dhaka" : "outside_dhaka";
    const address = String(body.address || "").trim();
    const quantity = Math.max(1, Math.min(50, Number(body.quantity) || 1));
    const paymentMethod = body.payment_method === "bkash" ? "bkash" : "cod";
    const bkashSenderNumber = normalizePhone(
      String(body.bkash_sender_number || "")
    );
    const bkashTrxId = String(body.bkash_trx_id || "").trim().toUpperCase();

    if (!customerName || customerName.length < 2) {
      return NextResponse.json(
        { error: "অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন।" },
        { status: 400 }
      );
    }
    if (!phone || phone.length < 10) {
      return NextResponse.json(
        { error: "সঠিক মোবাইল নম্বর প্রদান করুন।" },
        { status: 400 }
      );
    }
    if (!district || !address || address.length < 5) {
      return NextResponse.json(
        { error: "জেলা এবং পূর্ণাঙ্গ ডেলিভারি ঠিকানা লিখুন।" },
        { status: 400 }
      );
    }
    if (paymentMethod === "bkash") {
      if (!bkashSenderNumber || bkashSenderNumber.length < 10) {
        return NextResponse.json(
          { error: "যে বিকাশ নম্বর থেকে টাকা পাঠিয়েছেন সেটি লিখুন।" },
          { status: 400 }
        );
      }
      if (!bkashTrxId || bkashTrxId.length < 4) {
        return NextResponse.json(
          { error: "সঠিক বিকাশ ট্রানজ্যাকশন আইডি (TrxID) লিখুন।" },
          { status: 400 }
        );
      }
    }

    const settingsRows = await sql`SELECT * FROM book_settings WHERE id = 1`;
    const settings = settingsRows[0] as BookSettings | undefined;
    if (!settings) {
      return NextResponse.json(
        { error: "বইয়ের সেটিংস পাওয়া যায়নি।" },
        { status: 500 }
      );
    }
    if (settings.stock_status === "out_of_stock") {
      return NextResponse.json(
        { error: "দুঃখিত, বইটি বর্তমানে স্টকে নেই।" },
        { status: 400 }
      );
    }

    // Calculate pricing strictly on the server
    const unitPrice =
      settings.sale_price > 0 && settings.sale_price < settings.regular_price
        ? settings.sale_price
        : settings.regular_price;
    const deliveryCharge =
      deliveryZone === "inside_dhaka"
        ? settings.delivery_inside_dhaka
        : settings.delivery_outside_dhaka;
    const totalAmount = unitPrice * quantity + deliveryCharge;

    const paymentStatus =
      paymentMethod === "bkash" ? "pending_verification" : "unpaid";

    // Ensure unique tracking code
    let trackingCode = generateTrackingCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const exists = await sql`
        SELECT id FROM orders WHERE tracking_code = ${trackingCode}
      `;
      if (exists.length === 0) break;
      trackingCode = generateTrackingCode();
    }

    const inserted = await sql`
      INSERT INTO orders (
        tracking_code, customer_name, phone, email, district, delivery_zone,
        address, quantity, unit_price, delivery_charge, total_amount,
        payment_method, bkash_sender_number, bkash_trx_id, payment_status, order_status
      ) VALUES (
        ${trackingCode}, ${customerName}, ${phone}, ${email}, ${district}, ${deliveryZone},
        ${address}, ${quantity}, ${unitPrice}, ${deliveryCharge}, ${totalAmount},
        ${paymentMethod},
        ${paymentMethod === "bkash" ? bkashSenderNumber : ""},
        ${paymentMethod === "bkash" ? bkashTrxId : ""},
        ${paymentStatus}, 'pending'
      )
      RETURNING *
    `;

    const order = inserted[0];
    const initialNote =
      paymentMethod === "bkash"
        ? `অর্ডার গৃহীত হয়েছে। বিকাশ পেমেন্ট (${bkashTrxId}) যাচাইয়ের অপেক্ষায় রয়েছে।`
        : "ক্যাশ অন ডেলিভারি অর্ডার গৃহীত হয়েছে। অ্যাডমিন কনফার্মেশনের অপেক্ষায় রয়েছে।";

    await sql`
      INSERT INTO order_status_history (order_id, status, note)
      VALUES (${order.id}, 'pending', ${initialNote})
    `;

    return NextResponse.json(
      {
        tracking_code: order.tracking_code,
        order,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json(
      { error: "অর্ডার সাবমিট করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।" },
      { status: 500 }
    );
  }
}
