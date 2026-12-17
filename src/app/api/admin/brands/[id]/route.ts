import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";

const schema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  tileUrl: z.string().trim().max(500).nullable().optional(),
  bannerUrl: z.string().trim().max(500).nullable().optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  isFeatured: z.boolean().optional(),
  showInNewArrivals: z.boolean().optional(),
  showInBrandStrip: z.boolean().optional(),
  isStoreExclusive: z.boolean().optional(),
  isListed: z.boolean().optional(),
  posterHasLogo: z.boolean().optional(),
  isPremium: z.boolean().optional(),
  story: z.string().trim().max(8000).nullable().optional(),
  storyImageUrl: z.string().trim().max(500).nullable().optional(),
  showInLogoRow: z.boolean().optional(),
  showInDesignerEdit: z.boolean().optional(),
  showInMenuTop: z.boolean().optional(),
  showInMenuLuxury: z.boolean().optional(),
  /// Hex with the hash, or empty to clear. Validated so a typo cannot end up
  /// as an inline style the browser silently ignores.
  accentHex: z
    .string()
    .trim()
    .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Use a hex colour like #8B1D24")
    .nullable()
    .optional(),
  /// The house's page colour. Same rule as the accent.
  surfaceHex: z
    .string()
    .trim()
    .regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Use a hex colour like #141414")
    .nullable()
    .optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const brand = await db.brand.update({ where: { id }, data: parsed.data }).catch(() => null);
  if (!brand) return NextResponse.json({ error: "Brand not found" }, { status: 404 });

  return NextResponse.json({ brand });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;
  const count = await db.product.count({ where: { brandId: id } });
  if (count > 0) {
    return NextResponse.json(
      { error: `${count} product(s) still use this brand. Move them first.` },
      { status: 409 }
    );
  }

  await db.brand.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
