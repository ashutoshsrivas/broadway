const FALLBACK = [
  "Complimentary shipping on orders above ₹2,000",
  "Free lens fitting & frame adjustment at all stores",
  "100% authentic — every frame ships with its brand warranty",
];

/**
 * Marquee bar. Two identical tracks sit side by side and the *pair* slides
 * left by exactly half its width — one whole track — so the loop has no
 * visible seam. Animating each track instead slides each by half of itself,
 * which finishes mid-list and snaps. Hovering pauses it, because a notice
 * that can't be read is just motion.
 *
 * The whole strip can be switched off in the admin panel, and the notices are
 * written there too — a sale line goes up and comes down without a deploy.
 *
 * `festive` swaps the brass diamond for a star; the green ground it sits on,
 * and the red every other star is painted, come from the festive stylesheet
 * rather than from here, so the two cannot get out of step.
 */
export function AnnouncementBar({
  notices,
  festive = false,
}: {
  notices?: string[];
  festive?: boolean;
}) {
  const lines = notices?.length ? notices : FALLBACK;

  const track = (
    <ul className="flex shrink-0 items-center">
      {lines.map((notice, i) => (
        <li
          key={`${notice}-${i}`}
          className="marquee-item label flex items-center whitespace-nowrap px-8 py-2.5 text-paper/80"
        >
          <span className="marquee-mark mr-8 text-brass">{festive ? "✦" : "◆"}</span>
          {notice}
        </li>
      ))}
    </ul>
  );

  return (
    <div className="marquee-host marquee-scope overflow-hidden bg-ink" aria-label="Store notices">
      <div
        className="flex w-max animate-marquee"
        style={{ ["--marquee-duration" as string]: "46s" }}
      >
        {track}
        {/* Duplicate is decorative only — screen readers hear the list once. */}
        <div aria-hidden="true" className="contents">
          {track}
        </div>
      </div>
    </div>
  );
}
