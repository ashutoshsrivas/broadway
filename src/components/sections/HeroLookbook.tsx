"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

export type LookbookSlide = {
  id: string;
  mediaUrl: string;
  mediaType: "IMAGE" | "VIDEO";
  posterUrl: string | null;
  kicker: string | null;
  heading: string | null;
  indexLabel: string | null;
  subheading: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  overlay: number;
  durationMs: number;
};

const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Roman for the counter, falling back to the plain number past twelve. */
function roman(n: number): string {
  return NUMERALS[n - 1] ?? String(n);
}

/**
 * The lookbook hero.
 *
 * The composition is a magazine spread rather than a slider: the plate is
 * mounted left and runs narrower than the column beside it, the house name is
 * pulled back across the plate's edge so the two overlap, the initial stands
 * enormous in the top-right corner and bleeds off it, and the contents of the
 * lookbook run along a rail at the foot of the page. Nothing is centred and
 * nothing is a 50/50 split, which is what keeps it from reading as a stock
 * hero with a picture on one side.
 *
 * Every moving part is CSS keyframed and re-keyed on the slide index, so a
 * change of slide costs one React render and the browser does the rest off
 * the main thread. That matters here more than anywhere: this is the first
 * paint on a phone.
 *
 * The one piece of JavaScript motion is the pointer parallax, and it is
 * deliberately cheap: a listener that writes two custom properties, read by
 * CSS transforms on two elements. No layout, no per-frame React render, and
 * it is never attached at all on a touch screen or for anyone who has asked
 * for less motion.
 */
export function HeroLookbook({
  slides,
  eyebrow,
}: {
  slides: LookbookSlide[];
  eyebrow?: string | null;
}) {
  // The outgoing slide is kept beside the current one rather than derived in
  // an effect: the lens opens *over* the picture it is replacing, so that
  // picture has to still be on the page, and it has to change in the same
  // render as the new one or there would be a frame of neither.
  const [{ index, prev }, setSlide] = useState({ index: 0, prev: -1 });
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const count = slides.length;
  const current = slides[index];
  const nextSlide = slides[(index + 1) % count];
  const duration = current?.durationMs ?? 6000;

  const go = useCallback(
    (next: number) =>
      setSlide((s) => {
        const wrapped = ((next % count) + count) % count;
        return wrapped === s.index ? s : { index: wrapped, prev: s.index };
      }),
    [count]
  );

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  // A deck advancing in a background tab is wasted work, and on return it
  // would have skipped several houses at once.
  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (count < 2 || paused || reducedMotion) return;
    const timer = setTimeout(() => go(index + 1), duration);
    return () => clearTimeout(timer);
  }, [index, count, paused, reducedMotion, duration, go]);

  // A hidden <video> still decodes frames, which on a phone is real battery.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (reducedMotion) {
      video.pause();
      return;
    }
    video.currentTime = 0;
    void video.play().catch(() => {
      // Autoplay can be refused even when muted; the poster stands in.
    });
  }, [index, reducedMotion]);

  // ── Pointer parallax ──
  // The cursor's position in the band, normalised to -1…1 and written as two
  // custom properties. Coalesced through rAF so a fast mouse cannot queue more
  // work than the compositor is drawing, and torn down to nothing on a touch
  // screen — where there is no pointer to follow and the listener would only
  // cost battery.
  useEffect(() => {
    if (reducedMotion) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const section = sectionRef.current;
    if (!section) return;

    let frame = 0;
    let pending: { x: number; y: number } | null = null;

    const write = () => {
      frame = 0;
      if (!pending) return;
      section.style.setProperty("--pointer-x", pending.x.toFixed(3));
      section.style.setProperty("--pointer-y", pending.y.toFixed(3));
    };

    const onMove = (event: PointerEvent) => {
      const box = section.getBoundingClientRect();
      pending = {
        x: (event.clientX - box.left) / box.width * 2 - 1,
        y: (event.clientY - box.top) / box.height * 2 - 1,
      };
      if (!frame) frame = requestAnimationFrame(write);
    };

    // Leaving the band returns everything to rest rather than stranding the
    // plate wherever the cursor last was.
    const onLeave = () => {
      pending = { x: 0, y: 0 };
      if (!frame) frame = requestAnimationFrame(write);
    };

    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);
    return () => {
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [reducedMotion]);

  if (count === 0 || !current) return null;

  const name = current.heading ?? "";
  const words = name.trim().split(/\s+/).filter(Boolean);
  const mark = name.trim().charAt(0).toUpperCase();
  const poster = current.posterUrl ?? current.mediaUrl;
  const outgoing = prev >= 0 && prev !== index ? slides[prev] : null;
  const outgoingPoster = outgoing ? outgoing.posterUrl ?? outgoing.mediaUrl : null;

  /** Where each line of copy comes in, in sequence. */
  const delay = (ms: number) => ({ ["--rise-delay" as string]: `${ms}ms` });

  return (
    <section
      ref={sectionRef}
      className={`relative isolate flex w-full flex-col overflow-hidden bg-ink text-paper ${
        paused ? "lookbook-paused" : ""
      } min-h-[calc(100svh-var(--marquee-h,0px))] lg:min-h-0`}
      style={{ ["--slide-ms" as string]: `${duration}ms` }}
      aria-roledescription="carousel"
      aria-label="The lookbook"
    >
      {/* ── The plate, as a phone sees it ──
          A phone has no room for a picture beside the words, so the picture
          is behind them and the words sit on it. Rendered separately from the
          desktop plate rather than repositioned, because the two are
          genuinely different compositions; the browser fetches the one image
          once whichever is showing. */}
      <div className="absolute inset-0 z-0 overflow-hidden lg:hidden" aria-hidden="true">
        <div className="lookbook-plate-media h-full w-full">
          <LensPlate
            src={poster}
            outgoing={outgoingPoster}
            slideId={current.id}
            priority={index === 0}
          />
        </div>
        <div className="absolute inset-0 bg-ink" style={{ opacity: current.overlay / 100 }} />
        {/* Enough ground under the words to read them on any photograph. */}
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/20" />
      </div>

      {/* ── The initial, in the corner ──
          Set enormous in the top-right and allowed to bleed off two edges, so
          it reads as a printed page number rather than as a shape behind the
          text. It drifts the opposite way to the plate under the cursor,
          which is what makes the corner feel like it has depth. */}
      <span
        aria-hidden="true"
        className="lookbook-tilt-mark pointer-events-none absolute -right-[0.09em] -top-[0.3em] z-0 hidden select-none font-display leading-none lg:block"
        style={{ fontSize: "clamp(16rem, 30vw, 34rem)" }}
      >
        <span key={`mark-${current.id}`} className="lookbook-mark block text-paper">
          {mark}
        </span>
      </span>

      {/* ── The spread ──
          Plate left and narrower than the column beside it; copy right and
          pulled back over the plate's edge. The asymmetry is the point: the
          two measures are 0.78 and 1.22 of the same space, so neither reads
          as the other's partner. */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1500px] flex-1 flex-col justify-end px-5 pb-5 pt-[calc(var(--header-h,5rem)+1.5rem)] lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-0 lg:px-10 lg:pb-10 lg:pt-[calc(var(--header-h,7rem)+2.5rem)]">
        {/* ── The plate, as a desktop sees it ── */}
        <div className="lookbook-tilt relative order-1 hidden lg:block">
          {/* Sized by height, with the width following from the 4:5 ratio.
                The height is what is left of the screen once the header, the
                gutters and the contents rail have taken theirs — about 23rem
                between them — so the whole band lands inside the first screen
                on a short laptop without being shrunk to nothing on a tall one. */}
            <div className="relative aspect-[4/5] h-[min(calc(100svh-23rem),620px)] overflow-hidden bg-ink/40">
            {current.mediaType === "VIDEO" ? (
              <video
                ref={videoRef}
                key={`video-${current.id}`}
                src={current.mediaUrl}
                poster={poster}
                muted
                loop
                playsInline
                autoPlay
                preload="metadata"
                className="lookbook-plate-media h-full w-full object-cover"
              />
            ) : (
              <div className="lookbook-plate-media h-full w-full">
                <LensPlate src={current.mediaUrl} outgoing={outgoingPoster} slideId={current.id} />
              </div>
            )}

            <div className="absolute inset-0 bg-ink" style={{ opacity: current.overlay / 100 }} />

            {/* The name crosses this edge, so the edge has to be able to carry
                type. A gradient to solid ink over the last third of the plate
                means the overlap lands on ground, not on a photograph. */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 right-0 w-1/3 bg-gradient-to-r from-transparent to-ink"
            />
          </div>

          {/* A rule set off the plate's top-left corner — the opposite corner
              to the initial, so the two bracket the spread. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-3 -top-3 h-20 w-20 border-l border-t border-brass/40"
          />
        </div>

        {/* ── Copy ── */}
        <div className="relative order-2 min-w-0 lg:z-10 lg:pl-0">
          {/* The counter has moved up here, beside the kicker, where it reads
              as the folio of a printed page instead of as a slider's score. */}
          <div className="flex items-baseline gap-4 lg:pl-14">
            <p className="flex items-baseline gap-1.5 font-display" aria-live="polite">
              <span className="text-xl text-brass lg:text-2xl">{roman(index + 1)}</span>
              <span className="label text-[0.5rem] text-paper/35">/ {roman(count)}</span>
            </p>
            <span aria-hidden="true" className="h-px w-8 bg-paper/20" />
            {eyebrow && (
              <p className="label text-[0.55rem] text-paper/45 lg:text-[0.6rem]">{eyebrow}</p>
            )}
          </div>

          {current.kicker && (
            <div className="lookbook-line mt-4 overflow-hidden lg:mt-7 lg:pl-14">
              <p key={`kicker-${current.id}`} className="label text-brass-soft" style={delay(120)}>
                {current.kicker}
              </p>
            </div>
          )}

          {/* The house name, pulled back across the plate. Each word resolves
              on its own beat, which is what makes a two-word house read as a
              line being set rather than a block being faded in. */}
          {words.length > 0 && (
            <h1 className="mt-2 pb-1 text-[clamp(2.1rem,9vw,5.4rem)] leading-[1.02] lg:-ml-24 lg:mt-3 lg:max-w-[15ch]">
              {words.map((word, i) => (
                <span
                  key={`${current.id}-word-${i}`}
                  className="lookbook-word display mr-[0.26em] inline-block"
                  style={delay(200 + i * 110)}
                >
                  {word}
                </span>
              ))}
            </h1>
          )}

          {current.subheading && (
            <div className="lookbook-line mt-3 overflow-hidden pb-1 lg:mt-5 lg:pl-14">
              <p
                key={`sub-${current.id}`}
                className="max-w-md font-display text-[clamp(1.05rem,4.5vw,1.6rem)] italic leading-snug text-paper/75"
                style={delay(200 + words.length * 110 + 60)}
              >
                {current.subheading}
              </p>
            </div>
          )}

          {current.ctaLabel && current.ctaHref && (
            <div className="lookbook-line mt-6 overflow-hidden pb-1 lg:mt-9 lg:pl-14">
              <span key={`cta-${current.id}`} style={delay(200 + words.length * 110 + 160)}>
                <Link
                  href={current.ctaHref}
                  className="label group inline-flex items-center gap-4 text-paper"
                >
                  {current.ctaLabel}
                  {/* The rule grows on hover — the one piece of motion the
                      shopper controls. */}
                  <span className="h-px w-12 origin-left bg-brass transition-transform duration-500 group-hover:scale-x-150" />
                </Link>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── The contents rail ──
          What used to be a column down the right edge now runs along the foot
          of the page, where a contents list belongs: the houses in order, the
          controls at one end, and what is coming next as a plate of its own at
          the other. The rule under the active house is still the clock. */}
      <div className="relative z-10 mx-auto w-full max-w-[1500px] px-5 pb-7 lg:px-10 lg:pb-10">
        <div className="flex items-end gap-5 border-t border-paper/15 pt-4 lg:gap-8 lg:pt-5">
          {/* Controls, at the head of the rail. */}
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous house"
              className="p-2 text-paper/50 transition-colors hover:text-paper"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play" : "Pause"}
              className="flex h-9 w-9 items-center justify-center border border-paper/25 text-paper/70 transition-colors hover:border-brass hover:text-brass"
            >
              {paused ? (
                <Play className="h-3 w-3" strokeWidth={1.5} />
              ) : (
                <Pause className="h-3 w-3" strokeWidth={1.5} />
              )}
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next house"
              className="p-2 text-paper/50 transition-colors hover:text-paper"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* The houses. A scrolling row on a phone, laid out across the rail
              on a desktop. min-w-0 is what keeps this row from widening the
              band past the screen. */}
          <nav aria-label="Houses in this lookbook" className="min-w-0 flex-1">
            <ul className="no-scrollbar flex gap-6 overflow-x-auto pb-0.5 lg:gap-9">
              {slides.map((slide, i) => {
                const active = i === index;
                return (
                  <li key={slide.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => go(i)}
                      aria-current={active ? "true" : undefined}
                      className="group relative block pb-2.5 text-left"
                    >
                      <span className="flex items-baseline gap-2">
                        <span
                          className={`label text-[0.5rem] italic transition-colors ${
                            active ? "text-brass" : "text-paper/35 group-hover:text-paper/60"
                          }`}
                        >
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span
                          className={`whitespace-nowrap font-display text-sm transition-colors lg:text-[0.95rem] ${
                            active ? "text-paper" : "text-paper/45 group-hover:text-paper/75"
                          }`}
                        >
                          {slide.indexLabel ?? slide.heading ?? `Slide ${i + 1}`}
                        </span>
                      </span>

                      <span className="absolute inset-x-0 bottom-0 h-px bg-paper/15">
                        {active && (
                          <span
                            key={`fill-${slide.id}-${index}`}
                            className="lookbook-index-fill block h-full bg-brass"
                          />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* What is coming, as a plate rather than a strip down the edge:
              greyscale until you reach for it, in colour once you do. */}
          {count > 1 && (
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label={`Next — ${nextSlide.indexLabel ?? nextSlide.heading ?? ""}`}
              className="group hidden shrink-0 items-end gap-3 pb-1 lg:flex"
            >
              <span className="text-right">
                <span className="label block text-[0.5rem] text-paper/35">Next</span>
                <span className="mt-1 block whitespace-nowrap font-display text-[0.95rem] text-paper/55 transition-colors group-hover:text-paper">
                  {nextSlide.indexLabel ?? nextSlide.heading}
                </span>
              </span>
              <span className="relative h-[3.25rem] w-[2.6rem] overflow-hidden border border-paper/20 transition-colors group-hover:border-brass/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={`peek-${nextSlide.id}`}
                  src={nextSlide.posterUrl ?? nextSlide.mediaUrl}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover opacity-60 grayscale transition-all duration-500 group-hover:scale-105 group-hover:opacity-100 group-hover:grayscale-0"
                />
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * One picture arriving over another, through a pair of lenses.
 *
 * Two copies of the incoming image, each clipped to a growing circle placed
 * where a lens would sit. They open a beat apart, merge, and fill — so the
 * change reads as a pair of eyes opening rather than as a panel sliding
 * across.
 *
 * The clip lives on a wrapper and the image inside it carries its own scale,
 * which is what separates the two gestures: the circle stays put while the
 * photograph pushes forward through it. Were both on one element the
 * transform would scale the clip path too, and the lenses would drift out of
 * position as they opened.
 *
 * The outgoing picture sits underneath, drawing back and losing its colour as
 * the new one arrives, so the change reads as a rack focus between two depths
 * rather than as one image replacing another.
 *
 * Two <img> tags of the same URL cost one fetch; the browser serves the
 * second from cache. That is cheaper than the alternatives — a mask on a
 * single layer cannot be interpolated as reliably across browsers, and an
 * SVG filter would put a real GPU cost on every phone that loads the page.
 */
function LensPlate({
  src,
  outgoing,
  slideId,
  priority = false,
}: {
  src: string;
  outgoing: string | null;
  slideId: string;
  priority?: boolean;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      {outgoing && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={`under-${outgoing}-${slideId}`}
          src={outgoing}
          alt=""
          className="lookbook-recede absolute inset-0 h-full w-full object-cover"
        />
      )}

      {/* The key belongs on the wrapper, not only on the image inside it:
          the clip animation lives here now, and a CSS animation only restarts
          when the element itself is replaced. Without this React would reuse
          one span for every slide and the lens would open exactly once, on
          first paint. */}
      <span
        key={`lens-wrap-l-${slideId}`}
        aria-hidden="true"
        className="lookbook-lens absolute inset-0 block"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={`lens-l-${slideId}`}
          src={src}
          alt=""
          fetchPriority={priority ? "high" : "auto"}
          className="lookbook-push h-full w-full object-cover"
        />
      </span>

      <span
        key={`lens-wrap-r-${slideId}`}
        aria-hidden="true"
        className="lookbook-lens lookbook-lens-right absolute inset-0 block"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={`lens-r-${slideId}`}
          src={src}
          alt=""
          className="lookbook-push h-full w-full object-cover"
        />
      </span>

      {/* A hairline riding each lens as it opens, so the shape of the
          gesture is readable rather than merely felt. */}
      <span key={`ring-l-${slideId}`} aria-hidden="true" className="lookbook-ring" />
      <span key={`ring-r-${slideId}`} aria-hidden="true" className="lookbook-ring lookbook-ring-right" />
    </div>
  );
}
