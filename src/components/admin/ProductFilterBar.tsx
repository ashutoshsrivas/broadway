"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import {
  ADMIN_IMAGE_OPTIONS,
  ADMIN_SORTS,
  ADMIN_STOCK_OPTIONS,
  ADMIN_STATUSES,
  type AdminProductFilters,
} from "@/lib/admin-product-list";

type Option = { value: string; label: string };

/**
 * The filter bar over the product table.
 *
 * Every control writes to the query string and lets the server re-run the
 * list — there is no second copy of the catalogue in the browser to fall out
 * of step, and a filtered view is a link the shop can keep.
 *
 * Only the search box holds local state, because it has to stay typeable
 * while the list behind it is being fetched.
 */
export function ProductFilterBar({
  filters,
  categories,
  brands,
  audiences,
  shown,
  total,
}: {
  filters: AdminProductFilters;
  categories: Option[];
  brands: Option[];
  /** The audiences actually present in the catalogue, not a fixed list. */
  audiences: Option[];
  shown: number;
  total: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q);

  // The query string is the truth. Back, Clear and a bookmarked link all move
  // it without touching this box, and the box has to follow.
  const applied = useRef(filters.q);
  useEffect(() => {
    if (applied.current !== filters.q) {
      applied.current = filters.q;
      setQ(filters.q);
    }
  }, [filters.q]);

  const go = (patch: Partial<Record<string, string>>) => {
    const next = new URLSearchParams();
    const merged: Record<string, string> = {
      q: filters.q,
      category: filters.category,
      brand: filters.brand,
      status: filters.status,
      stock: filters.stock,
      images: filters.images,
      audience: filters.audience,
      sort: filters.sort === "newest" ? "" : filters.sort,
      ...patch,
    };
    for (const [key, value] of Object.entries(merged)) {
      if (value) next.set(key, value);
    }
    // Any change to the filter puts you back on the first page: page 4 of the
    // old list is rarely page 4 of the new one.
    const query = next.toString();
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname));
  };

  // Typing shouldn't fire a query per keystroke, and shouldn't need a button
  // either. Enter skips the wait.
  useEffect(() => {
    if (q === filters.q) return;
    const timer = setTimeout(() => {
      applied.current = q;
      go({ q });
    }, 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const narrowed =
    filters.q ||
    filters.category ||
    filters.brand ||
    filters.status ||
    filters.stock ||
    filters.images ||
    filters.audience;

  return (
    <div className="border border-line bg-paper-raised">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <div className="relative w-full min-w-[13rem] sm:flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.5}
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applied.current = q;
                go({ q });
              }
              if (e.key === "Escape") setQ("");
            }}
            placeholder="Search by model, colour, colour code or house…"
            aria-label="Search products"
            // field-box sets its own padding and is defined outside Tailwind's
            // utility layer, so it wins over pl-9. Inline is what actually
            // clears the magnifier and the clear button.
            style={{ paddingLeft: "2.25rem", paddingRight: q ? "2rem" : undefined }}
            className="field-box w-full"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Clear the search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted transition-colors hover:text-ink"
            >
              <X className="h-3.5 w-3.5" strokeWidth={2} />
            </button>
          )}
        </div>

        <div className="w-full sm:w-auto">
          <Picker
            label="Sort by"
            value={filters.sort}
            onChange={(value) => go({ sort: value })}
            options={ADMIN_SORTS.map((s) => ({ value: s.value, label: s.label }))}
          />
        </div>
      </div>

      {/* Two up on a phone, where one filter per line would push the table
          most of a screen down; a single wrapping row from sm upwards. */}
      <div className="grid grid-cols-2 gap-3 border-t border-line px-4 py-3 sm:flex sm:flex-wrap sm:items-center">
        <Picker
          label="Category"
          anyLabel="All categories"
          value={filters.category}
          onChange={(value) => go({ category: value })}
          options={categories}
        />
        <Picker
          label="Brand"
          anyLabel="All houses"
          value={filters.brand}
          onChange={(value) => go({ brand: value })}
          options={brands}
        />
        <Picker
          label="Status"
          anyLabel="Any status"
          value={filters.status}
          onChange={(value) => go({ status: value })}
          options={ADMIN_STATUSES.map((s) => ({ value: s, label: s[0] + s.slice(1).toLowerCase() }))}
        />
        <Picker
          label="Stock"
          anyLabel="Any stock"
          value={filters.stock}
          onChange={(value) => go({ stock: value })}
          options={ADMIN_STOCK_OPTIONS.map((o) => ({ ...o }))}
        />
        <Picker
          label="Photos"
          anyLabel="With or without"
          value={filters.images}
          onChange={(value) => go({ images: value })}
          options={ADMIN_IMAGE_OPTIONS.map((o) => ({ ...o }))}
        />
        {audiences.length > 1 && (
          <Picker
            label="Audience"
            anyLabel="Everyone"
            value={filters.audience}
            onChange={(value) => go({ audience: value })}
            options={audiences}
          />
        )}

        <p className="label col-span-2 flex items-center gap-3 text-ink-muted sm:ml-auto">
          <span aria-live="polite">
            {pending
              ? "Looking…"
              : narrowed
                ? `${shown} of ${total}`
                : `${total} frame${total === 1 ? "" : "s"}`}
          </span>
          {narrowed && (
            <button
              type="button"
              onClick={() => {
                applied.current = "";
                setQ("");
                startTransition(() => router.replace(pathname));
              }}
              className="text-brass underline-offset-4 hover:underline"
            >
              Clear
            </button>
          )}
        </p>
      </div>
    </div>
  );
}

function Picker({
  label,
  anyLabel,
  value,
  onChange,
  options,
}: {
  label: string;
  /** The "no filter" line. Omitted when the control always has an answer. */
  anyLabel?: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
      <span className="label shrink-0 text-[0.55rem] text-ink-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="field-box w-full sm:max-w-[12rem]"
      >
        {anyLabel && <option value="">{anyLabel}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
