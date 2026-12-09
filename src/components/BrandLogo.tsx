/**
 * A brand's logo, drawn inside a box of a definite size.
 *
 * Every logo on this site is a file the shop uploads, and a good many of them
 * are SVGs exported straight out of Illustrator with a `viewBox` and no
 * `width` or `height` — Tom Ford's is one. A file like that has a ratio but no
 * intrinsic size, so an `<img>` left to size itself (`w-auto`, `max-h-full`)
 * has nothing to measure. The browser substitutes a default, the shrink-to-fit
 * box around it computes a different number, and the two disagree: the logo
 * comes out at the wrong size, or wider than its box, where it is centred and
 * clipped at both edges. The Tom Ford block on the homepage did both.
 *
 * So this stops asking the file how big it is. The caller gives the box a
 * definite width and height through `className`, and `object-contain` fits
 * whatever arrives inside it. A tall square mark and a long thin wordmark then
 * occupy the same footprint and line up down the page, and a logo uploaded
 * tomorrow cannot break the layout however it was exported.
 */
export function BrandLogo({
  src,
  name,
  className = "",
  align = "center",
  invert = false,
  priority = false,
}: {
  src: string;
  /** The house's name — the alt text, and what a reader hears instead. */
  name: string;
  /** Sizes the box. Must carry a definite width and height, e.g. "h-16 w-44". */
  className?: string;
  /** Where the mark sits when its shape leaves spare room in the box. */
  align?: "left" | "center";
  /** Flattens the mark to white, for a logo laid on the house's own colour. */
  invert?: boolean;
  priority?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className={`${className} object-contain ${
        align === "left" ? "object-left" : "object-center"
      } ${invert ? "brightness-0 invert" : ""}`}
    />
  );
}
