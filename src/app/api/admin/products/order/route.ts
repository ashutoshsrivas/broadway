import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";

const schema = z.object({
  order: z.array(z.object({ id: z.string().min(1), sortOrder: z.number().int() })).max(500),
});

/**
 * Set the order products appear in when the shop is sorted by Featured.
 *
 * Sent as the whole list rather than "this one moved up", so the numbers are
 * rewritten from scratch each time and cannot drift into ties or gaps after a
 * few moves -- which is what happens when each row is nudged on its own.
 */
export async function PATCH(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  }

  await db.$transaction(
    parsed.data.order.map((row) =>
      db.product.update({ where: { id: row.id }, data: { sortOrder: row.sortOrder } })
    )
  );

  return NextResponse.json({ ok: true, updated: parsed.data.order.length });
}
