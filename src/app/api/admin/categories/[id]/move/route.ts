import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";

const schema = z.object({
  /** Where this category's products are going. */
  toId: z.string().trim().min(1),
});

/**
 * Moves every product out of one category and into another.
 *
 * A category with products cannot be deleted -- which is the right rule, as
 * a product with no department falls out of the shop entirely -- but it left
 * the shop stuck: a department named by mistake could never be cleared out
 * without editing each product by hand. This is the way out.
 *
 * Deliberately not a delete-and-move in one: emptying a category and
 * removing it are two decisions, and a shop that has just moved four hundred
 * products somewhere should get to look at the result before anything is
 * destroyed.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const { toId } = parsed.data;
  if (toId === id) {
    return NextResponse.json({ error: "That is the same category." }, { status: 400 });
  }

  // Both ends are checked before anything moves. Without this a mistyped id
  // would move the products to a category that does not exist, and they
  // would vanish from the shop with no obvious way back.
  const [from, to] = await Promise.all([
    db.category.findUnique({ where: { id }, select: { id: true, name: true } }),
    db.category.findUnique({ where: { id: toId }, select: { id: true, name: true } }),
  ]);
  if (!from || !to) {
    return NextResponse.json({ error: "Category not found." }, { status: 404 });
  }

  const { count } = await db.product.updateMany({
    where: { categoryId: id },
    data: { categoryId: toId },
  });

  return NextResponse.json({ ok: true, moved: count, to: to.name });
}
