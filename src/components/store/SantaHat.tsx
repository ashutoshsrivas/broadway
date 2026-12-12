"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The hat on the wordmark — the easter egg at the top of the page.
 *
 * Click it and the snow comes down in earnest for a few seconds. On a touch
 * screen it is decoration only: it sits over the logo, which is the link
 * home, and a tiny target that eats a tap meant for "go home" would be a
 * nuisance rather than a surprise. `@media (hover: hover)` in the stylesheet
 * hands it pointer events only where there is a real pointer to hover with.
 *
 * The flurry is a class on <body> rather than state passed down, because the
 * snow is a sibling three levels away and neither needs to know about the
 * other — the stylesheet is the only thing that has to agree.
 */
const FLURRY_MS = 6500;

export function SantaHat() {
  const [flurrying, setFlurrying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clears the class if the header unmounts mid-flurry; otherwise the body
  // keeps a class belonging to a component that is no longer there.
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
      document.body.classList.remove("snow-flurry");
    };
  }, []);

  const start = (e: React.MouseEvent) => {
    // The hat lives inside the logo's link. Without this, the reward for
    // finding the easter egg is being navigated away from the page.
    e.preventDefault();
    e.stopPropagation();

    document.body.classList.add("snow-flurry");
    setFlurrying(true);

    // Clicking again during a flurry extends it rather than stacking timers.
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      document.body.classList.remove("snow-flurry");
      setFlurrying(false);
    }, FLURRY_MS);
  };

  return (
    <span
      className={`santa-hat ${flurrying ? "is-flurrying" : ""}`}
      onClick={start}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none">
        {/* The cone, leaning right as though it has just been put on. */}
        <path
          d="M3.2 16.6C3.4 9 7.6 3.6 13.2 3.6c3.6 0 6 2.4 6 5.2 0 2-1.3 3.6-3.2 4.2-3.6 1.1-8.3 1.9-12.8 3.6Z"
          fill="var(--festive-red, #A8202E)"
        />
        {/* The brim. */}
        <rect x="1" y="15.4" width="16.4" height="5" rx="2.5" fill="#FBF6EC" />
        {/* The bobble. */}
        <circle cx="19.4" cy="8.6" r="3.2" fill="#FBF6EC" />
      </svg>
    </span>
  );
}
