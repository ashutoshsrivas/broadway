"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState } from "react";
import { SlidersHorizontal, X, Check } from "lucide-react";
import { titleCase } from "@/lib/utils";
import { T } from "@/components/edit/T";

// Shapes, materials and genders are whatever the shop has actually used —
// read from the attribute vocabulary, so a word coined in Uploads becomes a
// filter without a code change. Rim is still a fixed enum.
type Facets = {
  categories: { name: string; slug: string }[];
  brands: { name: string; slug: string }[];
  genders: string[];
  shapes: string[];
  materials: string[];
  sizes: string[];
  colours: string[];
};

const FRAME_TYPES = ["FULL_RIM", "HALF_RIM", "RIMLESS"];
const PRICE_BANDS = [
  { label: "Under ₹5,000", min: 0, max: 5000 },
  { label: "₹5,000 – ₹15,000", min: 5000, max: 15000 },
  { label: "₹15,000 – ₹30,000", min: 15000, max: 30000 },
  { label: "Above ₹30,000", min: 30000, max: undefined },
];

/**
 * One filter model, two presentations:
 *   "bar"     — the trigger button + its drawer, shown on small screens
 *   "sidebar" — the always-open desktop column
 * The page renders each variant once, so there is never a duplicated panel.
 */
export function ShopFilters({
  facets,
  variant,
}: {
  facets: Facets;
  variant: "bar" | "sidebar";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);

  /**
   * Every filter change rewrites the URL, which is what re-runs the server
   * query. Keeping state in the URL means a filtered view is shareable, works
   * with the back button, and survives a reload.
   */
  const apply = (mutate: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    next.delete("page"); // a narrower result set invalidates the old page number
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // The millimetre scale is built from the sizes actually on the shelf, so it
  // never offers a width nothing is made in.
  const sizeNumbers = facets.sizes
    .map((size) => {
      const m = size.trim().match(/^(\d{2,3})/);
      const n = m ? Number(m[1]) : NaN;
      return Number.isFinite(n) && n >= 20 && n <= 90 ? n : null;
    })
    .filter((n): n is number => n != null);

  const sizeBounds =
    sizeNumbers.length > 1
      ? { min: Math.min(...sizeNumbers), max: Math.max(...sizeNumbers) }
      : null;

  const letterSizes = facets.sizes.filter((size) => !/^\d/.test(size.trim()));

  const toggle = (key: string, value: string) =>
    apply((next) => {
      const current = next.getAll(key);
      next.delete(key);
      const remaining = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      remaining.forEach((v) => next.append(key, v));
    });

  const setPrice = (band: (typeof PRICE_BANDS)[number]) =>
    apply((next) => {
      const alreadyOn = next.get("minPrice") === String(band.min);
      next.delete("minPrice");
      next.delete("maxPrice");
      if (!alreadyOn) {
        next.set("minPrice", String(band.min));
        if (band.max != null) next.set("maxPrice", String(band.max));
      }
    });

  const activeCount =
    ["brand", "gender", "shape", "material", "frameType"].reduce(
      (sum, key) => sum + params.getAll(key).length,
      0
    ) +
    (params.get("category") ? 1 : 0) +
    (params.get("minPrice") ? 1 : 0);

  const clearAll = () => {
    const next = new URLSearchParams();
    const q = params.get("q");
    if (q) next.set("q", q);
    router.push(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };

  const panel = (
    <div className="space-y-8">
      {activeCount > 0 && (
        <button onClick={clearAll} className="label flex items-center gap-2 text-clay">
          <X className="h-3 w-3" strokeWidth={2} />
          <T k="store.shopfilters.clear-all">Clear all (</T>{activeCount})
        </button>
      )}

      <Group title="Category">
        {facets.categories.map((category) => (
          <Option
            key={category.slug}
            label={category.name}
            checked={params.get("category") === category.slug}
            onChange={() =>
              apply((next) => {
                if (next.get("category") === category.slug) next.delete("category");
                else next.set("category", category.slug);
              })
            }
          />
        ))}
      </Group>

      <Group title="Price">
        {PRICE_BANDS.map((band) => (
          <Option
            key={band.label}
            label={band.label}
            checked={params.get("minPrice") === String(band.min)}
            onChange={() => setPrice(band)}
          />
        ))}
      </Group>

      {facets.genders.length > 0 && (
        <Group title="For">
          {facets.genders.map((gender) => (
            <Option
              key={gender}
              label={gender}
              checked={params.getAll("gender").includes(gender)}
              onChange={() => toggle("gender", gender)}
            />
          ))}
        </Group>
      )}

      {facets.shapes.length > 0 && (
        <Group title="Frame Shape">
          {facets.shapes.map((shape) => (
            <Option
              key={shape}
              label={shape}
              checked={params.getAll("shape").includes(shape)}
              onChange={() => toggle("shape", shape)}
            />
          ))}
        </Group>
      )}

      {facets.brands.length > 0 && (
        <Group title="Brand">
          {facets.brands.map((brand) => (
            <Option
              key={brand.slug}
              label={brand.name}
              checked={params.getAll("brand").includes(brand.slug)}
              onChange={() => toggle("brand", brand.slug)}
            />
          ))}
        </Group>
      )}

      <Group title="Rim">
        {FRAME_TYPES.map((type) => (
          <Option
            key={type}
            label={titleCase(type)}
            checked={params.getAll("frameType").includes(type)}
            onChange={() => toggle("frameType", type)}
          />
        ))}
      </Group>

      {facets.materials.length > 0 && (
        <Group title="Material">
          {facets.materials.map((material) => (
            <Option
              key={material}
              label={material}
              checked={params.getAll("material").includes(material)}
              onChange={() => toggle("material", material)}
            />
          ))}
        </Group>
      )}

      {(sizeBounds || letterSizes.length > 0) && (
        <Group title="Size">
          {/* A catalogue listed only as Small/Medium/Large has no millimetre
              scale to draw, and must still be filterable. */}
          {sizeBounds && (
          <SizeRange
            // The address bar is the source of truth. When it changes under
            // us -- the back button, or Clear all -- the control is rebuilt
            // from it rather than kept in step by hand.
            key={`${params.get("sizeMin") ?? ""}-${params.get("sizeMax") ?? ""}`}
            bounds={sizeBounds}
            min={Number(params.get("sizeMin")) || sizeBounds.min}
            max={Number(params.get("sizeMax")) || sizeBounds.max}
            onChange={(lo, hi) =>
              apply((next) => {
                // At full width the filter is not doing anything, so it comes
                // out of the address rather than sitting there as noise.
                if (lo <= sizeBounds.min && hi >= sizeBounds.max) {
                  next.delete("sizeMin");
                  next.delete("sizeMax");
                } else {
                  next.set("sizeMin", String(lo));
                  next.set("sizeMax", String(hi));
                }
              })
            }
          />
          )}

          {/* Frames sold as S/M/L rather than in millimetres have no place on
              the scale, so they keep their own boxes underneath. */}
          {letterSizes.length > 0 && (
            <div className={sizeBounds ? "mt-5 space-y-2.5 border-t border-line pt-4" : "space-y-2.5"}>
              {letterSizes.map((size) => (
                <Option
                  key={size}
                  label={size}
                  checked={params.getAll("size").includes(size)}
                  onChange={() => toggle("size", size)}
                />
              ))}
            </div>
          )}
        </Group>
      )}

      {facets.colours.length > 0 && (
        <Group title="Colour">
          {facets.colours.map((colour) => (
            <Option
              key={colour}
              label={colour}
              checked={params.getAll("colour").includes(colour)}
              onChange={() => toggle("colour", colour)}
            />
          ))}
        </Group>
      )}
    </div>
  );

  if (variant === "sidebar") {
    return <aside>{panel}</aside>;
  }

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="label flex items-center gap-2 border border-line px-5 py-3"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.5} />
        <T k="store.shopfilters.filters">Filters</T> {activeCount > 0 && <span className="text-brass">({activeCount})</span>}
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-[80]">
            <div className="absolute inset-0 bg-ink/45 animate-fade" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-paper animate-slide-left">
            <header className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="label-lg"><T k="store.shopfilters.filters-2">Filters</T></h2>
              <button onClick={() => setMobileOpen(false)} aria-label="Close filters" className="p-1">
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto px-5 py-6">{panel}</div>
            <div className="border-t border-line p-4">
              <button
                onClick={() => setMobileOpen(false)}
                className="btn-ink label w-full py-4"
              >
                <T k="store.shopfilters.show-results">Show Results</T>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="label w-full border-b border-line pb-2.5 text-ink">{title}</legend>
      <div className="mt-3.5 space-y-2.5">{children}</div>
    </fieldset>
  );
}

function Option({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="group flex cursor-pointer items-center gap-3 text-sm text-ink-soft transition-colors hover:text-ink">
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
      <span
        className={`flex h-4 w-4 shrink-0 items-center justify-center border transition-colors ${
          checked ? "border-brass bg-brass" : "border-line group-hover:border-ink-muted"
        }`}
      >
        {checked && <Check className="h-3 w-3 text-ink" strokeWidth={3} />}
      </span>
      {label}
    </label>
  );
}


/**
 * A lens-width range: two handles on one track, and a number box at each end.
 *
 * The boxes are there because a shopper who knows they wear a 52 should be
 * able to type 52 rather than hunt for it with a thumb -- and because on a
 * phone a slider handle is a small target. Typing and dragging write the same
 * two numbers, and the handles cannot cross.
 */
function SizeRange({
  bounds,
  min,
  max,
  onChange,
}: {
  bounds: { min: number; max: number };
  min: number;
  max: number;
  onChange: (lo: number, hi: number) => void;
}) {
  const [lo, setLo] = useState(min);
  const [hi, setHi] = useState(max);

  const span = Math.max(1, bounds.max - bounds.min);
  const pct = (v: number) => ((v - bounds.min) / span) * 100;

  const commit = (nextLo: number, nextHi: number) => {
    const a = Math.min(Math.max(nextLo, bounds.min), bounds.max);
    const b = Math.min(Math.max(nextHi, bounds.min), bounds.max);
    const loFinal = Math.min(a, b);
    const hiFinal = Math.max(a, b);
    setLo(loFinal);
    setHi(hiFinal);
    onChange(loFinal, hiFinal);
  };

  return (
    <div>
      <div className="flex items-center gap-3">
        <NumberBox
          key={`lo-${lo}`}
          value={lo}
          label="Smallest lens width in millimetres"
          onCommit={(v) => commit(v, hi)}
        />
        <span className="text-xs text-ink-muted"><T k="store.shopfilters.to">to</T></span>
        <NumberBox
          key={`hi-${hi}`}
          value={hi}
          label="Largest lens width in millimetres"
          onCommit={(v) => commit(lo, v)}
        />
        <span className="text-xs text-ink-muted"><T k="store.shopfilters.mm">mm</T></span>
      </div>

      <div className="relative mt-5 h-5">
        {/* The track, and the stretch of it the range covers. */}
        <span className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-line" />
        <span
          className="absolute top-1/2 h-px -translate-y-1/2 bg-brass"
          style={{ left: `${pct(lo)}%`, right: `${100 - pct(hi)}%` }}
        />

        {/* Two range inputs over one track. Each is transparent except for its
            handle, and pointer-events are handed back to the handles alone so
            the one underneath stays reachable. */}
        <input
          type="range"
          aria-label="Smallest lens width"
          min={bounds.min}
          max={bounds.max}
          value={lo}
          onChange={(e) => setLo(Math.min(Number(e.target.value), hi))}
          onPointerUp={() => commit(lo, hi)}
          onKeyUp={() => commit(lo, hi)}
          className="range-thumb absolute inset-0 w-full"
        />
        <input
          type="range"
          aria-label="Largest lens width"
          min={bounds.min}
          max={bounds.max}
          value={hi}
          onChange={(e) => setHi(Math.max(Number(e.target.value), lo))}
          onPointerUp={() => commit(lo, hi)}
          onKeyUp={() => commit(lo, hi)}
          className="range-thumb absolute inset-0 w-full"
        />
      </div>
    </div>
  );
}

/** A small number box that only reports a figure once it is finished with. */
function NumberBox({
  value,
  label,
  onCommit,
}: {
  value: number;
  label: string;
  onCommit: (v: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  const send = () => {
    const n = Number(draft);
    if (Number.isFinite(n)) onCommit(n);
    else setDraft(String(value));
  };

  return (
    <input
      type="number"
      inputMode="numeric"
      aria-label={label}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={send}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      className="w-16 border border-line bg-paper px-2 py-1.5 text-center text-sm text-ink focus:border-brass focus:outline-none"
    />
  );
}
