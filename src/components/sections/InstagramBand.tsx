import { Instagram as InstagramGlyph } from "@/components/Icons";
import { T } from "@/components/edit/T";

export type InstaPost = {
  id: string;
  imageUrl: string;
  href: string | null;
  caption: string | null;
};

/**
 * The shop's Instagram, as a profile-style band.
 *
 * The images are uploaded rather than pulled from Instagram's API: a Basic
 * Display token has to be refreshed every 60 days and takes the whole band
 * down with it when nobody does. The shop posts there and uploads the good
 * ones here; each tile links back to the real post.
 */
/** Seconds a tile takes to cross, so the pace is the same at six posts or sixty. */
const SECONDS_PER_TILE = 3;

export function InstagramBand({
  posts,
  handle,
  profileUrl,
  heading,
}: {
  posts: InstaPost[];
  handle: string;
  profileUrl: string;
  heading?: string;
}) {
  if (posts.length === 0) return null;

  // Below about six tiles the duplicated track is narrower than a wide screen
  // and the seam shows, so the list repeats until there is enough to cover it.
  const minimumTiles = 6;
  const repeats = Math.max(1, Math.ceil(minimumTiles / posts.length));
  const run = Array.from({ length: repeats }, () => posts).flat();

  return (
    <section className="marquee-scope overflow-hidden border-b border-line bg-[var(--color-accent-blush)] py-20 lg:py-24">
      <div className="mx-auto max-w-[1500px] px-5 lg:px-10">
        <div className="flex flex-col items-center text-center">
          {heading && <p className="label text-brass">{heading}</p>}

          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-4 inline-flex items-center gap-3"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-paper text-ink transition-colors group-hover:border-brass group-hover:text-brass">
              <InstagramGlyph className="h-5 w-5" />
            </span>
            <span className="display text-2xl transition-colors group-hover:text-brass">
              {handle}
            </span>
          </a>

          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-soft">
            <T k="sections.instagramband.fittings-new-arrivals-and-the-occasional">Fittings, new arrivals and the occasional look behind the counter.</T>
          </p>
        </div>

      </div>

      {/* The same continuous strip as "Discover our luxury brands", and for
          the same reason: a row that moves says there is more of it than fits,
          where a static three said there were three. It is built the same way
          too -- the wrapper holds the run twice and slides by exactly half its
          own width, so the loop never lands mid-list -- and the spacing is a
          right margin on every tile rather than a gap between the runs,
          because a gap would make the wrapper wider than two runs and -50%
          would stop short of the seam.

          It gives up the swipe-and-snap scroller it replaced. That is the
          trade the shop asked for, and the tiles pause under the pointer. */}
      <div
        className="mt-12 flex w-max animate-marquee"
        style={{ ["--marquee-duration" as string]: `${run.length * SECONDS_PER_TILE}s` }}
      >
        <PostRun posts={run} profileUrl={profileUrl} />
        {/* The second pass is decorative — screen readers hear the posts once. */}
        <PostRun posts={run} profileUrl={profileUrl} ariaHidden />
      </div>

      <div className="mx-auto max-w-[1500px] px-5 lg:px-10">
        <div className="mt-12 text-center">
          <a
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline label inline-block px-12 py-4"
          >
            <T k="sections.instagramband.follow">Follow</T> {handle}
          </a>
        </div>
      </div>
    </section>
  );
}

function PostRun({
  posts,
  profileUrl,
  ariaHidden = false,
}: {
  posts: InstaPost[];
  profileUrl: string;
  ariaHidden?: boolean;
}) {
  return (
    <ul className="flex shrink-0 items-stretch" aria-hidden={ariaHidden || undefined}>
      {posts.map((post, i) => (
        <li
          key={`${post.id}-${i}`}
          // The margin is on every tile, the last one included, so a run is a
          // whole number of tile-plus-gap units and the two runs match exactly.
          className="marquee-item mr-3 w-[72vw] shrink-0 sm:w-[42vw] lg:w-[26vw]"
        >
          {/* 4:5, the portrait ratio Instagram gives a feed post and the ratio
              the shop uploads in. Squared, every one of these lost a fifth of
              its height to object-cover -- which on a poster laid out for the
              full frame crops the wordmark off. */}
          <a
            href={post.href || profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={ariaHidden ? -1 : undefined}
            className="group relative block aspect-[4/5] overflow-hidden bg-paper-sunk"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={post.imageUrl}
              alt={post.caption ?? ""}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />

            {/* The glyph only appears on hover, so the strip reads as
                photographs first and as links second. */}
            <span className="absolute inset-0 flex items-center justify-center bg-ink/0 opacity-0 transition-all duration-300 group-hover:bg-ink/45 group-hover:opacity-100">
              <InstagramGlyph className="h-6 w-6 text-paper" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
