import { randomBytes, randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";
import { normalizePaymentMethods, normalizePhone } from "@/lib/utils";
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
    const requestedMethod = String(body.payment_method || "cod")
      .trim()
      .toLowerCase();
    const senderNumber = normalizePhone(
      String(body.bkash_sender_number || body.sender_number || "")
    );
    const trxId = String(body.bkash_trx_id || body.trx_id || "")
      .trim()
      .toUpperCase();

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

    const availableMethods = normalizePaymentMethods(
      settings.payment_methods,
      settings
    ).filter((m) => m.is_active);
    const codEnabled = settings.cod_enabled !== false;

    const matchedDigitalMethod =
      requestedMethod !== "cod"
        ? availableMethods.find((m) => m.id === requestedMethod)
        : undefined;

    if (requestedMethod === "cod") {
      if (!codEnabled) {
        return NextResponse.json(
          { error: "ক্যাশ অন ডেলিভারি বর্তমানে বন্ধ রয়েছে।" },
          { status: 400 }
        );
      }
    } else if (!matchedDigitalMethod) {
      return NextResponse.json(
        { error: "নির্বাচিত পেমেন্ট মাধ্যমটি বর্তমানে সক্রিয় নেই।" },
        { status: 400 }
      );
    }

    const paymentMethod =
      requestedMethod === "cod" ? "cod" : matchedDigitalMethod!.id;
    const paymentMethodLabel =
      paymentMethod === "cod"
        ? "ক্যাশ অন ডেলিভারি (COD)"
        : matchedDigitalMethod!.name;

    if (paymentMethod !== "cod") {
      if (!senderNumber || senderNumber.length < 6) {
        return NextResponse.json(
          {
            error: `যে নম্বর/অ্যাকাউন্ট থেকে টাকা পাঠিয়েছেন সেটি লিখুন (${paymentMethodLabel})।`,
          },
          { status: 400 }
        );
      }
      if (!trxId || trxId.length < 4) {
        return NextResponse.json(
          { error: "সঠিক ট্রানজ্যাকশন আইডি (TrxID) লিখুন।" },
          { status: 400 }
        );
      }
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
      paymentMethod !== "cod" ? "pending_verification" : "unpaid";

    const trackingCode = `TM-${randomBytes(10).toString("hex").toUpperCase()}`;
    const orderId = randomUUID();
    const initialNote =
      paymentMethod !== "cod"
        ? `অর্ডার গৃহীত হয়েছে। ${paymentMethodLabel} পেমেন্ট (${trxId}) যাচাইয়ের অপেক্ষায় রয়েছে।`
        : "ক্যাশ অন ডেলিভারি অর্ডার গৃহীত হয়েছে। অ্যাডমিন কনফার্মেশনের অপেক্ষায় রয়েছে।";

    const inserted = await sql`
      WITH claimed_transaction AS (
        INSERT INTO bkash_transaction_claims (transaction_id)
        SELECT ${trxId}
        WHERE ${paymentMethod} <> 'cod'
        ON CONFLICT (transaction_id) DO NOTHING
        RETURNING transaction_id
      ),
      created_order AS (
        INSERT INTO orders (
          id, tracking_code, order_number, customer_name, phone, email, district, delivery_zone,
          address, quantity, unit_price, delivery_charge, total_amount,
          payment_method, payment_method_label, bkash_sender_number, bkash_trx_id, payment_status, order_status,
          status, total, delivery_fee, transaction_id, book_title, edition_label
        )
        SELECT
          ${orderId}, ${trackingCode}, ${trackingCode}, ${customerName}, ${phone}, ${email}, ${district}, ${deliveryZone},
          ${address}, ${quantity}, ${unitPrice}, ${deliveryCharge}, ${totalAmount},
          ${paymentMethod}, ${paymentMethodLabel},
          ${paymentMethod !== "cod" ? senderNumber : ""},
          ${paymentMethod !== "cod" ? trxId : ""},
          ${paymentStatus}, 'pending', 'pending', ${totalAmount}, ${deliveryCharge},
          ${paymentMethod !== "cod" ? trxId : ""},
          ${settings.title}, ${settings.edition}
        WHERE ${paymentMethod} = 'cod'
          OR EXISTS (SELECT 1 FROM claimed_transaction)
        RETURNING *
      ),
      created_history AS (
        INSERT INTO order_status_history (order_id, status, note)
        SELECT id, 'pending', ${initialNote}
        FROM created_order
        RETURNING order_id
      )
      SELECT * FROM created_order
    `;

    if (inserted.length === 0) {
      const previousOrder = await sql`
        SELECT tracking_code FROM orders
        WHERE phone = ${phone} AND UPPER(bkash_trx_id) = ${trxId}
        LIMIT 1
      `;
      return NextResponse.json(
        previousOrder.length > 0
          ? {
              error: "এই মোবাইল নম্বর ও TrxID দিয়ে অর্ডার আগেই করা হয়েছে।",
              tracking_code: previousOrder[0].tracking_code,
            }
          : { error: "এই TrxID দিয়ে আগেই একটি অর্ডার করা হয়েছে।" },
        { status: 409 }
      );
    }

    const order = inserted[0];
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
