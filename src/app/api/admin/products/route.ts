import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { isKidsProduct } from "@/lib/kids";
import { requireAdmin } from "@/lib/admin-guard";
import { slugify } from "@/lib/utils";
import { resolveValue } from "@/lib/attributes";

/**
 * A photograph, and the colourway it belongs to.
 *
 * The colourway is given as an index into this payload's own `variants` list,
 * not as an id: when a frame is created its colourways have no ids yet, and
 * the form that posts this has none to send. Null means the photo belongs to
 * every colourway. A bare string is still accepted so anything posting the
 * old shape keeps working — a photo with no colourway named is a shared one.
 */
const imageSchema = z.union([
  z
    .string()
    .trim()
    .min(1)
    .transform((url) => ({ url, variantIndex: null as number | null })),
  z.object({
    url: z.string().trim().min(1),
    variantIndex: z.number().int().min(0).nullable().default(null),
  }),
]);

const variantSchema = z.object({
  id: z.string().optional(),
  // Blank is fine — one is generated below. Requiring it here was why a
  // product would not save until someone invented a code.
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
  isKids: z.boolean().optional(),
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
  // No ceiling. There was one, at eight, then at forty, and the shop asked
  // for neither. Nothing here is expensive: each photograph is uploaded on
  // its own to /api/upload and what this route receives is a list of URLs, so
  // a frame with a hundred shots is a slightly longer piece of JSON.
  images: z.array(imageSchema),
  variants: z
    .array(variantSchema)
    .min(1, "Add at least one colour")
    // Two colourways with the same name on one frame is always a mistake --
    // a half-finished duplicate, or the same colour added twice -- and it
    // leaves the shop with two rows that look identical and hold different
    // stock. The database could enforce it, but a unique constraint answers
    // with a violation; this answers with the colour that is doubled.
    .superRefine((variants, ctx) => {
      const seen = new Map<string, number>();
      variants.forEach((v, i) => {
        const name = v.colorName.trim().toLowerCase();
        if (!name) return;
        const first = seen.get(name);
        if (first === undefined) {
          seen.set(name, i);
          return;
        }
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [i, "colorName"],
          message: `This frame already has a colourway called "${v.colorName.trim()}". Give it a different name, or remove one of the two.`,
        });
      });
    }),
});

/**
 * The colourway id a photo's index points at.
 *
 * An index with no colourway behind it — the row was deleted in the same save
 * that the photo was tagged — makes the photo a shared one rather than an
 * error. Losing the tag is recoverable in one click; refusing the whole save
 * and dropping the editor's other work is not.
 */
export function resolveVariantId(
  variantIndex: number | null,
  variantIds: string[]
): string | null {
  if (variantIndex === null) return null;
  return variantIds[variantIndex] ?? null;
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
    const slug = await uniqueSlug(fields.name);

    const product = await db.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          ...fields,
          gender: gender ?? "Unisex",
          isKids: isKidsProduct(fields.isKids, gender),
          shape,
          material,
          size,
          countryOfOrigin: origin,
          description: fields.description || null,
          brandId: fields.brandId || null,
          slug,
        },
      });

      // Written one at a time, in the order they were sent, so each index in
      // the payload can be matched to the id the database just handed back.
      // A nested create returns the rows in no particular order, and the
      // photos below need to know exactly which colourway is which.
      const variantIds: string[] = [];
      for (const v of variants) {
        const row = await tx.productVariant.create({
          data: {
            productId: created.id,
            colorName: v.colorName,
            colorCode: v.colorCode || null,
            colorHex: v.colorHex || null,
            priceOverride: v.priceOverride ?? null,
            stock: v.stock,
          },
          select: { id: true },
        });
        variantIds.push(row.id);
      }

      if (images.length) {
        await tx.productImage.createMany({
          data: images.map((image, i) => ({
            productId: created.id,
            url: image.url,
            sortOrder: i,
            variantId: resolveVariantId(image.variantIndex, variantIds),
          })),
        });
      }

      return created;
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      return NextResponse.json({ error: "Another product already uses that web address." }, { status: 409 });
    }
    console.error("Product create failed", err);
    return NextResponse.json({ error: "Could not save the product." }, { status: 500 });
  }
}
