/**
 * Which photographs belong to which colourway.
 *
 * A product's photos are one ordered list. Each may be tagged to a colourway
 * or left untagged, and untagged means "shows on all of them" — the case, the
 * hinge, the lens etching, the shot that doesn't give the colour away.
 *
 * Both the catalogue tile and the product page read the gallery through this
 * one function, so a colourway can never show one frame on the grid and a
 * different frame on its own page.
 */

export type VariantImage = {
  url: string;
  alt?: string | null;
  variantId?: string | null;
};

/**
 * The gallery for one colourway: its own photos first, then the shared ones.
 *
 * Nothing here can produce an empty gallery. A frame whose photos nobody has
 * tagged yet has them all untagged, so every colourway shows the whole set —
 * which is exactly how the site behaved before photos could be tagged. And a
 * colourway with no photos of its own and no shared ones to fall back on
 * shows the frame's full list rather than a blank square.
 */
export function imagesForVariant<T extends VariantImage>(
  images: T[],
  variantId?: string | null
): T[] {
  if (!variantId) return images;
  const picked = [
    ...images.filter((image) => image.variantId === variantId),
    ...images.filter((image) => !image.variantId),
  ];
  return picked.length ? picked : images;
}
