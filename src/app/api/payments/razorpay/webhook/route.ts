import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { settleOrderPaid } from "@/lib/order";
import { isWebhookConfigured, verifyWebhookSignature } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

/**
 * Razorpay's own report that a payment succeeded.
 *
 * The checkout handshake at ../verify only runs if the shopper's browser
 * survives long enough to make the call. On a phone that loses signal as the
 * modal closes, or a tab closed the moment the bank confirms, the money has
 * moved and nothing tells us. This endpoint is the other half: Razorpay
 * retries it for hours, from their servers, and does not care what the
 * shopper's browser did.
 *
 * Both paths end in `settleOrderPaid`, which lets exactly one of them do the
 * work however they interleave.
 */
export async function POST(req: NextRequest) {
  if (!(await isWebhookConfigured())) {
    // Nothing is registered, so nothing legitimate is calling. Say OK rather
    // than erroring: a 500 here would have Razorpay retrying for hours over a
    // setting we simply have not filled in.
    return NextResponse.json({ ok: true, ignored: "webhook not configured" });
  }

  // The raw bytes, not a parsed object — the signature is over what was sent.
  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";

  if (!(await verifyWebhookSignature(raw, signature))) {
    console.warn("Razorpay webhook: bad signature, ignored");
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  // Only the events that mean money has actually been captured. `authorized`
  // is deliberately not here: it means the bank has held the funds, not that
  // we have taken them, and treating it as paid would confirm orders against
  // payments that can still fall through.
  if (event.event !== "payment.captured" && event.event !== "order.paid") {
    return NextResponse.json({ ok: true, ignored: event.event ?? "unknown" });
  }

  const entity = event.payload?.payment?.entity;
  const gatewayOrderId = entity?.order_id;
  const paymentId = entity?.id;

  if (!gatewayOrderId || !paymentId) {
    return NextResponse.json({ ok: true, ignored: "no payment entity" });
  }

  const order = await db.order.findFirst({
    where: { razorpayOrderId: gatewayOrderId },
    select: { id: true, orderNumber: true },
  });

  if (!order) {
    // Not ours, or not written yet. Either way a 404 would make Razorpay retry,
    // which is the right behaviour if our own write simply has not landed.
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const settled = await settleOrderPaid(order.id, paymentId);
  if (settled) {
    console.info(`Razorpay webhook settled order ${order.orderNumber}`);
  }

  return NextResponse.json({ ok: true, orderNumber: order.orderNumber, settled });
}
