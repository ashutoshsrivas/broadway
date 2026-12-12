"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";

/**
 * The pencils, drawn in a layer of their own above the page.
 *
 * Nothing here is inside the page's own layout: each marked block is measured
 * and a fixed-position outline and pencil are drawn over it. That is the
 * whole reason this is more than a CSS class — an outline and a button added
 * *into* the flow would push the page around, which on a site made of
 * carefully set type would look like exactly the glitch it is.
 *
 * A block is measured with a Range rather than getBoundingClientRect, because
 * the marker is `display: contents` and therefore has no box of its own; a
 * Range over its contents measures the words themselves, which is what we
 * actually want a pencil pinned to.
 */
type Spot = {
  id: number;
  keys: string[];
  label: string;
  top: number;
  left: number;
  width: number;
  height: number;
};

export function EditOverlay({
  onOpen,
  busy,
}: {
  onOpen: (keys: string[], label?: string) => void;
  /** The panel is open: stop re-measuring, so the pencils hold still. */
  busy: boolean;
}) {
  const [spots, setSpots] = useState<Spot[]>([]);
  const frame = useRef<number | null>(null);

  const measure = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const found: Spot[] = [];
      document.querySelectorAll<HTMLElement>("[data-edit-spot]").forEach((el, i) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const r = range.getBoundingClientRect();
        range.detach?.();

        // Off screen, or collapsed because the block it marks is hidden at
        // this width. Either way there is nothing to put a pencil on.
        if (r.width < 4 || r.height < 4) return;
        if (r.bottom < -80 || r.top > window.innerHeight + 80) return;

        found.push({
          id: i,
          keys: (el.dataset.editKeys ?? "").split(",").filter(Boolean),
          label: el.dataset.editLabel ?? "",
          top: r.top,
          left: r.left,
          width: r.width,
          height: r.height,
        });
      });
      setSpots(found);
    });
  }, []);

  useEffect(() => {
    if (busy) return;
    measure();

    const onScroll = () => measure();
    window.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onScroll);

    // Images and web fonts land after the first paint and move the words
    // under the pencils; re-measuring on any DOM or size change keeps the two
    // together without polling.
    const observer = new ResizeObserver(() => measure());
    observer.observe(document.body);
    const mutations = new MutationObserver(() => measure());
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      observer.disconnect();
      mutations.disconnect();
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [measure, busy]);

  return (
    <div className="edit-layer" aria-hidden={busy}>
      {spots.map((s) => (
        <button
          key={s.id}
          type="button"
          className="edit-spot-btn"
          style={{ top: s.top, left: s.left, width: s.width, height: s.height }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onOpen(s.keys, s.label || undefined);
          }}
          title={s.label ? `Edit: ${s.label}` : "Edit this wording"}
        >
          <span className="edit-spot-pencil">
            <Pencil className="h-3 w-3" strokeWidth={2} />
            {s.label && <span className="edit-spot-name">{s.label}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}
