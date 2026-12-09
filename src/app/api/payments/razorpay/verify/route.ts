import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { deductStock } from "@/lib/order";
import { commitGiftCard } from "@/lib/gift-card";
import { verifyPaymentSignature } from "@/lib/razorpay";

const schema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

/**
 * Confirm an online payment.
 *
 * The browser reports what Razorpay handed it, but nothing here trusts that
 * report: the order is only marked paid if the HMAC signature verifies against
 * our key secret. A bad signature marks the payment FAILED and leaves stock
 * untouched.
 */
export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment response" }, { status: 400 });
  }

  const order = await db.order.findFirst({
    where: { razorpayOrderId: parsed.data.razorpay_order_id },
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  // Settled already, by an earlier delivery of this callback. Answered before
  // the signature is looked at, and that order matters: this endpoint takes no
  // authentication, so whoever knows an order id could otherwise post a
  // deliberately wrong signature and have a paid order marked FAILED and
  // CANCELLED underneath a customer who has already been charged. Money that
  // has moved is not something an unsigned request gets to undo.
  if (order.paymentStatus === "PAID") {
    return NextResponse.json({ ok: true, orderNumber: order.orderNumber });
  }

  const valid = verifyPaymentSignature({
    razorpayOrderId: parsed.data.razorpay_order_id,
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    signature: parsed.data.razorpay_signature,
  });

  if (!valid) {
    await db.order.update({
      where: { id: order.id },
      data: { paymentStatus: "FAILED", status: "CANCELLED" },
    });
    return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
  }

  await db.order.update({
    where: { id: order.id },
    data: {
      paymentStatus: "PAID",
      status: "CONFIRMED",
      razorpayPaymentId: parsed.data.razorpay_payment_id,
    },
  });
  await deductStock(order.id);
  await commitGiftCard(order.id);

  return NextResponse.json({ ok: true, orderNumber: order.orderNumber });
}
