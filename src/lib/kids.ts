/**
 * The one spelling of the children's option.
 *
 * It appears in the "For" filter beside Men, Women and Unisex, in the top
 * menu, and on the badge a child's frame carries in the grid. Those are three
 * files that have to agree on a string, and the URL ?gender=Kids has been
 * live since before the flag existed -- so the word lives here rather than
 * being typed out in each of them and drifting.
 */
export const KIDS_FACET = "Kids";

/**
 * Whether a product counts as children's eyewear.
 *
 * The tick box is the real answer, but the gender box is free text and its
 * autocomplete used to suggest "Kids" -- so somebody will type it there. When
 * they do, take it: a frame filed as Kids that does not carry the flag would
 * be missing from the Kids filter and from the badge, and nothing on either
 * screen would explain why.
 */
export function isKidsProduct(ticked: boolean | undefined, gender: string | null | undefined): boolean {
  if (ticked) return true;
  return (gender ?? "").trim().toLowerCase() === KIDS_FACET.toLowerCase();
}
