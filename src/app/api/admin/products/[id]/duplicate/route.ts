import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-guard";

/** First free `base`, `base-copy`, `base-copy-2`… for a column that must be unique. */
async function freeValue(
  base: string,
  taken: (candidate: string) => Promise<boolean>
): Promise<string> {
  let candidate = `${base}-copy`;
  let n = 1;
  while (await taken(candidate)) {
    n += 1;
    candidate = `${base}-copy-${n}`;
  }
  return candidate;
}

/**
 * Copy a product, its colourways and its pictures.
 *
 * A house sends six frames that differ only in the colour of the acetate, and
 * every field but one is the same. This exists so that is one click and an
 * edit rather than twenty minutes of retyping.
 *
 * The copy lands as a DRAFT with its flags cleared. Duplicating a frame that
 * happened to be Featured would otherwise put an unfinished copy of it on the
 * homepage the moment the button was pressed, which is not what anybody means
 * by "duplicate".
 *
 * Slug and SKU are both unique in the database, so they are not copied --
 * each is given the first free "-copy" name. The pictures are shared by
 * address rather than re-uploaded: the same file serving two products costs
 * nothing, and the copy is usually about to have its own photographs anyway.
 */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const { id } = await params;

  const source = await db.product.findUnique({
    where: { id },
    include: { variants: true, images: true },
  });
  if (!source) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const slug = await freeValue(source.slug, async (c) =>
    Boolean(await db.product.findUnique({ where: { slug: c }, select: { id: true } }))
  );

  const copy = await db.$transaction(async (tx) => {
    const created = await tx.product.create({
      data: {
        name: `${source.name} (copy)`,
        slug,
        description: source.description,
        categoryId: source.categoryId,
        brandId: source.brandId,
        mrp: source.mrp,
        price: source.price,
        gender: source.gender,
        shape: source.shape,
        material: source.material,
        size: source.size,
        countryOfOrigin: source.countryOfOrigin,
        frameType: source.frameType,
        lensType: source.lensType,
        // Deliberately not copied: the copy starts hidden and unflagged.
        status: "DRAFT",
        isFeatured: false,
        isNewArrival: false,
        isLimitedEdition: false,
        isBoExclusive: source.isBoExclusive,
        isPreviewOnly: source.isPreviewOnly,
        sortOrder: source.sortOrder,
      },
    });

    // Old variant id -> new one, so each picture keeps the colourway it belongs to.
    const variantMap = new Map<string, string>();

    for (const variant of source.variants) {
      const sku = await freeValue(variant.sku, async (c) =>
        Boolean(await tx.productVariant.findUnique({ where: { sku: c }, select: { id: true } }))
      );
      const madeVariant = await tx.productVariant.create({
        data: {
          productId: created.id,
          sku,
          colorName: variant.colorName,
          colorCode: variant.colorCode,
          colorHex: variant.colorHex,
          priceOverride: variant.priceOverride,
          stock: 0, // Stock belongs to the frames on the shelf, not to the record.
        },
      });
      variantMap.set(variant.id, madeVariant.id);
    }

    for (const image of source.images) {
      await tx.productImage.create({
        data: {
          productId: created.id,
          url: image.url,
          alt: image.alt,
          sortOrder: image.sortOrder,
          variantId: image.variantId ? variantMap.get(image.variantId) ?? null : null,
        },
      });
    }

    return created;
  });

  return NextResponse.json({ ok: true, id: copy.id, slug: copy.slug, name: copy.name });
}
