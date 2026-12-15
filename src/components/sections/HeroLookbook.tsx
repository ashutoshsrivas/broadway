"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { T } from "@/components/edit/T";

export type LookbookSlide = {
  id: string;
  mediaUrl: string;
  /** The 9:16 crop, used below the desktop breakpoint. Null = use mediaUrl. */
  mediaUrlMobile?: string | null;
  mediaType: "IMAGE" | "VIDEO";
  posterUrl: string | null;
  /** The artwork carries its own words, so the storefront adds none. */
  artworkOnly?: boolean;
  /** Which band of the picture to keep when it is cropped to the screen:
   *  0 holds the top edge, 100 the bottom. */
  focusY?: number | null;
  kicker: string | null;
  heading: string | null;
  indexLabel: string | null;
  subheading: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  /** Where the whole slide leads. Null leaves it inert. */
  href?: string | null;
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

  // A deck of finished artwork behaves differently from a deck of
  // photographs: the words are already in the picture, so the storefront adds
  // none, and the picture is shown whole rather than cropped to the screen.
  // Decided by the deck, not by the slide — a height that changed between
  // slides would make the page jump every few seconds, and a veil that came
  // and went would look like a fault.
  const artwork = slides.some((s) => s.artworkOnly);
  // The whole banner is a link to wherever its button points. It used to fall
  // back to the button's link only on artwork decks, so a photograph deck
  // whose banner had no separate link of its own was a picture you could not
  // click -- with a "Shop KUBORAUM" underneath it that you could. Nobody
  // reads that as two different things.
  const slideHref = current.href || current.ctaHref;

  return (
    <section
      ref={sectionRef}
      className={`relative isolate flex w-full flex-col overflow-hidden bg-ink text-paper ${
        paused ? "lookbook-paused" : ""
      } ${artwork ? "lookbook-artwork" : ""} ${
        artwork
          ? // Room at the top for the chrome to sit on ink rather than on the
            // artwork: the header is cream type, and half of these layouts
            // have a white ground. --header-h-rest rather than --header-h
            // because the latter shrinks when the header tightens on scroll,
            // and a picture that crept upward as you scrolled would read as
            // a fault. The fallbacks are the measured resting heights, for
            // the first paint before the header has published anything.
            "h-[calc(100svh-var(--marquee-h,0px))] pt-[var(--header-h-rest,6.5rem)] lg:pt-[var(--header-h-rest,8.75rem)]"
          : "min-h-[calc(100svh-var(--marquee-h,0px))]"
      }`}
      style={{
        ["--slide-ms" as string]: `${duration}ms`,
        ["--focus-y" as string]: `${current.focusY ?? 40}%`,
      }}
      aria-roledescription="carousel"
      aria-label="The lookbook"
    >
      {/* ── The banner ──
          One picture, edge to edge, at every width. There is no second
          composition any more: the frame on the wall was a plate mounted in a
          column, and this is the window. The type sits on it rather than
          beside it, which is what lets the photograph be the full size of the
          screen and the words be small.

          The lens morph, the drift and the focus pull are untouched — they
          were never about where the picture sat. */}
      {/* In artwork mode the picture is a block in the flow with a shape of
          its own, and the chrome sits above and below it on ink. Everywhere
          else it is the ground the whole section is built on, and the
          wrapper steps out of the way (`contents`) so the positioning below
          still resolves against the section. */}
      <div className={artwork ? "relative min-h-0 w-full flex-1" : "contents"}>
      <div className="lookbook-tilt absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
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
            <LensPlate
              src={current.mediaUrl}
              mobileSrc={current.mediaUrlMobile}
              outgoing={outgoingPoster}
              outgoingMobile={outgoing?.mediaUrlMobile}
              slideId={current.id}
              priority={index === 0}
            />
          </div>
        )}

        {!artwork && (
          <>
            {/* The shop's own dimming, set per slide in the admin panel. */}
            <div className="absolute inset-0 bg-ink" style={{ opacity: current.overlay / 100 }} />

            {/* Ground for the words. A phone reads bottom-up, because the copy
                sits over the foot of the picture; a wide screen reads left to
                right, because it sits in the left third and the rest of the
                photograph should stay a photograph. */}
            <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/15 lg:bg-gradient-to-r lg:from-ink/90 lg:via-ink/40 lg:to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-ink/85 to-transparent" />
          </>
        )}

      </div>

      {/* The picture itself as a link.
          Over finished artwork there is no button to press, because there is
          no caption to put one in, so this is the slide's only way to lead
          anywhere -- but a photographic slide may carry one too, and the shop
          sets it per banner. It sits at z-5, below the caption at z-10, so a
          slide with both a banner link and a button keeps them separate: the
          button goes where the button goes, the picture around it goes here.
          Falls back to the button's own link, so banners set up before there
          was a separate field behave as they did. */}
      {slideHref && (
        <Link
          href={slideHref}
          aria-label={current.ctaLabel || current.heading || "View this collection"}
          className="absolute inset-0 z-[5]"
        />
      )}
      </div>

      {/* ── The initial, in the corner ──
          Smaller and fainter than it was on the mounted plate: it used to sit
          on flat ink, and now it sits on a photograph, where the same weight
          would read as a smudge rather than as a letter. It drifts against
          the picture under the cursor, which is what gives the corner depth. */}
      <span
        aria-hidden="true"
        className={`lookbook-tilt-mark pointer-events-none absolute -right-[0.07em] -top-[0.22em] z-0 hidden select-none font-display leading-none ${
          artwork ? "" : "lg:block"
        }`}
        style={{ fontSize: "clamp(9rem, 17vw, 19rem)" }}
      >
        <span key={`mark-${current.id}`} className="lookbook-mark block text-paper">
          {mark}
        </span>
      </span>

      {/* ── The copy ──
          Held to the left third on a wide screen and set small, so the
          banner behind it is the thing being looked at. Absent entirely over
          finished artwork, where every word is already in the picture.

          pointer-events-none on this box is what makes the banner clickable
          at all. It is flex-1, so it covers the whole picture, and at z-10 it
          sits over the slide's own link at z-5 -- every click on the
          photograph was landing on this empty column instead of the link
          beneath it. The copy inside takes its pointer events back, so the
          words stay selectable and the button and edit handles still work;
          only the empty space is let through. */}
      {!artwork && (
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1500px] flex-1 flex-col justify-end px-5 pb-5 pt-[calc(var(--header-h,5rem)+1.5rem)] lg:px-10 lg:pb-8 lg:pt-[calc(var(--header-h,7rem)+2rem)]">
        {/* ── Copy ──
            Hidden entirely over finished artwork: the headline and the
            wordmark are already in the picture, and a second set in the
            shop's own type would collide with them. The whole slide is still
            a link where the banner names one — see the overlay below. */}
        <div className={`pointer-events-auto relative min-w-0 lg:max-w-[46ch] ${artwork ? "hidden" : ""}`}>
          {/* The counter has moved up here, beside the kicker, where it reads
              as the folio of a printed page instead of as a slider's score. */}
          <div className="flex items-baseline gap-4">
            <p className="flex items-baseline gap-1.5 font-display" aria-live="polite">
              <span className="text-lg text-brass lg:text-xl">{roman(index + 1)}</span>
              <span className="label text-[0.5rem] text-paper/35">/ {roman(count)}</span>
            </p>
            <span aria-hidden="true" className="h-px w-8 bg-paper/20" />
            {eyebrow && (
              <p className="label text-[0.55rem] text-paper/45 lg:text-[0.6rem]">{eyebrow}</p>
            )}
          </div>

          {current.kicker && (
            <div className="lookbook-line mt-4 overflow-hidden lg:mt-6">
              <p key={`kicker-${current.id}`} className="label text-brass-soft" style={delay(120)}>
                {current.kicker}
              </p>
            </div>
          )}

          {/* The house name. Each word resolves on its own beat, which is
              what makes a two-word house read as a line being set rather than
              a block being faded in.

              Set small on purpose: on a full-bleed banner the photograph is
              the thing with the scale, and type at the old size competed with
              it instead of labelling it. */}
          {words.length > 0 && (
            <h1 className="mt-2 pb-1 text-[clamp(1.55rem,4.4vw,2.9rem)] leading-[1.06] lg:mt-3">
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
            <div className="lookbook-line mt-3 overflow-hidden pb-1 lg:mt-4">
              <p
                key={`sub-${current.id}`}
                className="max-w-sm font-display text-[clamp(0.92rem,2.4vw,1.12rem)] italic leading-relaxed text-paper/70"
                style={delay(200 + words.length * 110 + 60)}
              >
                {current.subheading}
              </p>
            </div>
          )}

          {current.ctaLabel && current.ctaHref && (
            <div className="lookbook-line mt-5 overflow-hidden pb-1 lg:mt-7">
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
      )}

      {/* ── The contents rail ──
          What used to be a column down the right edge now runs along the foot
          of the page, where a contents list belongs: the houses in order, the
          controls at one end, and what is coming next as a plate of its own at
          the other. The rule under the active house is still the clock. */}
      <div
        className={`relative z-10 mx-auto w-full max-w-[1500px] px-5 pb-7 lg:px-10 lg:pb-10 ${
          artwork ? "shrink-0 pt-4 lg:pt-6" : ""
        }`}
      >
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
                <span className="label block text-[0.5rem] text-paper/35"><T k="sections.herolookbook.next">Next</T></span>
                <span className="mt-1 block whitespace-nowrap font-display text-[0.95rem] text-paper/55 transition-colors group-hover:text-paper">
                  {nextSlide.indexLabel ?? nextSlide.heading}
                </span>
              </span>
              <span className="relative h-[3.25rem] w-[2.6rem] overflow-hidden border border-paper/20 transition-colors group-hover:border-brass/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={`peek-${nextSlide.id}`}
                  // A portrait thumbnail, so the phone crop is the better
                  // source when there is one: it was composed tall.
                  src={nextSlide.posterUrl ?? nextSlide.mediaUrlMobile ?? nextSlide.mediaUrl}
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
  mobileSrc,
  outgoing,
  outgoingMobile,
  slideId,
  priority = false,
}: {
  src: string;
  /** The portrait crop, chosen by the browser below 1024px. */
  mobileSrc?: string | null;
  outgoing: string | null;
  outgoingMobile?: string | null;
  slideId: string;
  priority?: boolean;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden">
      {outgoing && (
        <Plate
          key={`under-${outgoing}-${slideId}`}
          src={outgoing}
          mobileSrc={outgoingMobile}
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
        <Plate
          key={`lens-l-${slideId}`}
          src={src}
          mobileSrc={mobileSrc}
          priority={priority}
          className="lookbook-push h-full w-full object-cover"
        />
      </span>

      <span
        key={`lens-wrap-r-${slideId}`}
        aria-hidden="true"
        className="lookbook-lens lookbook-lens-right absolute inset-0 block"
      >
        <Plate
          key={`lens-r-${slideId}`}
          src={src}
          mobileSrc={mobileSrc}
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

/**
 * One picture, in whichever crop fits the screen.
 *
 * `<picture>` rather than `srcset`, because this is art direction and not
 * resolution: the two files are laid out separately, with the wordmark moved
 * and the frame reshot into a portrait field. A single image scaled to both
 * shapes would either letterbox or cut the words off. The browser picks one
 * source and fetches only that, so the phone never pays for the wide crop.
 *
 * The class goes on the <img>, where the animation needs it; <picture> is a
 * wrapper the layout never sees.
 */
function Plate({
  src,
  mobileSrc,
  className,
  priority = false,
}: {
  src: string;
  mobileSrc?: string | null;
  className?: string;
  priority?: boolean;
}) {
  return (
    <picture>
      {mobileSrc && <source media="(min-width: 1024px)" srcSet={src} />}
      {/* next/image is not used anywhere in this hero: the slides are
          arbitrary uploads at unknown dimensions, and the optimiser would
          re-encode finished artwork the houses supplied. */}
      <img
        src={mobileSrc || src}
        alt=""
        fetchPriority={priority ? "high" : "auto"}
        className={className}
      />
    </picture>
  );
}
