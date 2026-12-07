import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";
import { slugify } from "@/lib/utils";
import { resolveValue } from "@/lib/attributes";

const variantSchema = z.object({
  id: z.string().optional(),
  // Blank is fine — one is generated below. Requiring it here was why a
  // product would not save until someone invented a code.
  sku: z.string().trim().max(60).optional(),
  colorName: z.string().trim().min(1, "Colour name is required").max(80),
  colorCode: z.string().trim().max(40).optional(),
  colorHex: z.string().trim().max(9).optional(),
  priceOverride: z.number().nonnegative().nullable().optional(),
  stock: z.number().int().min(0),
});

export const productSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  description: z.string().trim().max(5000).optional(),
  categoryId: z.string().min(1, "Pick a category"),
  brandId: z.string().nullable().optional(),
  mrp: z.number().positive("MRP must be greater than zero"),
  price: z.number().positive("Price must be greater than zero"),
  // Free text, matched against the attribute vocabulary on save — see
  // lib/attributes.ts. Not enums, so the shop can coin a new shape or material
  // without a migration.
  gender: z.string().trim().max(60).optional(),
  shape: z.string().trim().max(60).nullable().optional(),
  material: z.string().trim().max(60).nullable().optional(),
  size: z.string().trim().max(60).nullable().optional(),
  countryOfOrigin: z.string().trim().max(60).nullable().optional(),
  frameType: z.enum(["FULL_RIM", "HALF_RIM", "RIMLESS"]).nullable().optional(),
  lensType: z.string().trim().max(120).nullable().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isFeatured: z.boolean(),
  isNewArrival: z.boolean(),
  isLimitedEdition: z.boolean().optional(),
  isBoExclusive: z.boolean().optional(),
  isPreviewOnly: z.boolean().optional(),
  images: z.array(z.string().trim().min(1)).max(8),
  variants: z.array(variantSchema).min(1, "Add at least one colour"),
});

/**
 * A readable SKU from the product and colour, for when none is given.
 * The index keeps two colourways of the same frame apart.
 */
export function skuFor(name: string, colour: string, index: number): string {
  const part = (v: string, n: number) =>
    v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, n) || "X";
  return `${part(name, 12)}-${part(colour, 6)}${index > 0 ? `-${index + 1}` : ""}`;
}

/** A product's slug must be unique; append -2, -3… until it is. */
async function uniqueSlug(name: string, excludeId?: string): Promise<string> {
  const base = slugify(name) || "frame";
  let slug = base;
  let n = 1;
  for (;;) {
    const clash = await db.product.findUnique({ where: { slug }, select: { id: true } });
    if (!clash || clash.id === excludeId) return slug;
    n += 1;
    slug = `${base}-${n}`;
  }
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const products = await db.product.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      brand: { select: { name: true } },
      category: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
      variants: { select: { stock: true } },
    },
  });
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const parsed = productSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const { images, variants, ...fields } = parsed.data;

  // Fold typed attributes into the shared vocabulary so this form and Uploads
  // feed the same lists.
  const [gender, shape, material, size, origin] = await Promise.all([
    resolveValue("GENDER", fields.gender ?? "Unisex"),
    fields.shape ? resolveValue("SHAPE", fields.shape) : null,
    fields.material ? resolveValue("MATERIAL", fields.material) : null,
    fields.size ? resolveValue("SIZE", fields.size) : null,
    fields.countryOfOrigin ? resolveValue("ORIGIN", fields.countryOfOrigin) : null,
  ]);

  try {
    const product = await db.product.create({
      data: {
        ...fields,
        gender: gender ?? "Unisex",
        shape,
        material,
        size,
        countryOfOrigin: origin,
        description: fields.description || null,
        brandId: fields.brandId || null,
        slug: await uniqueSlug(fields.name),
        images: { create: images.map((url, i) => ({ url, sortOrder: i })) },
        variants: {
          create: variants.map((v, i) => ({
            sku: v.sku?.trim() || skuFor(fields.name, v.colorName, i),
            colorName: v.colorName,
            colorCode: v.colorCode || null,
            colorHex: v.colorHex || null,
            priceOverride: v.priceOverride ?? null,
            stock: v.stock,
          })),
        },
      },
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "That SKU is already used by another product." }, { status: 409 });
    }
    console.error("Product create failed", err);
    return NextResponse.json({ error: "Could not save the product." }, { status: 500 });
  }
}
